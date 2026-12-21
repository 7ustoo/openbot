import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type AgentRuntimePrompt, type ConversationMessage } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import { type AppServerRequest, PROVIDER_STOPPED_WAITING } from "../src/backend/protocol";
import { completeLines } from "./complete-lines";

const OUT = resolve(import.meta.dirname, "../.openbot-build/routine-thread-question-e2e");
const root = await mkdtemp(join(tmpdir(), "openbot-routine-thread-question-"));
const userData = join(root, "user-data");
const home = join(root, "home");
const fakeCodex = join(root, "codex");
const fakeLog = join(root, "codex.jsonl");

process.env.HOME = home;
process.env.CODEX_HOME = join(home, ".codex");
process.env.OPENBOT_CODEX_PATH = fakeCodex;
mkdirSync(home, { recursive: true });

const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { CodexAppServerClient } = await import("../src/backend/app-server-client");
const { runCauseEffect } = await import("../src/backend/effect-boundary");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");

const QUESTION_ID = "color";
const askCalls = (label: string) =>
  `<<CALLS${JSON.stringify([
    {
      tool: "ask_user",
      arguments: {
        questions: [
          {
            id: QUESTION_ID,
            question: `${label}: which color?`,
            options: [
              { label: "Red", description: "Use red." },
              { label: "Blue", description: "Use blue." },
            ],
          },
        ],
      },
    },
  ])}CALLS>>`;
const LATE_ANSWER = "Red";

const FAKE_CODEX = `#!/usr/bin/env node
const { appendFileSync } = require("node:fs");
if (process.argv.includes("--version")) {
  process.stdout.write("codex-cli 0.160.1\\n");
  process.exit(0);
}
const LOG = ${JSON.stringify(fakeLog)};
const config = { config: { mcp_servers: {} }, layers: [{ name: { type: "user", file: "/fake/.codex/config.toml", profile: null }, version: "1", config: { mcp_servers: {} } }] };
let buffer = "";
let threads = 0;
let turns = 0;
const waiting = new Map();
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});
const log = (entry) => appendFileSync(LOG, JSON.stringify(entry) + "\\n");
const write = (message) => process.stdout.write(JSON.stringify(message) + "\\n");
const finish = (turn) => {
  const item = { type: "agentMessage", id: "message-" + turn.turnId, text: "Done.", phase: "final_answer" };
  write({ method: "item/completed", params: { threadId: turn.threadId, turnId: turn.turnId, item } });
  write({ method: "turn/completed", params: { threadId: turn.threadId, turn: { id: turn.turnId, status: "completed" } } });
};
const callNext = (turn) => {
  const call = turn.calls.shift();
  if (!call) return setTimeout(() => finish(turn), 20);
  const id = "tool-" + turn.turnId + "-" + turn.calls.length;
  waiting.set(id, { turn, tool: call.tool });
  write({
    id,
    method: "item/tool/call",
    params: { threadId: turn.threadId, turnId: turn.turnId, callId: "call-" + id, namespace: "openbot", tool: call.tool, arguments: call.arguments || {} },
  });
};
const answer = (message) => {
  const params = message.params || {};
  switch (message.method) {
    case "initialize": return write({ id: message.id, result: {} });
    case "account/read": return write({ id: message.id, result: { account: { type: "chatgpt", email: "codex@example.com" } } });
    case "account/rateLimits/read": return write({ id: message.id, result: { rateLimits: { limitId: "codex", primary: null, secondary: null }, rateLimitsByLimitId: null } });
    case "model/list": return write({ id: message.id, result: { data: [{ model: "gpt-6-luna", displayName: "GPT-6 Luna" }] } });
    case "plugin/list": return write({ id: message.id, result: { marketplaces: [] } });
    case "config/read": return write({ id: message.id, result: config });
    case "config/batchWrite": return write({ id: message.id, result: {} });
    case "thread/start": return write({ id: message.id, result: { thread: { id: "thread-" + (++threads), turns: [] } } });
    case "thread/resume": return write({ id: message.id, result: { thread: { id: params.threadId, turns: [] } } });
    case "thread/unsubscribe": return write({ id: message.id, result: { status: "Unsubscribed" } });
    case "thread/turns/list":
    case "thread/items/list": return write({ id: message.id, result: { data: [], nextCursor: null } });
    case "thread/read": return write({ id: message.id, result: { thread: { id: params.threadId, turns: [] } } });
    case "turn/start": {
      const turnId = "turn-" + (++turns);
      const text = (params.input || []).map((item) => item.text || "").join("\\n");
      log({ method: "turn/start", threadId: params.threadId, turnId, text });
      write({ id: message.id, result: { turn: { id: turnId, status: "inProgress", items: [] } } });
      write({ method: "turn/started", params: { threadId: params.threadId, turn: { id: turnId } } });
      const named = [...text.matchAll(/<<CALLS([\\s\\S]*?)CALLS>>/g)].at(-1);
      return callNext({ threadId: params.threadId, turnId, calls: named ? JSON.parse(named[1]) : [] });
    }
    case "turn/interrupt": {
      write({ id: message.id, result: {} });
      return write({ method: "turn/completed", params: { threadId: params.threadId, turn: { id: params.turnId, status: "interrupted" } } });
    }
    default:
      return write({ id: message.id, error: { code: -32601, message: "Method not found: " + message.method } });
  }
};
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let newline = buffer.indexOf("\\n");
  while (newline >= 0) {
    const line = buffer.slice(0, newline);
    buffer = buffer.slice(newline + 1);
    if (line) {
      const message = JSON.parse(line);
      if (message.method && message.id !== undefined) answer(message);
      else if (!message.method && waiting.has(message.id)) {
        const { turn, tool } = waiting.get(message.id);
        waiting.delete(message.id);
        log({ method: "tool-result", turnId: turn.turnId, tool, result: message.result ?? null });
        callNext(turn);
      }
    }
    newline = buffer.indexOf("\\n");
  }
});
`;

interface LogEntry {
  method: string;
  threadId?: string;
  turnId: string;
  text?: string;
  tool?: string;
}

interface QuestionCase {
  turnId: string;
  threadId: string;
  detachedAfterStop: boolean;
  stillListed: boolean;
  resolution: string | null;
}

const report: {
  routineRun?: QuestionCase;
  userTurn?: QuestionCase;
  lateAnswer?: { reachedRoutineThread: boolean; cardStatus: string | null; turnText: string | null };
  timerTurn?: { turnId: string; detached: boolean; resolution: string | null };
  checks: { name: string; passed: boolean }[];
  passed: boolean;
  error?: string;
} = { checks: [], passed: false };

const unused = () => Effect.die(new Error("Not used by this check."));
const browser: AgentBrowserHost = {
  listTabs: () => [],
  toolCanUseTab: () => false,
  beginTakeover: unused,
  endTakeover: () => {},
  resolveUploadTarget: unused,
  handleDynamicTool: unused,
  userControlTabFor: () => null,
  awaitUserControlRelease: unused,
  onChanged: () => () => {},
  onControlChanged: () => () => {},
  onDocumentChanged: () => () => {},
  clearControls: () => {},
  endControl: () => {},
  close: () => Effect.void,
  clearAgentSession: () => Effect.void,
  shareTab: () => undefined,
  unshareThread: () => undefined,
  agentTab: () => null,
};

async function waitFor<T>(label: string, read: () => T | null | undefined | false, timeoutMs = 20_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((done) => setTimeout(done, 25));
  }
}

function fakeEntries(): LogEntry[] {
  let text = "";
  try {
    text = readFileSync(fakeLog, "utf8");
  } catch {
    return [];
  }
  return completeLines(text)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function pass(name: string, condition: boolean, detail?: unknown) {
  report.checks.push({ name, passed: condition });
  assert.ok(condition, detail === undefined ? name : `${name}: ${JSON.stringify(detail)}`);
}

const providerStops = new Map<string, AbortController>();
let detachAfterMs: number | undefined;
const stopWaitingFor = (turnId: string) => {
  const controller = providerStops.get(turnId);
  assert.ok(controller, `No question call waits in ${turnId}.`);
  controller.abort(PROVIDER_STOPPED_WAITING);
};
const askUserTurn = (request: AppServerRequest): string | null => {
  const params = request.params;
  if (request.method !== "item/tool/call" || typeof params !== "object" || params === null) return null;
  if (!("tool" in params) || params.tool !== "ask_user" || !("turnId" in params)) return null;
  return typeof params.turnId === "string" ? params.turnId : null;
};

await writeFile(fakeCodex, FAKE_CODEX, { mode: 0o755 });
const database = new OpenBotDatabase(userData);
const store = new AgentStore(userData, home, database);
const mailbox = new MailboxStore(userData, store.sharedRoot, store.database);
const agents = new AgentService({
  store,
  mailbox,
  browser,
  preferredProvider: "codex",
  offProviders: AGENT_PROVIDERS.filter((provider) => provider !== "codex"),
  clientFactory: (_provider, cli) => {
    const client = new CodexAppServerClient(
      cli.executable,
      30_000,
      undefined,
      undefined,
      [],
      undefined,
      undefined,
      cli.version,
    );
    client.prependListener("request", (request) => {
      const turnId = askUserTurn(request);
      if (turnId === null) return;
      const controller = new AbortController();
      providerStops.set(turnId, controller);
      Object.assign(request, {
        signal: request.signal ? AbortSignal.any([request.signal, controller.signal]) : controller.signal,
        ...(detachAfterMs === undefined ? {} : { detachAfterMs }),
      });
    });
    return client;
  },
});

const ended = (status: string | undefined) =>
  status === "completed" || status === "failed" || status === "interrupted" || status === "cancelled";
const prompts = (agentId: string): AgentRuntimePrompt[] =>
  agents.pendingPrompts().filter((prompt) => prompt.agentId === agentId);
const questionMessage = (agentId: string, taskId: string, turnId: string): ConversationMessage | undefined =>
  agents
    .readTask(agentId, taskId)
    .messages.find((message) => message.turnId === turnId && message.questionPrompt !== undefined);

async function askAndStop(agentId: string, taskId: string, known: ReadonlySet<string | number>) {
  const prompt = await waitFor("a question card", () =>
    prompts(agentId).find((entry) => !known.has(entry.requestId) && !entry.detached),
  );
  await waitFor("the question in the thread", () => questionMessage(agentId, taskId, prompt.turnId));
  stopWaitingFor(prompt.turnId);
  await waitFor("the end of the question call", () =>
    fakeEntries().some((entry) => entry.method === "tool-result" && entry.turnId === prompt.turnId),
  );
  const after = prompts(agentId).find((entry) => entry.requestId === prompt.requestId);
  return {
    prompt,
    result: {
      turnId: prompt.turnId,
      threadId: prompt.threadId,
      detachedAfterStop: after?.detached === true,
      stillListed: after !== undefined,
      resolution: questionMessage(agentId, taskId, prompt.turnId)?.questionPrompt?.resolution?.status ?? null,
    } satisfies QuestionCase,
  };
}

try {
  await runCauseEffect(agents.initialize());
  const agent = await runCauseEffect(
    agents.createAgent({
      name: "Asker",
      description: "Asks questions in a routine thread.",
      avatarSeed: "asker",
      avatarHue: null,
      initialMessage: "Hello.",
    }),
  );
  await waitFor("the first turn", () =>
    agents.listQueue(agent.id).deliveries.every((delivery) => ended(delivery.status)),
  );
  const routine = agents.createRoutine({
    agentId: agent.id,
    name: "Color check",
    instruction: `Ask the user for a color. ${askCalls("Routine run")}`,
    active: false,
    timezone: "UTC",
    schedule: { kind: "daily", time: "09:00" },
    runIn: "thread",
  });
  const run = await runCauseEffect(agents.testRoutine({ agentId: agent.id, routineId: routine.id }));
  const task = await waitFor("the routine thread", () =>
    agents.listTasks(agent.id).tasks.find((entry) => entry.routineId === routine.id),
  );

  const routineCase = await askAndStop(agent.id, task.id, new Set());
  report.routineRun = routineCase.result;
  pass(
    "the routine-run question is in the routine thread",
    routineCase.result.threadId === task.threadId,
    routineCase.result,
  );
  pass(
    "a routine-run question expires when the provider stops waiting",
    !routineCase.result.stillListed && routineCase.result.resolution === "expired",
    routineCase.result,
  );
  const deliveryId = run.deliveryId;
  assert.ok(deliveryId, "The routine run has a delivery.");
  await waitFor("the routine run to end", () => ended(mailbox.getDelivery(deliveryId)?.delivery.status));

  if (agents.listTasks(agent.id).tasks.find((entry) => entry.id === task.id)?.state === "closed")
    agents.reopenTask({ agentId: agent.id, taskId: task.id });
  await runCauseEffect(
    agents.sendMessage({ agentId: agent.id, taskId: task.id, text: `Ask me again. ${askCalls("User turn")}` }),
  );
  const userCase = await askAndStop(agent.id, task.id, new Set([routineCase.prompt.requestId]));
  report.userTurn = userCase.result;
  pass("the user-turn question is in the routine thread", userCase.result.threadId === task.threadId, userCase.result);
  pass(
    "a user-turn question in a routine thread stays open when the provider stops waiting",
    userCase.result.detachedAfterStop && userCase.result.resolution === null,
    userCase.result,
  );
  await waitFor("the user turn to end", () =>
    agents.listQueue(agent.id).deliveries.every((delivery) => ended(delivery.status)),
  );
  pass(
    "the open question stays listed after its turn ends",
    prompts(agent.id).some((entry) => entry.requestId === userCase.prompt.requestId && entry.detached === true),
  );

  const turnsBefore = new Set(fakeEntries().flatMap((entry) => (entry.method === "turn/start" ? [entry.turnId] : [])));
  const routineThreadId = fakeEntries().find(
    (entry) => entry.method === "turn/start" && entry.turnId === userCase.prompt.turnId,
  )?.threadId;
  await runCauseEffect(
    agents.respondToPrompt({ requestId: userCase.prompt.requestId, answers: { [QUESTION_ID]: [LATE_ANSWER] } }),
  );
  const lateTurn = await waitFor("the late answer turn", () =>
    fakeEntries().find(
      (entry) =>
        entry.method === "turn/start" && !turnsBefore.has(entry.turnId) && entry.text?.includes(LATE_ANSWER) === true,
    ),
  );
  report.lateAnswer = {
    reachedRoutineThread: lateTurn.threadId === routineThreadId,
    cardStatus: questionMessage(agent.id, task.id, userCase.prompt.turnId)?.questionPrompt?.resolution?.status ?? null,
    turnText: lateTurn.text ?? null,
  };
  pass("the late answer goes to the routine thread", report.lateAnswer.reachedRoutineThread, report.lateAnswer);
  pass("the answered card shows the answer", report.lateAnswer.cardStatus === "answered", report.lateAnswer);
  pass(
    "the answered card leaves the open questions",
    !prompts(agent.id).some((entry) => entry.requestId === userCase.prompt.requestId),
  );
  await waitFor("the late answer turn to end", () =>
    agents.listQueue(agent.id).deliveries.every((delivery) => ended(delivery.status)),
  );

  detachAfterMs = 300;
  const knownPrompts = new Set([routineCase.prompt.requestId, userCase.prompt.requestId]);
  await runCauseEffect(
    agents.sendMessage({ agentId: agent.id, taskId: task.id, text: `One more. ${askCalls("Timer turn")}` }),
  );
  const timerPrompt = await waitFor("the timer question card", () =>
    prompts(agent.id).find((entry) => !knownPrompts.has(entry.requestId)),
  );
  const timerDetached = await waitFor("the timer question to stay open", () =>
    prompts(agent.id).find((entry) => entry.requestId === timerPrompt.requestId && entry.detached === true),
  );
  report.timerTurn = {
    turnId: timerDetached.turnId,
    detached: true,
    resolution: questionMessage(agent.id, task.id, timerDetached.turnId)?.questionPrompt?.resolution?.status ?? null,
  };
  pass(
    "a user-turn question in a routine thread stays open when its answer limit ends",
    report.timerTurn.resolution === null && timerDetached.threadId === task.threadId,
    report.timerTurn,
  );
  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.exitCode = 1;
} finally {
  await runCauseEffect(agents.stop()).catch(() => {});
  database.close();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
  process.stdout.write(`${report.passed ? "PASS" : "FAIL"} ${join(OUT, "report.json")}\n`);
  if (report.error) process.stdout.write(`${report.error}\n`);
}

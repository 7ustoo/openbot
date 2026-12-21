import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type AgentEvent } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import { completeLines } from "./complete-lines";

const OUT = resolve(import.meta.dirname, "../.openbot-build/codex-always-allow-release-e2e");
const root = await mkdtemp(join(tmpdir(), "openbot-codex-always-allow-"));
const userData = join(root, "user-data");
const home = join(root, "home");
const logPath = join(root, "protocol.jsonl");
const fakeCodex = join(root, "codex");
const defaultHome = join(home, ".codex");

process.env.HOME = home;
process.env.CODEX_HOME = defaultHome;
process.env.OPENBOT_CODEX_PATH = fakeCodex;
process.env.OPENBOT_FAKE_CODEX_LOG = logPath;
mkdirSync(defaultHome, { recursive: true });

const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { runCauseEffect } = await import("../src/backend/effect-boundary");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");

const FAKE_CODEX = `#!/usr/bin/env node
const fs = require("node:fs");
if (process.argv.includes("--version")) {
  process.stdout.write("codex-cli 0.179.0\\n");
  process.exit(0);
}
const log = (entry) => fs.appendFileSync(process.env.OPENBOT_FAKE_CODEX_LOG, JSON.stringify({ pid: process.pid, ...entry }) + "\\n");
const placeholder = () => ({ openbot_probe: { command: "openbot-mcp", enabled: false } });
const userLayer = { name: { type: "user", file: "/fake/.codex/config.toml", profile: null }, version: "1", config: { mcp_servers: placeholder() } };
const config = { config: { mcp_servers: placeholder() }, layers: [userLayer] };
const loaded = new Set();
const elicitations = new Map();
let buffer = "";
let threads = 0;
let turns = 0;
let requests = 0;
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});
const write = (message) => process.stdout.write(JSON.stringify(message) + "\\n");
const completeTurn = (threadId, turnId) => {
  const item = { type: "agentMessage", id: "message-" + turnId, text: "Done.", phase: "final_answer" };
  write({ method: "item/completed", params: { threadId, turnId, item } });
  write({ method: "turn/completed", params: { threadId, turn: { id: turnId, status: "completed" } } });
  log({ sent: "turn/completed", threadId });
};
const saveApproval = () => {
  const servers = { openbot_probe: { ...placeholder().openbot_probe, tools: { echo: { approval_mode: "approve" } } } };
  config.config.mcp_servers = servers;
  userLayer.config.mcp_servers = servers;
  userLayer.version = "2";
  log({ saved: "openbot_probe/echo" });
};
const answered = (message) => {
  const pending = elicitations.get(message.id);
  if (!pending) return;
  elicitations.delete(message.id);
  const persist = message.result && message.result._meta ? message.result._meta.persist : null;
  log({ consent: message.result ? message.result.action : null, persist, threadId: pending.threadId });
  if (persist !== "always") return completeTurn(pending.threadId, pending.turnId);
  setTimeout(() => {
    saveApproval();
    completeTurn(pending.threadId, pending.turnId);
  }, 300);
};
const answer = (message) => {
  const params = message.params || {};
  switch (message.method) {
    case "initialize": return write({ id: message.id, result: {} });
    case "account/read": return write({ id: message.id, result: { account: { type: "chatgpt", email: "codex@example.com" } } });
    case "account/rateLimits/read": return write({ id: message.id, result: { rateLimits: { limitId: "codex", primary: null, secondary: null }, rateLimitsByLimitId: null } });
    case "model/list": return write({ id: message.id, result: { data: [{ model: "gpt-5.5", displayName: "GPT-5.5" }] } });
    case "plugin/list": return write({ id: message.id, result: { marketplaces: [] } });
    case "config/read": return write({ id: message.id, result: config });
    case "config/batchWrite": return write({ id: message.id, result: {} });
    case "thread/start": {
      const id = "thread-" + process.pid + "-" + (++threads);
      loaded.add(id);
      return write({ id: message.id, result: { thread: { id, turns: [] } } });
    }
    case "thread/resume": {
      loaded.add(params.threadId);
      const tools = (((params.config || {}).mcp_servers || {}).openbot_probe || {}).tools || {};
      log({ resumed: params.threadId, approval: (tools.echo || {}).approval_mode || null });
      return write({ id: message.id, result: { thread: { id: params.threadId, turns: [] } } });
    }
    case "thread/unsubscribe":
      loaded.delete(params.threadId);
      return write({ id: message.id, result: { status: "unsubscribed" } });
    case "thread/archive":
      loaded.delete(params.threadId);
      return write({ id: message.id, result: {} });
    case "thread/backgroundTerminals/list": return write({ id: message.id, result: { data: [], nextCursor: null } });
    case "thread/turns/list": return write({ id: message.id, result: { data: [], nextCursor: null } });
    case "turn/start": {
      if (!loaded.has(params.threadId))
        return write({ id: message.id, error: { code: -32600, message: "thread not found: " + params.threadId } });
      const turnId = "turn-" + process.pid + "-" + (++turns);
      write({ id: message.id, result: { turn: { id: turnId, status: "inProgress", items: [] } } });
      write({ method: "turn/started", params: { threadId: params.threadId, turn: { id: turnId } } });
      const text = ((params.input || [])[0] || {}).text || "";
      if (!text.includes("CALL echo")) return setTimeout(() => completeTurn(params.threadId, turnId), 50);
      const id = "elicit-" + (++requests);
      elicitations.set(id, { threadId: params.threadId, turnId });
      return write({
        id,
        method: "mcpServer/elicitation/request",
        params: {
          threadId: params.threadId,
          turnId,
          serverName: "openbot_probe",
          mode: "form",
          message: "Allow the openbot_probe MCP server to run tool \\"echo\\"?",
          requestedSchema: { type: "object", properties: {} },
          _meta: { codex_approval_kind: "mcp_tool_call", persist: ["session", "always"], tool_name: "echo" },
        },
      });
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
      log({ method: message.method ?? null, threadId: (message.params || {}).threadId ?? null });
      if (message.method && message.id !== undefined) answer(message);
      else if (!message.method && message.id !== undefined) answered(message);
    }
    newline = buffer.indexOf("\\n");
  }
});
`;

interface ProtocolLine {
  pid: number;
  method?: string | null;
  threadId?: string | null;
  sent?: string;
  saved?: string;
  consent?: string | null;
  persist?: string | null;
  resumed?: string;
  approval?: string | null;
}

interface Report {
  passed: boolean;
  allowOnce?: { persist: string | null; idleChatKept: boolean };
  alwaysAllow?: {
    persist: string | null;
    idleChatReleased: boolean;
    releasedAfterSave: boolean;
    askingChatKeptDuringTurn: boolean;
  };
  idleChatNext?: { sameSession: boolean; resumed: boolean; resumedWithApproval: boolean; newThreads: number };
  errors?: { agentId: string; code: string; message: string }[];
  error?: string;
}

const report: Report = { passed: false };
const unused = () => Effect.die(new Error("Not used by this check."));
const browser: AgentBrowserHost = {
  listTabs: () => [],
  toolCanUseTab: () => false,
  beginTakeover: unused,
  endTakeover: () => {},
  userControlTabFor: () => null,
  awaitUserControlRelease: unused,
  resolveUploadTarget: unused,
  handleDynamicTool: unused,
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

function protocol(): ProtocolLine[] {
  try {
    return completeLines(readFileSync(logPath, "utf8"))
      .filter(Boolean)
      .map((line): ProtocolLine => JSON.parse(line));
  } catch {
    return [];
  }
}

async function waitFor<T>(label: string, read: () => T | null | undefined | false, timeoutMs = 20_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((done) => setTimeout(done, 25));
  }
}

const findFrom = (from: number, match: (line: ProtocolLine) => boolean) => {
  const index = protocol().slice(from).findIndex(match);
  return index < 0 ? -1 : from + index;
};
const requested = (method: string, threadId: string, from = 0) =>
  findFrom(from, (line) => line.method === method && line.threadId === threadId);
const turnEnded = (threadId: string, from: number) =>
  findFrom(from, (line) => line.sent === "turn/completed" && line.threadId === threadId);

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
  codexIdleSessions: { releaseAfterMs: 10 * 60_000, idleLimit: 2 },
});
const errors: { agentId: string; code: string; message: string }[] = [];
const prompts: Extract<AgentEvent, { type: "prompt" }>[] = [];
agents.on("event", (event) => {
  if (event.type === "error" && event.agentId)
    errors.push({ agentId: event.agentId, code: event.code ?? "", message: event.message });
  if (event.type === "prompt") prompts.push(event);
});

const idle = (agentId: string) =>
  !agents.listQueue(agentId).deliveries.some((delivery) => ["queued", "starting", "running"].includes(delivery.status));

async function createAgent(name: string): Promise<{ agentId: string; thread: string }> {
  const agent = await runCauseEffect(
    agents.createAgent({
      name,
      description: "Checks Always allow on a Codex MCP tool.",
      avatarSeed: name.toLowerCase(),
      avatarHue: null,
      initialMessage: "First message.",
    }),
  );
  const thread = await waitFor(`the first turn of ${name} to end`, () => {
    const session = store.activeProviderSession(agent.id)?.externalSessionId;
    return session && turnEnded(session, 0) >= 0 && idle(agent.id) ? session : null;
  });
  return { agentId: agent.id, thread };
}

async function answerConsent(agentId: string, choice: string): Promise<number> {
  const seen = prompts.length;
  const from = protocol().length;
  await runCauseEffect(agents.sendMessage({ agentId, text: "CALL echo" }));
  const prompt = await waitFor("the MCP consent card", () =>
    prompts.slice(seen).find((one) => one.agentId === agentId),
  );
  const question = prompt.questions[0];
  if (!question?.options?.some((option) => option.label === choice))
    throw new Error(`The consent card has no "${choice}" option.`);
  await runCauseEffect(agents.respondToPrompt({ requestId: prompt.requestId, answers: { [question.id]: [choice] } }));
  return from;
}

try {
  await runCauseEffect(agents.initialize());
  await waitFor("Codex to be ready", () => agents.getStatus().phase === "ready");
  const idleChat = await createAgent("Idle");
  const asker = await createAgent("Asker");

  const onceFrom = await answerConsent(asker.agentId, "Allow once");
  const onceEnd = await waitFor("the Allow once turn to end", () => {
    const end = turnEnded(asker.thread, onceFrom);
    return end >= 0 && idle(asker.agentId) ? end : null;
  });
  report.allowOnce = {
    persist: protocol().find((line, index) => index >= onceFrom && line.consent !== undefined)?.persist ?? null,
    idleChatKept: requested("thread/unsubscribe", idleChat.thread, onceFrom) < 0 && onceEnd >= 0,
  };

  const alwaysFrom = await answerConsent(asker.agentId, "Always allow");
  const released = await waitFor("the release of the idle chat", () => {
    const index = requested("thread/unsubscribe", idleChat.thread, alwaysFrom);
    return index >= 0 ? index : null;
  });
  const saved = findFrom(alwaysFrom, (line) => line.saved !== undefined);
  const askerEnd = await waitFor("the Always allow turn to end", () => {
    const end = turnEnded(asker.thread, alwaysFrom);
    return end >= 0 && idle(asker.agentId) ? end : null;
  });
  const askerReleased = requested("thread/unsubscribe", asker.thread, alwaysFrom);
  report.alwaysAllow = {
    persist: protocol().find((line, index) => index >= alwaysFrom && line.consent !== undefined)?.persist ?? null,
    idleChatReleased: true,
    releasedAfterSave: saved >= 0 && released > saved,
    askingChatKeptDuringTurn: askerReleased < 0 || askerReleased > askerEnd,
  };

  const nextFrom = protocol().length;
  await runCauseEffect(agents.sendMessage({ agentId: idleChat.agentId, text: "Next message." }));
  await waitFor(
    "the next turn of the idle chat",
    () => turnEnded(idleChat.thread, nextFrom) >= 0 && idle(idleChat.agentId),
  );
  const resume = protocol()
    .slice(nextFrom)
    .find((line) => line.resumed === idleChat.thread);
  report.idleChatNext = {
    sameSession: store.activeProviderSession(idleChat.agentId)?.externalSessionId === idleChat.thread,
    resumed: resume !== undefined,
    resumedWithApproval: resume?.approval === "approve",
    newThreads: protocol()
      .slice(nextFrom)
      .filter((line) => line.method === "thread/start").length,
  };
  report.errors = errors;
  report.passed =
    report.allowOnce.persist === null &&
    report.allowOnce.idleChatKept &&
    report.alwaysAllow.persist === "always" &&
    report.alwaysAllow.releasedAfterSave &&
    report.alwaysAllow.askingChatKeptDuringTurn &&
    report.idleChatNext.sameSession &&
    report.idleChatNext.resumed &&
    report.idleChatNext.resumedWithApproval &&
    report.idleChatNext.newThreads === 0 &&
    errors.length === 0;
} catch (error) {
  report.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  report.errors = errors;
} finally {
  await runCauseEffect(agents.stop()).catch(() => {});
  database.close();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.passed) process.exitCode = 1;
}

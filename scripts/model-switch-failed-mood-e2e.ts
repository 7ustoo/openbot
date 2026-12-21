import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type AgentEvent } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";

const OUT = resolve(import.meta.dirname, "../.openbot-build/model-switch-failed-mood-e2e");
const root = await mkdtemp(join(tmpdir(), "openbot-failed-mood-"));
const userData = join(root, "user-data");
const home = join(root, "home");
const fakeCodex = join(root, "codex");
const turnLog = join(root, "turns.jsonl");

process.env.HOME = home;
process.env.CODEX_HOME = join(home, ".codex");
process.env.OPENBOT_CODEX_PATH = fakeCodex;
mkdirSync(home, { recursive: true });

const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { runCauseEffect } = await import("../src/backend/effect-boundary");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");

const FAKE_CODEX = `#!/usr/bin/env node
const { appendFileSync } = require("node:fs");
if (process.argv.includes("--version")) {
  process.stdout.write("codex-cli 0.160.1\\n");
  process.exit(0);
}
const config = { config: { mcp_servers: {} }, layers: [{ name: { type: "user", file: "/fake/.codex/config.toml", profile: null }, version: "1", config: { mcp_servers: {} } }] };
let buffer = "";
let threads = 0;
let turns = 0;
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});
const write = (message) => process.stdout.write(JSON.stringify(message) + "\\n");
const answer = (message) => {
  const params = message.params || {};
  switch (message.method) {
    case "initialize": return write({ id: message.id, result: {} });
    case "account/read": return write({ id: message.id, result: { account: { type: "chatgpt", email: "codex@example.com" } } });
    case "account/rateLimits/read": return write({ id: message.id, result: { rateLimits: { limitId: "codex", primary: { usedPercent: 10, windowDurationMins: 300, resetsAt: Math.floor(Date.now() / 1000) + 3600 }, secondary: null }, rateLimitsByLimitId: null } });
    case "model/list": return write({ id: message.id, result: { data: [{ model: "gpt-6-luna", displayName: "GPT-6 Luna" }, { model: "gpt-6-terra", displayName: "GPT-6 Terra" }] } });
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
      const turnId = "turn-" + process.pid + "-" + (++turns);
      const input = JSON.stringify(params.input[params.input.length - 1]);
      appendFileSync(${JSON.stringify(turnLog)}, JSON.stringify({ model: params.model, input }) + "\\n");
      write({ id: message.id, result: { turn: { id: turnId, status: "inProgress", items: [] } } });
      write({ method: "turn/started", params: { threadId: params.threadId, turn: { id: turnId } } });
      setTimeout(() => {
        const limit = input.includes("free limit");
        if (params.model !== "gpt-6-terra" && (limit || input.includes("plain failure"))) {
          const error = { message: limit ? "The free model is out of requests for today." : "The model could not answer." };
          write({ method: "error", params: { threadId: params.threadId, turnId, error, willRetry: false, ...(limit ? { causeCode: "usage_limit" } : {}) } });
          write({ method: "turn/completed", params: { threadId: params.threadId, turn: { id: turnId, status: "failed", error } } });
          return;
        }
        const item = { type: "agentMessage", id: "message-" + turnId, text: "Done.", phase: "final_answer" };
        write({ method: "item/completed", params: { threadId: params.threadId, turnId, item } });
        write({ method: "turn/completed", params: { threadId: params.threadId, turn: { id: turnId, status: "completed" } } });
      }, input.includes("slow") ? 1500 : 50);
      return;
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
    }
    newline = buffer.indexOf("\\n");
  }
});
`;

interface CaseReport {
  name: string;
  details: unknown;
  passed: boolean;
}

const report: { cases: CaseReport[]; passed: boolean; error?: string } = { cases: [], passed: false };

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

function loggedTurns(): { model: string; input: string }[] {
  try {
    return readFileSync(turnLog, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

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
});

const failedTurnOf = (agentId: string) =>
  agents.getRuntimeSnapshot().failedTurns.find((turn) => turn.agentId === agentId)?.turnId;
const working = (agentId: string) => agents.getRuntimeSnapshot().activeTurns.some((turn) => turn.agentId === agentId);
const clearQueue = async (agentId: string) => {
  for (const delivery of agents.listQueue(agentId).deliveries)
    if (delivery.status === "queued" || delivery.status === "failed")
      await runCauseEffect(agents.cancelQueuedMessage(agentId, delivery.id)).catch(() => undefined);
};
const createOnLuna = (name: string, initialMessage: string) =>
  runCauseEffect(
    agents.createAgent({
      name,
      description: "Fails its first turn on GPT-6 Luna.",
      avatarSeed: name.toLowerCase(),
      avatarHue: null,
      initialMessage,
      provider: "codex",
      model: "gpt-6-luna",
    }),
  );
const failingAgent = async (name: string, initialMessage: string, keepQueue = false) => {
  const created = await createOnLuna(name, initialMessage);
  const turnId = await waitFor(`the turn of ${name} to fail`, () => failedTurnOf(created.id));
  if (!keepQueue) await clearQueue(created.id);
  return { id: created.id, turnId };
};

try {
  await runCauseEffect(agents.initialize());

  const limited = await failingAgent("Limited", "Hit the free limit.");
  assert.equal(
    agents
      .listQueue(limited.id)
      .deliveries.filter((delivery) => delivery.status === "queued" || delivery.status === "running").length,
    0,
    "No message waits after the cancel.",
  );
  report.cases.push({ name: "a turn that hits the limit marks the agent as failed", details: limited, passed: true });

  const turnsBefore = loggedTurns().length;
  await runCauseEffect(agents.updateAgent({ agentId: limited.id, model: "gpt-6-terra" }));
  assert.equal(
    agents.listAgents().find((candidate) => candidate.id === limited.id)?.model,
    "gpt-6-terra",
    "The switch takes effect at once, because the agent is idle.",
  );
  await waitFor("the failed mark to clear after the switch", () => failedTurnOf(limited.id) === undefined, 5_000);
  assert.equal(loggedTurns().length, turnsBefore, "The switch starts no turn.");
  report.cases.push({
    name: "moving off the limited model clears the failed mark",
    details: { turnsBefore },
    passed: true,
  });

  const effort = await failingAgent("Effort", "Hit the free limit again.");
  await runCauseEffect(agents.updateAgent({ agentId: effort.id, reasoningEffort: "high" }));
  assert.equal(failedTurnOf(effort.id), effort.turnId, "A change that keeps the model keeps the failed mark.");
  report.cases.push({ name: "a change that keeps the model keeps the failed mark", details: effort, passed: true });

  const plain = await failingAgent("Plain", "A plain failure.");
  await runCauseEffect(agents.updateAgent({ agentId: plain.id, model: "gpt-6-terra" }));
  assert.equal(failedTurnOf(plain.id), plain.turnId, "A failure that is not a usage limit keeps its mark.");
  report.cases.push({
    name: "a failure that is not a usage limit keeps its mark after a switch",
    details: plain,
    passed: true,
  });

  const seen: { agentId: string | null; event: string }[] = [];
  const recordEvent = (event: AgentEvent) => {
    if (event.type === "turn-completed") seen.push({ agentId: event.agentId, event: `completed:${event.status}` });
    if (event.type === "runtime-snapshot")
      seen.push({
        agentId: null,
        event: `snapshot:${event.snapshot.failedTurns.map((turn) => turn.agentId).join(",")}`,
      });
  };
  agents.on("event", recordEvent);
  const early = await createOnLuna("Early", "Hit the slow free limit.");
  await waitFor("the slow turn to start", () => working(early.id));
  await runCauseEffect(agents.updateAgent({ agentId: early.id, model: "gpt-6-terra" }));
  const switchedDuringTurn = agents.listAgents().find((candidate) => candidate.id === early.id)?.model;
  const ended = await waitFor("the slow turn to end", () => {
    const statuses = agents.listQueue(early.id).deliveries.map((delivery) => delivery.status);
    return (
      !working(early.id) &&
      statuses.length > 0 &&
      statuses.every((status) => status !== "queued" && status !== "starting" && status !== "running") &&
      statuses
    );
  });
  agents.off("event", recordEvent);
  const completedAt = seen.findLastIndex((entry) => entry.agentId === early.id && entry.event.startsWith("completed:"));
  const lastSnapshot = seen.slice(completedAt + 1).findLast((entry) => entry.event.startsWith("snapshot:"));
  assert.ok(completedAt >= 0, "The slow turn sends turn-completed.");
  assert.ok(
    lastSnapshot !== undefined && !lastSnapshot.event.includes(early.id),
    `A runtime snapshot with no failed turn follows turn-completed, so clients drop the face: ${JSON.stringify(seen.slice(completedAt))}`,
  );
  if (switchedDuringTurn === "gpt-6-terra")
    assert.equal(
      failedTurnOf(early.id),
      undefined,
      "A switch during the turn leaves no failed mark when the turn ends.",
    );
  else await waitFor("the queued switch to clear the failed mark", () => failedTurnOf(early.id) === undefined, 10_000);
  report.cases.push({
    name: "a switch while the limited turn runs leaves no failed mark",
    details: { switchedDuringTurn, ended, afterCompleted: seen.slice(completedAt) },
    passed: true,
  });

  const retried = await failingAgent("Retried", "Hit the free limit to retry.", true);
  await runCauseEffect(agents.updateAgent({ agentId: retried.id, model: "gpt-6-terra" }));
  await waitFor("the failed mark to clear before the retry", () => failedTurnOf(retried.id) === undefined, 5_000);
  const turnsBeforeRetry = loggedTurns().length;
  await runCauseEffect(agents.retryTurn({ agentId: retried.id, turnId: retried.turnId }));
  const retry = await waitFor("the retry to run on GPT-6 Terra", () =>
    loggedTurns()
      .slice(turnsBeforeRetry)
      .find((turn) => turn.input.includes("retry")),
  );
  assert.equal(retry.model, "gpt-6-terra", "The retry runs on the new model.");
  await waitFor("the retried message to complete", () =>
    agents.listQueue(retried.id).deliveries.every((delivery) => delivery.status === "completed"),
  );
  report.cases.push({ name: "retry still works after the switch clears the mark", details: { retry }, passed: true });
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

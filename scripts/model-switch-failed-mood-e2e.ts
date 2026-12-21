import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";

const OUT = resolve(import.meta.dirname, "../.openbot-build/model-switch-failed-mood-e2e");
const root = await mkdtemp(join(tmpdir(), "openbot-failed-mood-"));
const userData = join(root, "user-data");
const home = join(root, "home");
const fakeCodex = join(root, "codex");
const consumeLog = join(root, "consumed.jsonl");
const refusedLog = join(root, "refused.jsonl");
const turnLog = join(root, "turns.jsonl");
const modelLog = join(root, "models.jsonl");
const switchedFlag = join(root, "switched");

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
const { appendFileSync, existsSync, readFileSync, rmSync } = require("node:fs");
if (process.argv.includes("--version")) {
  process.stdout.write("codex-cli 0.160.1\\n");
  process.exit(0);
}
const config = { config: { mcp_servers: {} }, layers: [{ name: { type: "user", file: "/fake/.codex/config.toml", profile: null }, version: "1", config: { mcp_servers: {} } }] };
let buffer = "";
let threads = 0;
let turns = 0;
let credits = 2;
let spent = false;
let hit = false;
const resetsAt = Math.floor(Date.now() / 1000) + 3600;
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});
const write = (message) => process.stdout.write(JSON.stringify(message) + "\\n");
const rateLimits = () => ({
  rateLimits: { limitId: "codex", primary: { usedPercent: spent ? 100 : 10, windowDurationMins: 300, resetsAt }, secondary: null },
  rateLimitsByLimitId: null,
  rateLimitResetCredits: { availableCount: credits, credits: null },
});
const answer = (message) => {
  const params = message.params || {};
  switch (message.method) {
    case "initialize": return write({ id: message.id, result: {} });
    case "account/read": return write({ id: message.id, result: { account: { type: "chatgpt", email: "codex@example.com" } } });
    case "account/rateLimits/read": return write({ id: message.id, result: rateLimits() });
    case "account/rateLimitResetCredit/consume": {
      const outcome = credits === 0 ? "noCredit" : spent ? "reset" : "nothingToReset";
      if (outcome === "reset") { credits -= 1; spent = false; }
      appendFileSync(${JSON.stringify(consumeLog)}, JSON.stringify({ idempotencyKey: params.idempotencyKey, outcome }) + "\\n");
      return write({ id: message.id, result: { outcome } });
    }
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
      if (!hit && input.includes("limit")) { hit = true; spent = true; }
      if (input.includes("Exhaust")) spent = true;
      if (existsSync(${JSON.stringify(switchedFlag)})) { rmSync(${JSON.stringify(switchedFlag)}); spent = false; }
      appendFileSync(${JSON.stringify(turnLog)}, JSON.stringify(params.input) + "\\n");
      appendFileSync(${JSON.stringify(modelLog)}, JSON.stringify(params.model) + "\\n");
      const refused = existsSync(${JSON.stringify(refusedLog)}) ? readFileSync(${JSON.stringify(refusedLog)}, "utf8").split("\\n") : [];
      const transient = input.includes("transient") && !refused.includes(input);
      if (transient) appendFileSync(${JSON.stringify(refusedLog)}, input + "\\n");
      write({ id: message.id, result: { turn: { id: turnId, status: "inProgress", items: [] } } });
      write({ method: "turn/started", params: { threadId: params.threadId, turn: { id: turnId } } });
      setTimeout(() => {
        if (params.model !== "gpt-6-terra" && (input.includes("free limit") || input.includes("plain failure"))) {
          const limit = input.includes("free limit");
          const error = { message: limit ? "The free model is out of requests for today." : "The model could not answer." };
          write({ method: "error", params: { threadId: params.threadId, turnId, error, willRetry: false, ...(limit ? { causeCode: "usage_limit" } : {}) } });
          write({ method: "turn/completed", params: { threadId: params.threadId, turn: { id: turnId, status: "failed", error } } });
          return;
        }
        const item = { type: "agentMessage", id: "message-" + turnId, text: "Done.", phase: "final_answer" };
        write({ method: "item/completed", params: { threadId: params.threadId, turnId, item } });
        write({ method: "turn/completed", params: { threadId: params.threadId, turn: { id: turnId, status: "completed" } } });
      }, 50);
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

function turnCount(): number {
  try {
    return readFileSync(turnLog, "utf8").split("\n").filter(Boolean).length;
  } catch {
    return 0;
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

try {
  await runCauseEffect(agents.initialize());
  const agent = await runCauseEffect(
    agents.createAgent({
      name: "Limited",
      description: "Hits the usage limit, then moves to another model.",
      avatarSeed: "limited",
      avatarHue: null,
      initialMessage: "Hit the free limit.",
      provider: "codex",
      model: "gpt-6-luna",
    }),
  );
  const failedTurnId = await waitFor("the limited turn to fail", () => failedTurnOf(agent.id));
  for (const delivery of agents.listQueue(agent.id).deliveries)
    if (delivery.status === "queued" || delivery.status === "failed")
      await runCauseEffect(agents.cancelQueuedMessage(agent.id, delivery.id)).catch(() => undefined);
  const open = agents
    .listQueue(agent.id)
    .deliveries.filter((delivery) => delivery.status === "queued" || delivery.status === "running");
  assert.equal(open.length, 0, "No message waits after the cancel.");
  assert.equal(failedTurnOf(agent.id), failedTurnId, "The failed mark stays while the agent is on the limited model.");
  report.cases.push({
    name: "a turn that hits the limit marks the agent as failed",
    details: { failedTurnId },
    passed: true,
  });

  const turnsBefore = turnCount();
  await runCauseEffect(agents.updateAgent({ agentId: agent.id, model: "gpt-6-terra" }));
  assert.equal(
    agents.listAgents().find((candidate) => candidate.id === agent.id)?.model,
    "gpt-6-terra",
    "The switch takes effect at once, because the agent is idle.",
  );
  await waitFor("the failed mark to clear after the switch", () => failedTurnOf(agent.id) === undefined, 5_000);
  assert.equal(turnCount(), turnsBefore, "The switch starts no turn.");
  report.cases.push({
    name: "moving off the limited model clears the failed mark",
    details: { turnsBefore },
    passed: true,
  });

  const clearQueue = async (agentId: string) => {
    for (const delivery of agents.listQueue(agentId).deliveries)
      if (delivery.status === "queued" || delivery.status === "failed")
        await runCauseEffect(agents.cancelQueuedMessage(agentId, delivery.id)).catch(() => undefined);
  };
  const failingAgent = async (name: string, initialMessage: string) => {
    const created = await runCauseEffect(
      agents.createAgent({
        name,
        description: "Fails its first turn.",
        avatarSeed: name.toLowerCase(),
        avatarHue: null,
        initialMessage,
        provider: "codex",
        model: "gpt-6-luna",
      }),
    );
    const turnId = await waitFor(`the turn of ${name} to fail`, () => failedTurnOf(created.id));
    await clearQueue(created.id);
    return { id: created.id, turnId };
  };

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

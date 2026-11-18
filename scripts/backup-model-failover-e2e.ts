// Checks that a provider error moves an agent set to switch without asking to its next backup model,
// and that read_agent shows the move (#2834). Runs the real agent service on a temporary profile. Claude is the real `ClaudeAgentClient`,
// which the Claude Agent SDK connects to a stand-in `claude` executable. The stand-in answers each
// message on its current model, and fails it with the CLI's report of an Anthropic overload (529)
// when that model is in `failing.json`. A message with `act-then-fail` writes text before it fails.
// Checks:
//   1. A turn that wrote text before the error continues on the backup model, and a thread turn
//      moves to it too (#8406). So does a WhatsApp conversation turn, and the conversation gets the
//      backup's answer (#11015). These run after check 5.
//   2. An agent with no backup models fails with its error, as before.
//   3. A turn that did nothing yet runs again on the backup model, with a note and no error. The
//      stand-in, as Claude Code, does not run a uuid again, and history import keeps one request.
//   4. read_agent shows the backup model, and the model to go back to with the provider error as cause.
//   5. After a restart, the agent goes back to its own model, with a note.
// Also checks continuation after a usage limit interrupts partial work: on a backup, or with no
// ready backup on the same model when its limit ends (#6660).
// A spent credit balance moves to a backup with a note that names the spent model and what to do (#7965).
// A message runs again after its Claude process closed and resumed the saved session, and a message
// whose uuid the saved session holds runs with a new uuid (#9270).
// When a usage limit refuses the turn that Claude starts by itself for a background subagent's report,
// the request that started the subagent continues on the backup with that report. A report that a
// completed turn read does not make its request run again (#9493). When the plan refuses only the
// subagent's requests and Claude's own turn then ends with no answer, the request continues on the backup too (#11141).
// A model that is chosen again while a provider error holds it gets one turn before the agent moves to a backup (#11992).
// `bun run test:backup-model-failover`. Writes .openbot-build/backup-model-failover-e2e/report.json.
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  AGENT_PROVIDERS,
  type AgentEvent,
  type AgentModelId,
  DEFAULT_PROVIDER_ACCOUNT_ID,
  defaultProviderModel,
  MODEL_SWITCH_ITEM_TYPES,
} from "@openbot/contracts/ipc";
import { isDynamicRecord } from "@openbot/contracts/runtime-values";
import { sourceText } from "@openbot/i18n/source";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import type { AgentClient, DiagnosticOrigin } from "../src/backend/agent-client";
import type { ClaudeCliInfo } from "../src/backend/cli";
import type { AppServerNotification, AppServerRequest, RequestId, ResponseDecoder } from "../src/backend/protocol";
import { providerSync } from "../src/backend/provider-client-effects";
import type { ReadProviderHistory } from "../src/backend/provider-history";

const OUT = resolve(import.meta.dirname, "../.openbot-build/backup-model-failover-e2e");
const root = await mkdtemp(join(tmpdir(), "openbot-backup-model-failover-"));
const userData = join(root, "user-data");
const home = join(root, "home");
const turnLog = join(root, "claude-turns.jsonl");
const failingFile = join(root, "failing.json");
const claudeExecutable = join(root, "claude");
const PRIMARY: AgentModelId = defaultProviderModel("claude");
const BACKUP: AgentModelId = PRIMARY === "claude-sonnet-5-5" ? "claude-opus-5-5" : "claude-sonnet-5-5";
// The text the Claude CLI writes in an outage. It names no HTTP status phrase, only the 529 and its type.
const PROVIDER_ERROR =
  'API Error: 529 {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"},"request_id":"req_e2e"}';

// Before the service modules load: the stores and the CLI search read these.
process.env.HOME = home;
process.env.OPENBOT_CLAUDE_PATH = claudeExecutable;
mkdirSync(home, { recursive: true });

const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { ClaudeAgentClient } = await import("../src/backend/claude-client");
const { runCauseEffect } = await import("../src/backend/effect-boundary");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");

// The stand-in for the Claude CLI. It speaks enough of the stream-json protocol for a turn to end,
// and logs the model and the outcome of each turn.
const STAND_IN_CLAUDE = `#!${process.execPath}
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const args = process.argv.slice(2);
if (args.includes("--version")) {
  process.stdout.write("2.1.302 (Claude Code)\\n");
  process.exit(0);
}
const option = (name) => {
  const index = args.findIndex((arg) => arg === name || arg.startsWith(name + "="));
  if (index < 0) return null;
  return args[index] === name ? (args[index + 1] ?? null) : args[index].slice(name.length + 1);
};
const sessionId = option("--resume") ?? option("--session-id") ?? randomUUID();
let model = option("--model");
const write = (message) => process.stdout.write(JSON.stringify(message) + "\\n");
const result = (fields) =>
  write({ type: "result", subtype: "success", session_id: sessionId, uuid: randomUUID(), duration_ms: 1,
    duration_api_ms: 1, num_turns: 1, total_cost_usd: 0, usage: { input_tokens: 0, output_tokens: 0 },
    permission_denials: [], modelUsage: {}, ...fields });
const assistant = (text) =>
  write({ type: "assistant", message: { id: "msg_" + randomUUID(), type: "message", role: "assistant", model,
    content: [{ type: "text", text }], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } },
    parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
const turn = (message) => {
  const failing = JSON.parse(fs.readFileSync(${JSON.stringify(failingFile)}, "utf8"));
  const fails = failing.includes(model);
  const acts = JSON.stringify(message).includes("act-then-fail");
  fs.appendFileSync(${JSON.stringify(turnLog)}, JSON.stringify({ model, failed: fails }) + "\\n");
  fs.appendFileSync(${JSON.stringify(turnLog)}, JSON.stringify({ model, failed: fails, input, pid: process.pid }) + "\\n");
  // The turn starts a background subagent and ends. When the subagent ends, Claude starts a turn by
  // itself to read its report, and the plan refuses that turn at once (#9493). With "usage-report-read",
  // that turn reads the report and completes, and the plan refuses a later turn that Claude starts.
  // With "usage-subagent", the plan refuses the subagent's request, and Claude's own turn ends with no answer
  // and no refusal of its own (#11141).
  if ((input.includes("usage-background") || input.includes("usage-report-read") || input.includes("usage-subagent")) && model === ${JSON.stringify(PRIMARY)}) {
    const callId = "toolu_" + randomUUID().replaceAll("-", "");
    write({ type: "assistant", message: { id: "msg_" + randomUUID(), type: "message", role: "assistant", model,
      content: [{ type: "tool_use", id: callId, name: "Agent", input: { description: "Background research", prompt: "Research.", run_in_background: true } }],
      stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } }, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
    assistant("A helper works in the background.");
    result({ is_error: false, result: "A helper works in the background." });
    setTimeout(() => {
      const limit = "You've hit your limit. Try again later.";
      if (input.includes("usage-subagent")) {
        process.stdout.write(JSON.stringify({ type: "assistant", error: "rate_limit", message: { id: "msg_" + randomUUID(), type: "message", role: "assistant", model,
          content: [{ type: "text", text: "You've hit your 5-hour limit · resets 7:50pm" }], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } },
          parent_tool_use_id: callId, session_id: sessionId, uuid: randomUUID() }) + "\\n");
        process.stdout.write(JSON.stringify({ type: "system", subtype: "task_notification", task_id: "task-" + callId, tool_use_id: callId,
          status: "failed", summary: "You've hit your 5-hour limit · resets 7:50pm", session_id: sessionId, uuid: randomUUID() }) + "\\n");
        fs.appendFileSync(${JSON.stringify(turnLog)}, JSON.stringify({ model, failed: true, input: "background report", pid: process.pid }) + "\\n");
        assistant("");
        write({ type: "rate_limit_event", rate_limit_info: { status: "rejected", rateLimitType: "five_hour", resetsAt: Math.floor(Date.now() / 1000) + 3600 },
          session_id: sessionId, uuid: randomUUID() });
        result({ is_error: false, result: "" });
        return;
      }
      process.stdout.write(JSON.stringify({ type: "system", subtype: "task_notification", task_id: "task-" + callId, tool_use_id: callId,
        status: "completed", summary: "Found three sources.", session_id: sessionId, uuid: randomUUID() }) + "\\n");
      fs.appendFileSync(${JSON.stringify(turnLog)}, JSON.stringify({ model, failed: true, input: "background report", pid: process.pid }) + "\\n");
      const refuse = () => {
        write({ type: "assistant", error: "rate_limit", message: { id: "msg_" + randomUUID(), type: "message", role: "assistant", model,
          content: [{ type: "text", text: limit }], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } },
          parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
        result({ is_error: true, result: limit });
      };
      if (!input.includes("usage-report-read")) return refuse();
      assistant("Read the report.");
      result({ is_error: false, result: "Read the report." });
      setTimeout(refuse, 200);
    }, 200);
    return;
  }
  if (fails) {
    if (acts) assistant("Partial answer.");
    result({ is_error: true, result: ${JSON.stringify(PROVIDER_ERROR)} });
    return;
  }
  assistant("Done.");
  result({ is_error: false, result: "Done." });
};
// As in Claude Code, a message whose uuid this process already took does not run, and gets no result (#6676).
const taken = new Set();
// Claude Code also skips a uuid that the saved session holds with a reply after it, such as the error
// reply of a refused turn, and only reports it completed (#9270). This stand-in reads each message
// of the saved session as answered. "session-holds" acts as a message that an earlier run of
// OpenBot sent, so the session holds its first uuid. "session-skips" is skipped with each uuid.
const saved = new Set(previous.map((row) => row.uuid));
let heldOnce = false;
const lifecycle = (uuid, state) =>
  process.stdout.write(JSON.stringify({ type: "command_lifecycle", command_uuid: uuid, state, uuid: randomUUID(), session_id: sessionId }) + "\\n");
let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let newline = buffer.indexOf("\\n");
  while (newline >= 0) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    newline = buffer.indexOf("\\n");
    if (!line) continue;
    const message = JSON.parse(line);
    if (message.type === "control_request") {
      if (message.request?.subtype === "set_model") model = message.request.model ?? model;
      write({ type: "control_response", response: { subtype: "success", request_id: message.request_id, response: {} } });
    } else if (message.type === "user" && !taken.has(message.uuid)) {
      taken.add(message.uuid);
      const held = !heldOnce && line.includes("session-holds");
      if (held) heldOnce = true;
      if (held || saved.has(message.uuid) || line.includes("session-skips")) {
        lifecycle(message.uuid, "completed");
        continue;
      }
      lifecycle(message.uuid, "started");
      turn(message);
      lifecycle(message.uuid, "completed");
    }
  }
});
process.stdin.on("end", () => process.exit(0));
`;

// A spent reset credit ends the limit, so later turns run.
let reset = false;
    case "account/rateLimits/read": return reply({ rateLimits: { limitId: "codex", primary: { usedPercent: reset ? 0 : 100, windowDurationMins: 300, resetsAt: Math.floor(Date.now() / 1000) + 3600 }, secondary: null }, rateLimitsByLimitId: null });
    case "account/rateLimitResetCredit/consume": reset = true; return reply({ outcome: "reset" });
      const limited = current.includes("usage-") && !reset;
          const error = current.includes("usage-spent")
            ? { message: "Your credit balance is too low to continue.", codexErrorInfo: "usageLimitExceeded" }
            : { message: "You've hit your usage limit. Try again later.", codexErrorInfo: "usageLimitExceeded" };
          if (caseId !== "no-case") {
            const continued = input.includes("Continue the unfinished task") && input.includes("checkpoint-result=" + caseId);
            fs.appendFileSync(${JSON.stringify(workLog)}, JSON.stringify({ caseId, step: continued ? "final" : "repeated-checkpoint" }) + "\\n");
          }
interface ClientEvents {
  notification: [notification: AppServerNotification];
  request: [request: AppServerRequest];
  exit: [error: Error];
  diagnostic: [message: string, origin?: DiagnosticOrigin];
}

/**
 * The real Claude client. Only the account, usage and model reads are answered here: the real ones
 * run `claude auth status` or a probe query. It also records the provider thread of the last turn, and
 * keeps the answers to the tool calls this check sends as the provider would.
 */
class ClaudeStandIn extends EventEmitter<ClientEvents> implements AgentClient {
  readonly provider = "claude";
  readonly contextCompaction = "native";
  readonly #real: InstanceType<typeof ClaudeAgentClient>;
  readonly readHistory: ReadProviderHistory;
  /** The provider thread of the last turn that started. */
  lastThread: string | null = null;
  readonly toolAnswers = new Map<RequestId, unknown>();
  readonly #started = new Set<string>();

  constructor(cli: ClaudeCliInfo) {
    super();
    this.#real = new ClaudeAgentClient(cli);
    this.readHistory = this.#real.readHistory;
    this.#real.on("notification", (notification) => {
      if (notification.method === "turn/started" && isDynamicRecord(notification.params)) {
        const threadId = notification.params.threadId;
        if (typeof threadId === "string") this.lastThread = threadId;
      }
      this.emit("notification", notification);
    });
    this.#real.on("request", (request) => this.emit("request", request));
    this.#real.on("diagnostic", (message) => this.emit("diagnostic", message));
    this.#real.on("exit", (error) => this.emit("exit", error));
  }

  get running(): boolean {
    return this.#real.running;
  }

  start(): void {
    this.#real.start();
  }

  stop() {
    return this.#real.stop();
  }

  canReleaseProcess = () => this.#real.canReleaseProcess();

  releaseThread(externalThreadId: string) {
    return this.#real.releaseThread(externalThreadId);
  }

  releaseIdleThreads() {
    return this.#real.releaseIdleThreads();
  }

  request<T>(method: string, params: unknown, decoder: ResponseDecoder<T>, timeoutMs?: number) {
    if (!this.#real.running) return this.#real.request(method, params, decoder, timeoutMs);
    switch (method) {
      case "account/read":
        return providerSync(() => decoder({ account: { type: "claude", email: "claude@example.com" } }));
      case "account/rateLimits/read":
        return providerSync(() => decoder({ rateLimits: null, rateLimitsByLimitId: null }));
      case "model/list":
        return providerSync(() =>
          decoder({
            data: [
              { model: PRIMARY, displayName: "Primary" },
              { model: BACKUP, displayName: "Backup" },
            ],
          }),
        );
      case "turn/start": {
        const messageId = isDynamicRecord(params) ? params.clientUserMessageId : undefined;
        const again = typeof messageId === "string" && this.#started.has(messageId);
        if (typeof messageId === "string") this.#started.add(messageId);
        if (!again || !closeBeforeRunAgain) return this.#real.request(method, params, decoder, timeoutMs);
        return this.#real
          .releaseIdleThreads()
          .pipe(Effect.andThen(this.#real.request(method, params, decoder, timeoutMs)));
      }
      default:
        return this.#real.request(method, params, decoder, timeoutMs);
    }
  }

  notify(): void {
    this.#real.notify();
  }

  respond(id: RequestId, result: unknown): void {
    if (typeof id === "string" && id.startsWith("e2e-tool-")) this.toolAnswers.set(id, result);
    else this.#real.respond(id, result);
  }

  respondError(id: RequestId, error: Parameters<AgentClient["respondError"]>[1]): void {
    if (typeof id === "string" && id.startsWith("e2e-tool-")) this.toolAnswers.set(id, { error });
    else this.#real.respondError(id, error);
  }
}

interface Check {
  name: string;
  passed: boolean;
  detail?: unknown;
}

const report: { primary: string; backup: string; checks: Check[]; passed: boolean; error?: string } = {
  primary: PRIMARY,
  backup: BACKUP,
  checks: [],
  passed: false,
};

const unused = () => Effect.die(new Error("Not used by this check."));
const browser: AgentBrowserHost = {
  listTabs: () => [],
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

/** Waits for a state of the service or of its database. */
async function waitFor<T>(label: string, read: () => T | null | undefined | false, timeoutMs = 20_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((done) => setTimeout(done, 25));
  }
}

function turns(): { model: string; failed: boolean; input: string; pid: number }[] {
  try {
    return readFileSync(turnLog, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

const failing = (models: string[]) => writeFileSync(failingFile, JSON.stringify(models));

/** Closes the idle Claude processes before a message runs again, as the 5-minute idle close does (#9270). */
let closeBeforeRunAgain = false;

await writeFile(claudeExecutable, STAND_IN_CLAUDE, { mode: 0o755 });
failing([]);
const database = new OpenBotDatabase(userData);
const clients: ClaudeStandIn[] = [];
const events: AgentEvent[] = [];

function startService() {
  const store = new AgentStore(userData, home, database);
  const mailbox = new MailboxStore(userData, store.sharedRoot, store.database);
  const service = new AgentService({
    store,
    mailbox,
    browser,
    preferredProvider: "claude",
    offProviders: AGENT_PROVIDERS.filter((provider) => provider !== "claude"),
    clientFactory: (_provider, cli) => {
      const client = new ClaudeStandIn(cli);
      clients.push(client);
      return client;
    },
  });
  service.on("event", (event) => events.push(event));
  return { store, mailbox, service };
}

let { store, mailbox, service } = startService();

function agentOf(agentId: string) {
  const agent = store.list().find((candidate) => candidate.id === agentId);
  assert.ok(agent, `Agent ${agentId} exists.`);
  return agent;
}

function errorsFor(agentId: string, since: number) {
  return events.slice(since).filter((event) => event.type === "error" && event.agentId === agentId);
}

/** Sends a message and waits for its delivery to end. */
async function send(agentId: string, text: string) {
  const receipt = await runCauseEffect(service.sendMessage({ agentId, text }));
  const deliveryId = receipt.deliveries[0]?.id;
  assert.ok(deliveryId, "The message has a delivery.");
  const status = await waitFor(`"${text}" to end`, () => {
    const value = mailbox.getDelivery(deliveryId)?.delivery.status;
    return value === "completed" || value === "failed" ? value : null;
  });
  return { status, error: mailbox.getDelivery(deliveryId)?.delivery.error ?? null };
}

/** The name the service lists for a model, which the switch notes show. */
function modelName(model: string): string {
  return service.listModels().find((option) => option.provider === "claude" && option.id === model)?.name ?? model;
}

async function markers(agentId: string, itemType: string) {
  const snapshot = await runCauseEffect(service.readConversation(agentId));
  return snapshot.messages.filter((message) => message.itemType === itemType).map((message) => message.text);
}

/** Calls an OpenBot tool from the thread of the last turn, as its provider would, and returns the answer. */
let toolCalls = 0;
async function callTool(tool: string, args: unknown) {
  const client = clients.at(-1);
  assert.ok(client, "The service made a Claude client.");
  const thread = client.lastThread;
  assert.ok(thread, "A turn ran.");
  const id = `e2e-tool-${++toolCalls}`;
  client.emit("request", {
    id,
    method: "item/tool/call",
    params: { threadId: thread, turnId: "e2e-turn", callId: id, namespace: "openbot", tool, arguments: args },
  });
  const answer = await waitFor(`${tool} to answer`, () => client.toolAnswers.get(id));
  assert.ok(isDynamicRecord(answer) && Array.isArray(answer.contentItems), `${tool} answers with content.`);
  const item = answer.contentItems[0];
  assert.ok(isDynamicRecord(item) && typeof item.text === "string", `${tool} answers with text.`);
  return { success: answer.success === true, text: item.text };
}

async function check(name: string, run: () => Promise<unknown>) {
  const detail = await run();
  report.checks.push({ name, passed: true, detail });
}

  // The boot backfill of the last restart runs in the background and can import the newest turns
  // first. Then this import finds no new turn, so the backfill's complete import also counts.
  assert.ok(
    imported.turns > 0 || database.providerHistoryImport(session.id)?.state === "complete",
    "The provider's saved transcript was read and imported.",
  );
  // Each request to this agent has its own text, so a copy from either import shows here.
  const texts = users().map((message) => message.text);
  assert.equal(new Set(texts).size, texts.length, "History import adds no second copy of a user request.");
try {
  await runCauseEffect(service.initialize());
  const create = (name: string) =>
    runCauseEffect(
      service.createAgent({
        name,
        description: "Checks backup models.",
        avatarSeed: name.toLowerCase(),
        avatarHue: null,
        initialMessage: "Hello.",
        provider: "claude",
        model: PRIMARY,
      }),
    );
  const mover = await create("Mover");
  const stayer = await create("Stayer");
  await waitFor(
    "the first turns to end",
    () =>
      turns().length >= 2 &&
      !service
        .listQueue(mover.id)
        .deliveries.some((delivery) => ["queued", "starting", "running"].includes(delivery.status)) &&
      !service
        .listQueue(stayer.id)
        .deliveries.some((delivery) => ["queued", "starting", "running"].includes(delivery.status)),
  );
  await runCauseEffect(
    service.updateAgent({
      agentId: mover.id,
      backupModels: { automatic: true, order: [{ provider: "claude", model: BACKUP }] },
    }),
  );
  failing([PRIMARY]);

  await check("an agent with no backup models fails as before", async () => {
    const since = events.length;
    const outcome = await send(stayer.id, "work");
    assert.equal(outcome.status, "failed", "The turn fails.");
    assert.equal(agentOf(stayer.id).model, PRIMARY, "The agent stays on its own model.");
    assert.ok(errorsFor(stayer.id, since).length > 0, "The error shows.");
    return outcome;
  });

  await check("a provider error moves the agent to its backup model", async () => {
    const since = events.length;
    const before = turns().length;
    const outcome = await send(mover.id, "work");
    assert.equal(outcome.status, "completed", `The message completes: ${outcome.error}`);
    const ran = turns().slice(before);
    assert.deepEqual(
      ran.map((turn) => turn.model),
      [PRIMARY, BACKUP],
      "The message ran on the own model, then on the backup.",
    );
    const agent = agentOf(mover.id);
    assert.equal(agent.model, BACKUP, "The agent is on the backup model.");
    assert.equal(agent.usageLimitReturn?.model, PRIMARY, "The agent keeps its own model to go back to.");
    assert.equal(agent.usageLimitReturn?.cause, "provider-error", "The return names the provider error.");
    assert.deepEqual(errorsFor(mover.id, since), [], "No error shows for the moved turn.");
    const notes = await markers(mover.id, MODEL_SWITCH_ITEM_TYPES["provider-error"]);
    assert.deepEqual(notes, [sourceText("status.agent.modelSwitchedForError", { model: modelName(BACKUP) })]);
    // The same Claude process took the message, so it ran again with a new uuid (#6676).
    await verifyHistoryKeepsRequests(mover.id);
    return { ran, notes };
  });

  // `agent-profile-accounts-e2e.ts` checks that update_profile sets and clears the order.
  await check("read_agent shows that a provider error moved the agent", async () => {
    const read = await callTool("read_agent", { agentId: mover.id });
    assert.ok(read.success, read.text);
    const setup = JSON.parse(read.text);
    assert.equal(setup.model, BACKUP, "read_agent shows the backup model.");
    assert.equal(setup.usageLimitReturn?.model, PRIMARY, "read_agent names the model to go back to.");
    assert.equal(setup.usageLimitReturn?.cause, "provider-error", "read_agent names the provider error.");
    return { model: setup.model, usageLimitReturn: setup.usageLimitReturn };
  });

  await check("after a restart the agent goes back to its own model", async () => {
    await runCauseEffect(service.stop());
    failing([]);
    ({ store, mailbox, service } = startService());
    await runCauseEffect(service.initialize());
    const before = turns().length;
    const outcome = await send(mover.id, "again");
    assert.equal(outcome.status, "completed", `The message completes: ${outcome.error}`);
    assert.deepEqual(
      turns()
        .slice(before)
        .map((turn) => turn.model),
      [PRIMARY],
      "The message runs on the own model.",
    );
    const agent = agentOf(mover.id);
    assert.equal(agent.model, PRIMARY, "The agent is back on its own model.");
    assert.equal(agent.usageLimitReturn, undefined, "Nothing is left to go back to.");
    const notes = await markers(mover.id, MODEL_SWITCH_ITEM_TYPES["provider-error-ended"]);
    assert.deepEqual(notes, [sourceText("status.agent.modelReturnedAfterError", { model: modelName(PRIMARY) })]);
    return { notes };
  });

  // A new agent for each check, made while no model fails. The restart ends the hold on the own model.
  const withBackup = async (name: string) => {
    const agent = await create(name);
    await waitFor(`the first turn of ${name} to end`, () =>
      service.listQueue(agent.id).deliveries.every((delivery) => delivery.status === "completed"),
    );
    await runCauseEffect(
      service.updateAgent({
        agentId: agent.id,
        backupModels: { automatic: true, order: [{ provider: "claude", model: BACKUP }] },
      }),
    );
    return agent;
  };

  await check("a turn that wrote text continues on the backup model", async () => {
    const continuer = await withBackup("Continuer");
    failing([PRIMARY]);
    const since = events.length;
    const before = turns().length;
    const outcome = await send(continuer.id, "act-then-fail");
    assert.equal(outcome.status, "completed", `The message completes: ${outcome.error}`);
    const ran = turns().slice(before);
    assert.deepEqual(
      ran.map((turn) => turn.model),
      [PRIMARY, BACKUP],
      "The message ran on the own model, then on the backup.",
    );
    assert.ok(ran[1]?.input.includes("Continue the unfinished task"), "The backup continues the work.");
    assert.equal(agentOf(continuer.id).model, BACKUP, "The agent is on the backup model.");
    assert.deepEqual(errorsFor(continuer.id, since), [], "No error shows for the moved turn.");
    const shown = (await runCauseEffect(service.readConversation(continuer.id))).messages
      .filter((message) => message.text.trim())
      .slice(-4)
      .map((message) => message.text);
    assert.deepEqual(
      shown,
      [
        "act-then-fail",
        "Partial answer.",
        sourceText("status.agent.modelSwitchedForError", { model: modelName(BACKUP) }),
        "Done.",
      ],
      "The chat shows the stopped text, the switch and then the backup's answer.",
    );
    failing([]);
    await restart();
    return { ran: ran.map((turn) => turn.model), shown };
  });

  await check("a thread turn moves to the backup model", async () => {
    const threader = await withBackup("Threader");
    failing([PRIMARY]);
    const before = turns().length;
    const task = await runCauseEffect(service.startTask({ agentId: threader.id, text: "work" }));
    await waitFor("the thread to complete on the backup", () =>
      service.readTask(threader.id, task.id).messages.some((message) => message.text === "Done."),
    );
    const ran = turns()
      .slice(before)
      .map((turn) => turn.model);
    assert.deepEqual(ran, [PRIMARY, BACKUP], "The thread ran on the own model, then on the backup.");
    assert.equal(agentOf(threader.id).model, BACKUP, "The agent is on the backup model.");
    failing([]);
    await restart();
    return { taskId: task.id, ran };
  });

  await check("a WhatsApp conversation turn moves to the backup model", async () => {
    const replier = await withBackup("Replier");
    failing([PRIMARY]);
    const since = events.length;
    const before = turns().length;
    const ends: { status: string; answer: string | null }[] = [];
    const stopListening = service.messaging.onActivity((activity) => {
      if (activity.type === "finished" && activity.link.platformChannelId === "failover@g.us")
        ends.push({ status: activity.status, answer: activity.answer });
    });
    try {
      const connection = service.messaging.store.ensureConnection("whatsapp", "48100000000", "Phone");
      service.messaging.store.updateConnection(connection.connectionId, { enabled: true });
      const received = await runCauseEffect(
        service.messaging.receive({
          connectionId: connection.connectionId,
          agentId: replier.id,
          platformChannelId: "failover@g.us",
          threadKey: "failover",
          isDirect: false,
          title: "Group",
          text: "work",
          sourcePaths: [],
          origin: { authorId: "48200000000", authorName: "Client", platformMessageId: "failover-message" },
          idempotencyKey: "whatsapp:failover",
        }),
      );
      assert.equal(received.status, "queued");
      const linkId = received.status === "queued" ? received.link.linkId : "";
      await waitFor("the conversation's request to end", () => ends.length > 0);
      await waitFor(
        "the conversation's requests to settle",
        () => mailbox.unresolvedMessagingDeliveries(linkId).length === 0,
      );
    } finally {
      stopListening();
    }
    const ran = turns()
      .slice(before)
      .map((turn) => turn.model);
    assert.deepEqual(ran, [PRIMARY, BACKUP], "The message ran on the own model, then on the backup.");
    assert.deepEqual(ends, [{ status: "completed", answer: "Done." }], "The conversation gets the backup's answer.");
    assert.equal(agentOf(replier.id).model, BACKUP, "The agent is on the backup model.");
    assert.deepEqual(errorsFor(replier.id, since), [], "No error shows for the moved turn.");
    failing([]);
    await restart();
    return { ran, ends };
  });

  await check("a thread turn that wrote text continues on the backup model", async () => {
    const threader = await withBackup("Weaver");
    failing([PRIMARY]);
    const before = turns().length;
    const task = await runCauseEffect(service.startTask({ agentId: threader.id, text: "act-then-fail" }));
    await waitFor("the thread with work to complete on the backup", () =>
      service.readTask(threader.id, task.id).messages.some((message) => message.text === "Done."),
    );
    const order = () =>
      service
        .readTask(threader.id, task.id)
        .messages.filter((message) => message.author !== "system" && message.text.trim())
        .map((message) => message.text);
    const expected = ["act-then-fail", "Partial answer.", "Done."];
    assert.deepEqual(order(), expected, "The thread shows the stopped text, then the backup's answer.");
    assert.ok(turns().slice(before).at(-1)?.input.includes("Continue the unfinished task"));
    failing([]);
    await restart();
    assert.deepEqual(order(), expected, "The thread keeps the order after a restart.");
    return { taskId: task.id, order: order() };
  });

  await check("a spent balance names the model it left and what to do", async () => {
    await restart();
    const agent = await createCodex("Spent balance", automaticBackups);
    const outcome = await send(agent.id, "usage-spent case:spent");
    assert.equal(outcome.status, "completed", `The task completes on its backup: ${outcome.error}`);
    const moved = agentOf(agent.id);
    assert.equal(moved.provider, "claude", "The agent is on its backup model.");
    assert.equal(moved.usageLimitReturn ?? null, null, "The agent does not go back to a spent balance by itself.");
    const spent =
      service.listModels().find((option) => option.provider === "codex" && option.id === CODEX_MODEL)?.name ??
      CODEX_MODEL;
    const notes = await markers(agent.id, MODEL_SWITCH_ITEM_TYPES["provider-error"]);
    assert.deepEqual(
      notes,
      [sourceText("status.agent.modelSwitchedForSpentBalance", { previous: spent, model: modelName(moved.model) })],
      "The note names the spent model, the backup, and what to do.",
    );
    return { notes };
  });

  await check("without a backup, partial work waits and continues when the limit ends", async () => {
    await restart();
    const agent = await createCodex("No fallback", { automatic: true, order: [] });
    const since = events.length;
    const beforeWork = readLog<{ caseId: string; step: string }>(workLog).length;
    const receipt = await runCauseEffect(
      service.sendMessage({ agentId: agent.id, text: "usage-partial case:stopped" }),
    );
    const deliveryId = receipt.deliveries[0]?.id;
    assert.ok(deliveryId, "The message has a delivery.");
    const continuation = await waitFor(
      "the stopped work to wait in the queue",
      () =>
        mailbox.getDelivery(deliveryId)?.delivery.status === "queued" &&
        mailbox.getDelivery(deliveryId)?.resumeAfterUsageLimit,
    );
    assert.ok(continuation.workSteps.includes("checkpoint-result=stopped"), "The completed action is kept.");
    await waitFor("the limit to hold the agent", () =>
      service.getRuntimeSnapshot().usageLimits?.some((limit) => limit.agentId === agent.id),
    );
    assert.equal(readLog<CodexTurn>(codexLog).length, beforeCodex + 1, "The held work does not run again.");
    // A spent reset credit ends the limit as its reset time does.
    await runCauseEffect(service.resetProviderUsage("codex", DEFAULT_PROVIDER_ACCOUNT_ID));
    const status = await waitFor("the work to continue", () => {
      const value = mailbox.getDelivery(deliveryId)?.delivery.status;
      return value === "completed" || value === "failed" ? value : null;
    });
    assert.equal(status, "completed", `The work completes: ${mailbox.getDelivery(deliveryId)?.delivery.error}`);
    const attempts = readLog<CodexTurn>(codexLog).slice(beforeCodex);
    assert.equal(attempts.length, 2, "The same model continues the work once.");
    assert.ok(attempts[1]?.input.includes("Continue the unfinished task"), "The model gets a continuation request.");
    assert.deepEqual(
      readLog<{ caseId: string; step: string }>(workLog).slice(beforeWork),
      [
        { caseId: "stopped", step: "checkpoint" },
        { caseId: "stopped", step: "final" },
      ],
      "The completed action runs once; the continuation runs only the remaining action.",
    );
    assert.deepEqual(errorsFor(agent.id, since), [], "Work that waited for the limit shows no failure.");
    return { deliveryId, status, models: attempts.map((turn) => turn.model) };
  });

  await check("ask before switching continues partial work on the saved backup", async () => {
    await restart();
    const agent = await createCodex("Ask fallback", { automatic: false, order: automaticBackups.order });
    const since = events.length;
    const beforeClaude = turns().length;
    const beforeCodex = readLog<CodexTurn>(codexLog).length;
    const outcome = await send(agent.id, "usage-partial case:ask");
    assert.equal(outcome.status, "completed", `The work completes on its backup: ${outcome.error}`);
    assert.equal(readLog<CodexTurn>(codexLog).length, beforeCodex + 1, "The spent provider is not run again.");
    const backups = turns().slice(beforeClaude);
    assert.deepEqual(
      backups.map((turn) => turn.model),
      [PRIMARY],
    assert.ok(backups[0]?.input.includes("Continue the unfinished task"), "The backup gets a continuation request.");
    assert.equal(agentOf(agent.id).provider, "claude");
    assert.equal(agentOf(agent.id).usageLimitReturn?.provider, "codex", "The agent goes back at the reset.");
    assert.deepEqual(errorsFor(agent.id, since), []);
    return { outcome, backups: backups.map((turn) => turn.model) };
  });
  await check("an exhausted backup chain waits for a reset without cycling", async () => {
    const receipt = await runCauseEffect(
      service.sendMessage({ agentId: agent.id, text: "usage-exhausted case:exhausted" }),
    );
    const deliveryId = receipt.deliveries[0]?.id;
    assert.ok(deliveryId, "The message has a delivery.");
    await waitFor(
      "the last backup's limit to hold the work",
      () =>
        mailbox.getDelivery(deliveryId)?.delivery.status === "queued" &&
        turns().length - before === 2 &&
        service.getRuntimeSnapshot().usageLimits?.some((limit) => limit.agentId === agent.id),
    );
    assert.ok(mailbox.getDelivery(deliveryId)?.resumeAfterUsageLimit, "The waiting work keeps its continuation.");
    // The user can remove waiting work from the queue. Later checks start with no work held here.
    await runCauseEffect(service.cancelQueuedMessage(agent.id, deliveryId));
    return { deliveryId, status: mailbox.getDelivery(deliveryId)?.delivery.status };
  // In the chain, the first backup's plan refuses the continuation before any work.
  for (const { mode, caseId, models } of [
    { mode: "tool-only", caseId: "channel", models: [PRIMARY] },
    { mode: "chain-empty", caseId: "channel-chain", models: [PRIMARY, BACKUP] },
  ]) {
      mode === "tool-only"
        : "a channel keeps its completed work when a backup refuses before work",
        const agent = await createCodex(`Channel ${mode}`, automaticBackups);
            {
              },
            },
            actor,
          ),
        );
            {
              text: `usage-${mode} case:${caseId}`,
            },
            actor,
          ),
        );
          service.channels.store
            .tasks(channelId)
            .find((task) => ["completed", "failed", "paused"].includes(task.state)),
        );
            task,
          }),
        );
          models,
        );
        return { taskId: task.id, state: task.state };
      },
  await check("a message runs again after its Claude process closed", async () => {
    await restart();
    const agent = await create("Reopened");
    await waitFor("the first turn to end", () =>
      service.listQueue(agent.id).deliveries.every((delivery) => delivery.status === "completed"),
    );
    await runCauseEffect(
      service.updateAgent({
        agentId: agent.id,
        backupModels: { automatic: true, order: [{ provider: "claude", model: BACKUP }] },
      }),
    );
    failing([PRIMARY]);
    closeBeforeRunAgain = true;
    const before = turns().length;
    const outcome = await send(agent.id, "work after close");
    closeBeforeRunAgain = false;
    failing([]);
    assert.equal(outcome.status, "completed", `The message completes: ${outcome.error}`);
    const ran = turns().slice(before);
    assert.deepEqual(
      ran.map((turn) => turn.model),
      [PRIMARY, BACKUP],
    );
    assert.notEqual(ran[0]?.pid, ran[1]?.pid, "The message ran again in a new process that resumed the session.");
    await verifyHistoryKeepsRequests(agent.id);
    return { ran };
  });

  await check("a message whose uuid the saved session holds runs with a new uuid", async () => {
    const agent = await create("Holder");
    await waitFor("the first turn to end", () =>
      service.listQueue(agent.id).deliveries.every((delivery) => delivery.status === "completed"),
    );
    const before = turns().length;
    const outcome = await send(agent.id, "session-holds");
    assert.equal(outcome.status, "completed", `The message completes: ${outcome.error}`);
    assert.equal(turns().length, before + 1, "The message runs once.");
    await verifyHistoryKeepsRequests(agent.id);
    return outcome;
  });

  await check("a message that Claude skips with each uuid fails with a reason", async () => {
    const agent = await create("Skipper");
    await waitFor("the first turn to end", () =>
      service.listQueue(agent.id).deliveries.every((delivery) => delivery.status === "completed"),
    );
    const before = turns().length;
    const outcome = await send(agent.id, "session-skips");
    assert.equal(outcome.status, "failed", "The turn ends.");
    assert.equal(outcome.error, sourceText("error.provider.acpNoAnswer", { provider: "Claude" }));
    assert.equal(turns().length, before, "The message did not run.");
    return outcome;
  });

  await check("a usage limit after Claude read a subagent report runs nothing again", async () => {
    await restart();
    const agent = await create("Reader");
    await waitFor("the first turn to end", () =>
      service.listQueue(agent.id).deliveries.every((delivery) => delivery.status === "completed"),
    );
    await runCauseEffect(
      service.updateAgent({
        agentId: agent.id,
        backupModels: { automatic: true, order: [{ provider: "claude", model: BACKUP }] },
      }),
    );
    const since = events.length;
    const before = turns().length;
    const outcome = await send(agent.id, "usage-report-read: research in the background, then report.");
    assert.equal(outcome.status, "completed", "The request that starts the subagent completes.");
    await waitFor("the limit to hold the agent", () =>
      events.slice(since).some((event) => event.type === "usage-limit-reached"),
    );
    assert.equal(
      mailbox.getDelivery(outcome.deliveryId)?.delivery.status,
      "completed",
      "The request whose report a turn read does not go back to the queue.",
    );
    assert.ok(
      turns()
        .slice(before)
        .every((turn) => turn.model === PRIMARY),
      "Nothing runs on the backup.",
    );
    return {
      models: turns()
        .slice(before)
        .map((turn) => turn.model),
    };
  });

  await check("a usage limit on Claude's own turn for a subagent report continues on the backup", async () => {
    await restart();
    const agent = await create("Lead");
    await waitFor("the first turn to end", () =>
      service.listQueue(agent.id).deliveries.every((delivery) => delivery.status === "completed"),
    );
    await runCauseEffect(
      service.updateAgent({
        agentId: agent.id,
        backupModels: { automatic: true, order: [{ provider: "claude", model: BACKUP }] },
      }),
    );
    const since = events.length;
    const before = turns().length;
    const outcome = await send(agent.id, "usage-background: research in the background, then report.");
    assert.equal(outcome.status, "completed", "The request that starts the subagent completes.");
    const continued = await waitFor("the request to continue on the backup", () =>
      turns()
        .slice(before)
        .find((turn) => turn.model === BACKUP),
    );
    assert.ok(continued.input.includes("Continue the unfinished task"), "The backup gets a continuation request.");
    assert.ok(
      continued.input.includes('Background subagent \\"Background research\\" completed: Found three sources.'),
      "The backup gets the subagent's report.",
    );
    assert.ok(continued.input.includes("usage-background"), "The backup gets the original request.");
    await waitFor(
      "the continuation to end",
      () => mailbox.getDelivery(outcome.deliveryId)?.delivery.status === "completed",
    );
    assert.deepEqual(
      turns()
        .slice(before)
        .map((turn) => turn.model),
      [PRIMARY, PRIMARY, BACKUP],
      "The request ran, Claude's own turn was refused, and the backup continued.",
    );
    assert.equal(agentOf(agent.id).model, BACKUP, "The agent is on its backup model.");
    const notes = await markers(agent.id, MODEL_SWITCH_ITEM_TYPES["usage-limit"]);
    assert.equal(notes.length, 1, "The chat says that the agent switched.");
    assert.deepEqual(errorsFor(agent.id, since), [], "No error shows.");
    return {
      models: turns()
        .slice(before)
        .map((turn) => turn.model),
      notes,
    };
  });

  await check("a usage limit that refuses only a background subagent continues on the backup", async () => {
    await restart();
    const agent = await create("Lead");
    await waitFor("the first turn to end", () =>
      service.listQueue(agent.id).deliveries.every((delivery) => delivery.status === "completed"),
    );
    await runCauseEffect(
      service.updateAgent({
        agentId: agent.id,
        backupModels: { automatic: true, order: [{ provider: "claude", model: BACKUP }] },
      }),
    );
    const since = events.length;
    const before = turns().length;
    const outcome = await send(agent.id, "usage-subagent: research in the background, then report.");
    assert.equal(outcome.status, "completed", "The request that starts the subagent completes.");
    const continued = await waitFor("the request to continue on the backup", () =>
      turns()
        .slice(before)
        .find((turn) => turn.model === BACKUP),
    );
    assert.ok(continued.input.includes("Continue the unfinished task"), "The backup gets a continuation request.");
    assert.ok(
      continued.input.includes('Background subagent \\"Background research\\" failed'),
      "The backup gets the subagent's failure.",
    );
    assert.ok(continued.input.includes("usage-subagent"), "The backup gets the original request.");
    await waitFor(
      "the continuation to end",
      () => mailbox.getDelivery(outcome.deliveryId)?.delivery.status === "completed",
    );
    assert.equal(agentOf(agent.id).model, BACKUP, "The agent is on its backup model.");
    const notes = await markers(agent.id, MODEL_SWITCH_ITEM_TYPES["usage-limit"]);
    assert.equal(notes.length, 1, "The chat says that the agent switched.");
    assert.deepEqual(errorsFor(agent.id, since), [], "No error shows.");
    return {
      models: turns()
        .slice(before)
        .map((turn) => turn.model),
      notes,
    };
  });

  await check("a model chosen again during a provider error hold gets one try", async () => {
    await restart();
    const chooser = await withBackup("Chooser");
    failing([PRIMARY]);
    const moved = await send(chooser.id, "work");
    assert.equal(moved.status, "completed", `The message completes: ${moved.error}`);
    assert.equal(agentOf(chooser.id).model, BACKUP, "The provider error moved the agent to its backup.");
    const choose = () =>
      runCauseEffect(service.updateAgent({ agentId: chooser.id, provider: "claude", model: PRIMARY }));

    // The chosen model still fails: it gets one turn, and the agent moves to the backup again.
    await choose();
    let before = turns().length;
    const failedTry = await send(chooser.id, "try the chosen model");
    assert.equal(failedTry.status, "completed", `The message completes: ${failedTry.error}`);
    const failedModels = turns()
      .slice(before)
      .map((turn) => turn.model);
    assert.deepEqual(failedModels, [PRIMARY, BACKUP], "The chosen model gets one try, then the backup answers.");
    assert.equal(agentOf(chooser.id).model, BACKUP, "The agent is on its backup again.");
    assert.equal(agentOf(chooser.id).usageLimitReturn?.model, PRIMARY, "The agent keeps its own model to go back to.");

    // The chosen model works again before the hold ends: the message runs on it and the agent stays (#11992).
    failing([]);
    await choose();
    before = turns().length;
    const worked = await send(chooser.id, "use the chosen model");
    assert.equal(worked.status, "completed", `The message completes: ${worked.error}`);
    const workedModels = turns()
      .slice(before)
      .map((turn) => turn.model);
    assert.deepEqual(workedModels, [PRIMARY], "The message runs on the chosen model.");
    const agent = agentOf(chooser.id);
    assert.equal(agent.model, PRIMARY, "The agent stays on the chosen model.");
    assert.equal(agent.usageLimitReturn, undefined, "Nothing is left to go back to.");
    return { failedModels, workedModels };
  });

} catch (error) {
  report.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.exitCode = 1;
} finally {
  await runCauseEffect(service.stop()).catch(() => {});
  database.close();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
  for (const entry of report.checks) process.stdout.write(`PASS ${entry.name}\n`);
  process.stdout.write(`${report.passed ? "PASS" : "FAIL"} ${join(OUT, "report.json")}\n`);
  if (report.error) process.stdout.write(`${report.error}\n`);
}

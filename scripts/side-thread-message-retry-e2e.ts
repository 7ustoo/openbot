import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type ConversationMessage } from "@openbot/contracts/ipc";
import { isDynamicRecord } from "@openbot/contracts/runtime-values";
import { TEAM_API_ROUTES } from "@openbot/contracts/team-api-routes";
import { TEAM_APP_VERSION_HEADER, TEAM_PROTOCOL_VERSION_HEADER } from "@openbot/contracts/team-protocol";
import { AGENT_TASKS_ROUTES } from "@openbot/contracts/team-protocol/agent-tasks-v1";
import { AGENT_THREAD_MESSAGE_RETRY_ROUTE } from "@openbot/contracts/team-protocol/agent-thread-message-retry-v1";
import { teamCapabilitiesForProtocol, teamCapabilityHeaders } from "@openbot/contracts/team-protocol/current";
import { TEAM_PROTOCOL_V9 } from "@openbot/contracts/team-protocol/v9";
import { TEAM_PROTOCOL_V10 } from "@openbot/contracts/team-protocol/v10";
import { plugin } from "bun";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import type { TeamApiBrowser } from "../src/main/team-api/dependencies";

const OUT = resolve(import.meta.dirname, "../.openbot-build/side-thread-message-retry-e2e");
const HOST_VERSION = "0.0.0-e2e";
const OWNER = { username: "owner-user", password: "owner-password-123" };
const ROOT_VARIABLE = "OPENBOT_SIDE_THREAD_RETRY_E2E_ROOT";

async function runWithOwnHome(): Promise<never> {
  const created = await mkdtemp(join(tmpdir(), "openbot-side-thread-message-retry-"));
  const child = Bun.spawn([process.execPath, import.meta.path], {
    env: { ...process.env, [ROOT_VARIABLE]: created, HOME: join(created, "home") },
    stdout: "inherit",
    stderr: "inherit",
  });
  const code = await child.exited;
  await rm(created, { recursive: true, force: true });
  process.exit(code);
}

const root = process.env[ROOT_VARIABLE] ?? (await runWithOwnHome());
const userData = join(root, "user-data");
const home = join(root, "home");
const install = join(root, "antigravity");
const fakeAgy = join(install, "1.5.4", "bin", "antigravity");
const sessionFailFlag = join(root, "session-fail");

process.env.HOME = home;
process.env.GEMINI_HOME = join(home, ".gemini");
process.env.OPENBOT_ANTIGRAVITY_PATH = fakeAgy;
process.env.FAKE_AGY_SESSION_FAIL = sessionFailFlag;
mkdirSync(home, { recursive: true });

plugin({
  name: "side-thread-message-retry-electron-boundary",
  setup(build) {
    class Inert {}
    build.module("electron", () => ({
      loader: "object",
      exports: {
        app: { getPath: () => tmpdir(), getVersion: () => HOST_VERSION, isPackaged: false, on: () => undefined },
        BrowserWindow: Object.assign(class extends Inert {}, { getAllWindows: () => [] }),
        MessageChannelMain: class extends Inert {},
        Notification: Object.assign(class extends Inert {}, { isSupported: () => false }),
        clipboard: {},
        dialog: {},
        ipcMain: { handle: () => undefined, removeHandler: () => undefined, on: () => undefined },
        nativeImage: {},
        net: {},
        powerMonitor: { on: () => undefined },
        safeStorage: { isEncryptionAvailable: () => false },
        screen: {},
        session: {},
        shell: { openExternal: async () => undefined },
        systemPreferences: {},
        webContents: { getAllWebContents: () => [] },
      },
    }));
  },
});

const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { runCauseEffect } = await import("../src/backend/effect-boundary");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");
const { TeamApiServer } = await import("../src/main/team-api-server");
const { TeamStore } = await import("../src/main/team-store");

const FAKE_AGY = `#!/usr/bin/env node
const fs = require("node:fs");
const NL = String.fromCharCode(10);
if (process.argv[2] === "--version") {
  process.stdout.write("1.5.4" + NL);
  process.exit(0);
}
const write = (message) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + NL);
const models = { availableModels: [{ modelId: "gemini-flash", name: "gemini-flash" }], currentModelId: "gemini-flash" };
const sessionFails = () => fs.existsSync(process.env.FAKE_AGY_SESSION_FAIL);
let sessions = 0;
function handle(message) {
  const params = message.params ?? {};
  if (message.id === undefined) return;
  if (message.method === "initialize")
    return write({ id: message.id, result: { protocolVersion: 1, authMethods: [], agentCapabilities: { loadSession: true, promptCapabilities: { image: true }, sessionCapabilities: { resume: {} } } } });
  if (["session/new", "session/resume", "session/load"].includes(message.method) && sessionFails())
    return write({ id: message.id, error: { code: -32603, message: "The session could not open." } });
  if (message.method === "session/new") return write({ id: message.id, result: { sessionId: "agy-" + process.pid + "-" + ++sessions, models } });
  if (message.method === "session/resume" || message.method === "session/load") return write({ id: message.id, result: { sessionId: params.sessionId, models } });
  if (message.method === "session/prompt") {
    write({ method: "session/update", params: { sessionId: params.sessionId, update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Done." } } } });
    return write({ id: message.id, result: { stopReason: "end_turn" } });
  }
  write({ id: message.id, result: {} });
}
let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let index;
  while ((index = buffer.indexOf(NL)) >= 0) {
    const line = buffer.slice(0, index);
    buffer = buffer.slice(index + 1);
    if (line.trim()) handle(JSON.parse(line));
  }
});
setInterval(() => {}, 1000);
`;

const unused = () => Effect.die(new Error("Not used by this check."));
const agentBrowser: AgentBrowserHost = {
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
const teamBrowser: TeamApiBrowser = {
  listTabs: () => [],
  getControlState: () => ({ sessions: [] }),
  open: unused,
  activate: unused,
  navigate: unused,
  reload: unused,
  stop: unused,
  answerPermission: unused,
  takeUserControl: unused,
  startTeach: unused,
  stopTeach: () => [],
  releaseUserControl: () => {},
  releaseUserControlHeldBy: () => {},
  releaseUserControlRefused: () => {},
  close: unused,
  capturePreview: unused,
  setVisible: unused,
  getDisplayState: () => ({ tabs: [], activeTabId: null }),
  loadUrl: unused,
  isPrivate: () => false,
  startView: unused,
  dispatchViewInput: unused,
  copyViewSelection: unused,
  answerViewDialog: unused,
  importSignIn: unused,
  answerHttpSignIn: unused,
  changeElementNotes: unused,
  takeElementNotes: unused,
};

interface Host {
  database: InstanceType<typeof OpenBotDatabase>;
  agents: InstanceType<typeof AgentService>;
  mailbox: InstanceType<typeof MailboxStore>;
  server: InstanceType<typeof TeamApiServer>;
  port: number;
}

interface Check {
  name: string;
  passed: boolean;
  detail: unknown;
}

const report: { checks: Check[]; passed: boolean; error?: string } = { checks: [], passed: false };
let host: Host | null = null;
const startErrors: string[] = [];

async function startHost(): Promise<Host> {
  const database = new OpenBotDatabase(userData);
  const store = new AgentStore(userData, home, database);
  const mailbox = new MailboxStore(userData, store.sharedRoot, store.database);
  const team = new TeamStore(join(userData, "openbot-team-server-v2.json"));
  const agents = new AgentService({
    store,
    mailbox,
    browser: agentBrowser,
    preferredProvider: "antigravity",
    offProviders: AGENT_PROVIDERS.filter((provider) => provider !== "antigravity"),
  });
  agents.on("event", (event) => {
    if (event.type === "error" && event.code === "delivery_start_failed") startErrors.push(event.message);
  });
  await runCauseEffect(agents.initialize());
  await runCauseEffect(team.initialize());
  if (!team.getIdentity()) await runCauseEffect(team.configure("E2E Host", OWNER.username, OWNER.password));
  const server = new TeamApiServer({
    store: team,
    agents,
    agentTasks: agents,
    mailbox,
    browser: teamBrowser,
    appVersion: HOST_VERSION,
  });
  const port = await Effect.runPromise(server.start());
  return { database, agents, mailbox, server, port };
}

async function stopHost(): Promise<void> {
  if (!host) return;
  const stopping = host;
  host = null;
  await Effect.runPromise(stopping.server.stop()).catch(() => undefined);
  await runCauseEffect(stopping.agents.stop()).catch(() => undefined);
  stopping.database.close();
}

function current(): Host {
  assert.ok(host, "The host is not running.");
  return host;
}

async function call(
  path: string,
  token: string | null,
  body: unknown,
  protocol: number = TEAM_PROTOCOL_V9,
): Promise<{ status: number; body: unknown }> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    [TEAM_PROTOCOL_VERSION_HEADER]: String(protocol),
    [TEAM_APP_VERSION_HEADER]: HOST_VERSION,
    ...teamCapabilityHeaders(protocol, teamCapabilitiesForProtocol(protocol)),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`http://127.0.0.1:${current().port}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

async function login(): Promise<string> {
  const response = await call(TEAM_API_ROUTES.auth.login, null, OWNER);
  assert.equal(response.status, 200, `The owner could not sign in: ${JSON.stringify(response.body)}`);
  assert.ok(isDynamicRecord(response.body) && typeof response.body.sessionToken === "string", "No session token.");
  return response.body.sessionToken;
}

async function remoteThreadMessages(token: string, agentId: string, taskId: string): Promise<unknown[]> {
  const response = await call(AGENT_TASKS_ROUTES.read, token, { agentId, taskId });
  assert.equal(response.status, 200, `The Team API thread read failed: ${JSON.stringify(response.body)}`);
  assert.ok(
    isDynamicRecord(response.body) && Array.isArray(response.body.messages),
    "The thread read has no messages.",
  );
  return response.body.messages;
}

async function waitFor<T>(
  label: string,
  read: () => T | null | undefined | false | Promise<T | null | undefined | false>,
  timeoutMs = 30_000,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await read();
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((done) => setTimeout(done, 25));
  }
}

function rowsWith(messages: readonly unknown[], mark: string): ConversationMessage[] {
  return messages.filter(
    (message): message is ConversationMessage =>
      isDynamicRecord(message) && typeof message.text === "string" && message.text.includes(mark),
  );
}

function failedRow(messages: readonly unknown[], mark: string) {
  return rowsWith(messages, mark).find((message) => message.delivery?.status === "failed");
}

function check(name: string, passed: boolean, detail: unknown): void {
  report.checks.push({ name, passed, detail });
  assert.ok(passed, `${name}: ${JSON.stringify(detail)}`);
}

function threadOf(agentId: string, taskId: string) {
  return current()
    .agents.listTasks(agentId)
    .tasks.find((task) => task.id === taskId);
}

async function mainChatMessages(agentId: string): Promise<ConversationMessage[]> {
  const page = await runCauseEffect(
    current().agents.readConversationPageFor(agentId, "local", { type: "latest" }, 50, undefined, "chat"),
  );
  return page.messages;
}

const MARK = "RETRYTHREADMARK";
const TEXT = `${MARK} Please write the next steps of the plan.`;

try {
  await mkdir(join(install, "1.5.4", "bin"), { recursive: true });
  await writeFile(fakeAgy, FAKE_AGY, { mode: 0o755 });
  host = await startHost();
  const agent = await runCauseEffect(
    current().agents.createAgent({
      name: "Side thread retry",
      description: "Checks the retry of a side thread message that could not start.",
      avatarSeed: "side-thread-message-retry",
      avatarHue: null,
      provider: "antigravity",
      model: "gemini-flash",
      initialMessage: "Hello.",
    }),
  );
  await waitFor("the first reply", async () =>
    (await mainChatMessages(agent.id)).some(
      (message) => message.author === "assistant" && message.status === "completed",
    ),
  );

  await writeFile(sessionFailFlag, "");
  const errorsBefore = startErrors.length;
  const thread = await runCauseEffect(current().agents.startTask({ agentId: agent.id, text: TEXT }));
  const failed = await waitFor("the failed message in the thread", () =>
    failedRow(current().agents.readTask(agent.id, thread.id, "chat").messages, MARK),
  );
  check("The thread keeps its message that could not start, with its whole text", failed.text === TEXT, {
    id: failed.id,
    delivery: failed.delivery,
    status: failed.status,
  });
  const failedThread = await waitFor("the thread error", () => {
    const task = threadOf(agent.id, thread.id);
    return task?.outcome === "failed" && task.error ? task : null;
  });
  check(
    "The thread shows why the message did not start, and the main chat gets no error for it",
    !!failedThread.error?.includes("The session could not open.") && startErrors.length === errorsBefore,
    { error: failedThread.error, mainChatErrors: startErrors.slice(errorsBefore) },
  );
  const mainTexts = (await mainChatMessages(agent.id)).map((message) => message.text);
  check(
    "The main chat does not show the thread message",
    !mainTexts.some((text) => text.includes(MARK)),
    mainTexts.map((text) => text.slice(0, 20)),
  );

  await stopHost();
  host = await startHost();
  const token = await login();
  const afterRestart = failedRow(await remoteThreadMessages(token, agent.id, thread.id), MARK);
  check("After a restart, the Team API thread read still shows the failed message", afterRestart?.id === failed.id, {
    delivery: afterRestart?.delivery,
  });

  const retry = { agentId: agent.id, taskId: thread.id, messageId: failed.id };
  const olderPeer = await call(AGENT_THREAD_MESSAGE_RETRY_ROUTE, token, retry, TEAM_PROTOCOL_V9);
  check(
    "A peer without agent-thread-message-retry-v1 cannot retry, and the message stays failed",
    olderPeer.status === 400 && current().mailbox.getDelivery(failed.id)?.delivery.status === "failed",
    olderPeer,
  );

  await rm(sessionFailFlag, { force: true });
  const retried = await call(AGENT_THREAD_MESSAGE_RETRY_ROUTE, token, retry, TEAM_PROTOCOL_V10);
  check("A peer with agent-thread-message-retry-v1 retries the message", retried.status === 200, retried);
  const task = await waitFor("the end of the retried turn", () => {
    const settled = threadOf(agent.id, thread.id);
    return settled?.state === "idle" && settled.outcome === "completed" ? settled : null;
  });
  const answered = current().agents.readTask(agent.id, thread.id, "chat").messages;
  const retriedIndex = answered.findIndex((message) => message.id === failed.id);
  const copies = rowsWith(answered, MARK);
  check(
    "The retried message runs once, in the same row, gets a reply, and the thread error is gone",
    copies.length === 1 &&
      answered
        .slice(retriedIndex + 1)
        .some((message) => message.author === "assistant" && message.status === "completed") &&
      copies[0]?.id === failed.id &&
      copies[0]?.delivery?.status !== "failed" &&
      copies[0]?.status !== "failed" &&
      !!copies[0]?.turnId &&
      task?.error === null &&
      task?.outcome === "completed",
    { copies: copies.map((copy) => ({ id: copy.id, delivery: copy.delivery, status: copy.status })), task },
  );
  const again = await call(AGENT_THREAD_MESSAGE_RETRY_ROUTE, token, retry, TEAM_PROTOCOL_V10);
  check("A message that already ran cannot be retried again", again.status === 409, again);

  await stopHost();
  host = await startHost();
  const restartedToken = await login();
  const remoteCopies = rowsWith(await remoteThreadMessages(restartedToken, agent.id, thread.id), MARK);
  check(
    "After a restart, the thread has the message once, not failed",
    remoteCopies.length === 1 && remoteCopies[0]?.delivery?.status !== "failed",
    remoteCopies.map((copy) => ({ id: copy.id, delivery: copy.delivery })),
  );
  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.exitCode = 1;
} finally {
  await stopHost();
  if (existsSync(sessionFailFlag)) await rm(sessionFailFlag, { force: true });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
  process.stdout.write(`${report.passed ? "PASS" : "FAIL"} ${join(OUT, "report.json")}\n`);
  if (report.error) process.stdout.write(`${report.error}\n`);
  setTimeout(() => process.exit(process.exitCode ?? 0), 2_000).unref();
}

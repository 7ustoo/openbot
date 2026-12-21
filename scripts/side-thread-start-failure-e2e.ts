import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type ConversationMessage } from "@openbot/contracts/ipc";
import { isDynamicRecord } from "@openbot/contracts/runtime-values";
import { TEAM_API_ROUTES } from "@openbot/contracts/team-api-routes";
import {
  TEAM_APP_VERSION_HEADER,
  TEAM_CAPABILITIES_HEADER,
  TEAM_PROTOCOL_VERSION_HEADER,
} from "@openbot/contracts/team-protocol";
import { AGENT_TASKS_ROUTES } from "@openbot/contracts/team-protocol/agent-tasks-v1";
import { teamCapabilitiesForProtocol } from "@openbot/contracts/team-protocol/current";
import { TEAM_PROTOCOL_V9 } from "@openbot/contracts/team-protocol/v9";
import { plugin } from "bun";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import type { TeamApiBrowser } from "../src/main/team-api/dependencies";

const OUT = resolve(import.meta.dirname, "../.openbot-build/side-thread-start-failure-e2e");
const HOST_VERSION = "0.0.0-e2e";
const OWNER = { username: "owner-user", password: "owner-password-123" };
const root = await mkdtemp(join(tmpdir(), "openbot-side-thread-start-failure-"));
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
  name: "side-thread-start-failure-electron-boundary",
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

async function call(path: string, token: string | null, body: unknown): Promise<{ status: number; body: unknown }> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    [TEAM_PROTOCOL_VERSION_HEADER]: String(TEAM_PROTOCOL_V9),
    [TEAM_APP_VERSION_HEADER]: HOST_VERSION,
    [TEAM_CAPABILITIES_HEADER]: teamCapabilitiesForProtocol(TEAM_PROTOCOL_V9).join(","),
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

function failedRow(messages: readonly unknown[], mark: string) {
  return messages.find(
    (message): message is ConversationMessage =>
      isDynamicRecord(message) &&
      typeof message.text === "string" &&
      message.text.includes(mark) &&
      isDynamicRecord(message.delivery) &&
      message.delivery.status === "failed",
  );
}

function check(name: string, passed: boolean, detail: unknown): void {
  report.checks.push({ name, passed, detail });
  assert.ok(passed, `${name}: ${JSON.stringify(detail)}`);
}

async function mainChatMessages(agentId: string): Promise<ConversationMessage[]> {
  const page = await runCauseEffect(
    current().agents.readConversationPageFor(agentId, "local", { type: "latest" }, 50, undefined, "chat"),
  );
  return page.messages;
}

async function mainChatTexts(agentId: string): Promise<string[]> {
  return (await mainChatMessages(agentId)).map((message) => message.text);
}

const NEW_THREAD_MARK = "NEWTHREADMARK";
const EXISTING_THREAD_MARK = "EXISTINGTHREADMARK";
const LONG = " Please review the whole plan and write the next steps.".repeat(60);

try {
  await mkdir(join(install, "1.5.4", "bin"), { recursive: true });
  await writeFile(fakeAgy, FAKE_AGY, { mode: 0o755 });
  host = await startHost();
  const agent = await runCauseEffect(
    current().agents.createAgent({
      name: "Side thread failure",
      description: "Checks a side thread message that cannot start.",
      avatarSeed: "side-thread-start-failure",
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
  const newThread = await runCauseEffect(
    current().agents.startTask({ agentId: agent.id, text: `${NEW_THREAD_MARK}${LONG}` }),
  );
  const newThreadRow = await waitFor("the failed message in the new thread", () =>
    failedRow(current().agents.readTask(agent.id, newThread.id, "chat").messages, NEW_THREAD_MARK),
  );
  check("A new thread shows its message that could not start", newThreadRow.author === "user", {
    status: newThreadRow.status,
    delivery: newThreadRow.delivery,
    textLength: newThreadRow.text.length,
  });
  check(
    "The new thread keeps the whole text",
    newThreadRow.text === `${NEW_THREAD_MARK}${LONG}`,
    newThreadRow.text.length,
  );
  await rm(sessionFailFlag, { force: true });

  const existing = await runCauseEffect(current().agents.startTask({ agentId: agent.id, text: "Say hello." }));
  await waitFor("the first reply in the existing thread", () =>
    current()
      .agents.readTask(agent.id, existing.id, "chat")
      .messages.some((message) => message.author === "assistant" && message.status === "completed"),
  );
  await stopHost();
  host = await startHost();
  const senderToken = await login();
  await writeFile(sessionFailFlag, "");
  const sent = await call(AGENT_TASKS_ROUTES.send, senderToken, {
    agentId: agent.id,
    taskId: existing.id,
    text: `${EXISTING_THREAD_MARK}${LONG}`,
  });
  assert.equal(sent.status, 202, `The Team API thread send failed: ${JSON.stringify(sent.body)}`);
  const existingRow = await waitFor("the failed message in the existing thread", () =>
    failedRow(current().agents.readTask(agent.id, existing.id, "chat").messages, EXISTING_THREAD_MARK),
  );
  const existingRows = current().agents.readTask(agent.id, existing.id, "chat").messages;
  const failedIndex = existingRows.findIndex((message) => message.id === existingRow.id);
  const earlierIndexes = ["user", "assistant"].map((author) =>
    existingRows.findIndex((message) => message.author === author && message.status === "completed"),
  );
  check(
    "An existing thread shows its message that could not start, after its earlier messages",
    earlierIndexes.every((index) => index >= 0 && index < failedIndex),
    { failedIndex, earlierIndexes, rows: existingRows.map((message) => message.text.slice(0, 20)) },
  );
  const storedSender = current().mailbox.senderMember(
    current().mailbox.getDelivery(existingRow.id)?.delivery.messageId ?? "",
  );
  check(
    "The failed message keeps the member who sent it, so that member can delete it",
    !!storedSender && existingRow.senderMember?.id === storedSender.id,
    { stored: storedSender?.id ?? null, row: existingRow.senderMember?.id ?? null },
  );
  const mainTexts = await mainChatTexts(agent.id);
  check(
    "The main chat does not show the thread messages",
    !mainTexts.some((text) => text.includes(NEW_THREAD_MARK) || text.includes(EXISTING_THREAD_MARK)),
    mainTexts.map((text) => text.slice(0, 20)),
  );
  await rm(sessionFailFlag, { force: true });

  await stopHost();
  host = await startHost();
  const token = await login();
  const remoteNew = failedRow(await remoteThreadMessages(token, agent.id, newThread.id), NEW_THREAD_MARK);
  const remoteExisting = failedRow(await remoteThreadMessages(token, agent.id, existing.id), EXISTING_THREAD_MARK);
  check("After a restart, the Team API thread read shows both failed messages", !!remoteNew && !!remoteExisting, {
    newThread: remoteNew?.delivery,
    existingThread: remoteExisting?.delivery,
  });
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

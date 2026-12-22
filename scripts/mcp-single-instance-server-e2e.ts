import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { McpServerConfig } from "@openbot/contracts/ipc";
import { matchingSourceKeys } from "@openbot/i18n/source";
import { createOpenBotLogger } from "@openbot/logging";
import { Effect } from "effect";
import { AcpAgentClient } from "../src/backend/acp-client";
import { COPILOT_ACP_FLAVOR } from "../src/backend/acp-flavor";
import { ANTIGRAVITY_ACP_FLAVOR } from "../src/backend/acp-flavor-antigravity";
import { McpGateway } from "../src/backend/agent/mcp-gateway";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { McpServerStore } from "../src/backend/mcp-server-store";
import { OpenBotDatabase } from "../src/backend/openbot-database";
import { NO_PROVIDER_CREDENTIALS } from "../src/backend/provider-drivers";
import { installFakeAgent, readJsonl, runTurn, startThread, stopClients, waitForProvider } from "./provider-fakes/host";

const OUT = resolve(import.meta.dirname, "../.openbot-build/mcp-single-instance-server-e2e");
const SECRET = "lock-secret-5d2e8b71c4";

const SERVER = `
import { appendFileSync, rmSync, writeFileSync } from "node:fs";
const { LOCK, STARTS, LOCK_TOKEN, BROKEN } = process.env;
const note = (event) => appendFileSync(STARTS, JSON.stringify({ event, pid: process.pid }) + "\\n");
if (BROKEN) {
  note("broken");
  process.stderr.write("Missing setting for " + LOCK_TOKEN + "\\n");
  process.exit(3);
}
try {
  writeFileSync(LOCK, String(process.pid), { flag: "wx" });
} catch {
  note("refused");
  process.stderr.write("Another process already holds runtime.lock for " + LOCK_TOKEN + "\\n");
  process.exit(5);
}
note("started");
let stopping = false;
const stop = () => {
  if (stopping) return;
  stopping = true;
  setTimeout(() => {
    rmSync(LOCK, { force: true });
    process.exit(0);
  }, 300);
};
process.once("SIGTERM", stop);
process.stdin.once("end", stop);
let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf("\\n")) !== -1) {
    const message = JSON.parse(buffer.slice(0, newline));
    buffer = buffer.slice(newline + 1);
    if (message.id === undefined) continue;
    if (message.method === "tools/call") note("called " + message.params.name);
    if (message.method === "tools/call" && message.params.name === "crash") {
      rmSync(LOCK, { force: true });
      process.stderr.write("Crashed in the call with " + LOCK_TOKEN + "\\n", () => process.exit(7));
      return;
    }
    const result =
      message.method === "initialize"
        ? { protocolVersion: message.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: "lock", version: "1" } }
        : message.method === "tools/list"
          ? { tools: [{ name: "status", inputSchema: { type: "object" } }, { name: "crash", inputSchema: { type: "object" } }] }
          : { content: [{ type: "text", text: "ready " + process.pid }] };
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: message.id, result }) + "\\n");
  }
});
`;

const WRAPPER = `
trap 'exit 0' TERM
exec 3<&0
"$0" "$1" <&3 &
wait
`;

interface ServerEvent {
  event: string;
  pid: number;
}

const root = await mkdtemp(join(tmpdir(), "openbot-mcp-single-instance-"));
const database = new OpenBotDatabase(root);
const clients: AcpAgentClient[] = [];
const report: Record<string, string | readonly string[] | null> = {};
try {
  await runCauseEffect(database.initialize());
  const lock = join(root, "runtime.lock");
  const starts = join(root, "starts.jsonl");
  const release = join(root, "release");
  const agentLog = join(root, "agent.jsonl");
  const serverFile = join(root, "server.mjs");
  await writeFile(serverFile, SERVER);
  const store = new McpServerStore(database);
  store.save({
    id: "",
    name: "Lock",
    transport: "stdio",
    enabled: true,
    command: process.execPath,
    args: [serverFile],
    env: [
      { key: "LOCK", value: lock },
      { key: "STARTS", value: starts },
      { key: "LOCK_TOKEN", value: SECRET },
    ],
    envPassthrough: [],
    workingDirectory: "",
    url: "",
    headers: [],
  });
  const config = store.list()[0];
  assert.ok(config, "the server is saved");

  const executable = join(root, "bin", "antigravity");
  await installFakeAgent(executable, "antigravity-mcp-holder", { FAKE_LOG: agentLog, FAKE_RELEASE: release });
  const client = new AcpAgentClient({ executable, version: "1.5.10", source: "managed" }, 20_000, {
    provider: "antigravity",
    flavor: ANTIGRAVITY_ACP_FLAVOR,
    argv: ["acp"],
    env: {},
    signInMessage: "Sign in to the fake agent.",
    mcpServers: () => store.listEnabled(),
  });
  clients.push(client);
  let provider = client;
  client.start();
  await runCauseEffect(client.request("initialize", {}, (value) => value));

  let stops = 0;
  const gateway = new McpGateway({
    servers: store,
    credentials: NO_PROVIDER_CREDENTIALS,
    computerUseMcpServer: () => null,
    logger: createOpenBotLogger("agent-service", () => undefined),
    hooks: {
      emitError: () => undefined,
      refreshAllAgentRuntimes: () => Effect.void,
      stopIdleMcpServer: (saved) =>
        provider.stopIdleMcpServer(saved).pipe(
          Effect.orElseSucceed(() => false),
          Effect.tap((stopped) =>
            Effect.sync(() => {
              if (stopped) stops += 1;
            }),
          ),
        ),
    },
  });
  const call = (tool = "status") => runCauseEffect(gateway.callTool(config, tool, {}));
  const test = (tested: McpServerConfig = config) => runCauseEffect(gateway.test({ config: tested }));
  const events = async () => (await readJsonl<ServerEvent>(starts)).map(({ event }) => event);
  const since = async (before: number) => (await events()).slice(before);
  const unlocked = () =>
    waitForProvider(
      "the lock to be free",
      async () => (await readFile(lock, "utf8").catch(() => null)) === null,
      8_000,
    );
  const refusal = (error: string | null | undefined, text: RegExp) => {
    assert.ok(error);
    assert.ok(matchingSourceKeys(error).includes("error.backend.mcpServerExitedWithOutput"), error);
    assert.match(error, text);
    assert.ok(!error.includes(SECRET), "the saved value is masked");
    return error;
  };
  const failure = (outcome: Awaited<ReturnType<typeof call>>) => ("error" in outcome ? outcome.error : null);

  const thread = await startThread(client, { cwd: root, model: "gemini-fake" });
  const first = await runTurn(client, thread, { text: "one", timeoutMs: 20_000 });
  assert.match(first.reply, /ready \d+/u);

  let before = (await events()).length;
  const idleCall = await call();
  assert.ok("result" in idleCall, `the call works after the idle chat stops: ${failure(idleCall)}`);
  assert.equal(stops, 1);
  assert.deepEqual(await since(before), ["refused", "started", "called status"]);
  report.idleCall = await since(before);

  await unlocked();
  const reopened = await runTurn(client, thread, { text: "two", timeoutMs: 20_000 });
  assert.match(reopened.reply, /ready \d+/u);
  assert.ok((await readJsonl<ServerEvent>(agentLog)).some(({ event }) => event === "reopened"));
  report.reopenedChat = reopened.status;

  before = (await events()).length;
  const idleTest = await test();
  assert.deepEqual(idleTest, { toolCount: 2, error: null });
  assert.equal(stops, 2);
  assert.deepEqual(await since(before), ["refused", "started"]);
  report.idleTest = await since(before);

  await unlocked();
  before = (await events()).length;
  const alone = await call("crash");
  report.crashedCall = refusal(failure(alone), /Crashed in the call/u);
  assert.deepEqual(await since(before), ["started", "called crash"], "a sent call never runs twice");
  assert.equal(stops, 2);

  await unlocked();
  const held = runTurn(client, thread, { text: "HOLD", timeoutMs: 30_000 });
  await waitForProvider("the busy chat to hold the server", () => readFile(lock, "utf8").catch(() => null));
  const holder = await readFile(lock, "utf8");
  before = (await events()).length;
  report.busyCall = refusal(failure(await call()), /already holds runtime\.lock/u);
  report.busyTest = refusal((await test()).error, /already holds runtime\.lock/u);
  assert.deepEqual(await since(before), ["refused", "refused"], "a busy chat gets no second try");
  assert.equal(stops, 2, "a busy chat never stops");
  await writeFile(release, "");
  const heldTurn = await held;
  assert.equal(heldTurn.status, "completed");
  assert.match(heldTurn.reply, new RegExp(`ready ${holder}`, "u"), "the busy chat keeps its server");

  before = (await events()).length;
  const broken = { ...config, env: [...config.env, { key: "BROKEN", value: "1" }] };
  report.brokenTest = refusal((await test(broken)).error, /Missing setting/u);
  assert.deepEqual(await since(before), ["broken", "broken"], "one more try, never more");
  assert.equal(stops, 3);

  await unlocked();
  before = (await events()).length;
  report.brokenAlone = refusal((await test(broken)).error, /Missing setting/u);
  assert.deepEqual(await since(before), ["broken"], "no idle chat means no second try");
  assert.equal(stops, 3);

  if (process.platform !== "win32") {
    await stopClients([client]);
    await unlocked();
    store.save({ ...config, name: "Wrapped", command: "/bin/sh", args: ["-c", WRAPPER, process.execPath, serverFile] });
    const wrapped = store.list()[0];
    assert.ok(wrapped);
    const shared = new AcpAgentClient({ executable, version: "1.0.105", source: "managed" }, 20_000, {
      provider: "copilot",
      flavor: COPILOT_ACP_FLAVOR,
      argv: ["--acp"],
      env: {},
      signInMessage: "Sign in to the fake agent.",
      mcpServers: () => store.listEnabled(),
    });
    clients.push(shared);
    provider = shared;
    shared.start();
    await runCauseEffect(shared.request("initialize", {}, (value) => value));
    const chat = await startThread(shared, { cwd: root, model: "gemini-fake" });
    assert.match((await runTurn(shared, chat, { text: "one", timeoutMs: 20_000 })).reply, /ready \d+/u);
    assert.equal(shared.mcpServerCopies(wrapped), 1);
    before = (await events()).length;
    const wrappedCall = await runCauseEffect(gateway.callTool(wrapped, "status", {}));
    assert.ok("result" in wrappedCall, `the call waits for the wrapped server: ${failure(wrappedCall)}`);
    assert.equal(stops, 4);
    assert.deepEqual(await since(before), ["refused", "started", "called status"]);
    assert.ok((await readJsonl<ServerEvent>(agentLog)).some(({ event }) => event === "close asked"));
    report.wrappedCall = await since(before);
  }

  await mkdir(OUT, { recursive: true });
  const output = `${JSON.stringify({ passed: true, ...report }, null, 2)}\n`;
  await writeFile(join(OUT, "report.json"), output);
  process.stdout.write(`${output}PASS - ${join(OUT, "report.json")}\n`);
} finally {
  await stopClients(clients);
  database.close();
  await rm(root, { recursive: true, force: true });
}

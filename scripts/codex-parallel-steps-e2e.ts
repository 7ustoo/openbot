import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type AgentEvent } from "@openbot/contracts/ipc";
import { shownTurnProgress } from "@openbot/team-client/turn-progress";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import { CodexAppServerClient } from "../src/backend/app-server-client";
import { resolveCodexCli } from "../src/backend/cli";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { appendTurnStepLine, type TurnStepLines } from "../src/renderer/src/features/conversation/turn-step-lines";
import { MODEL_CATALOG, SEARCH_MODEL } from "./provider-fakes/codex-code-mode-model";

const OUT = resolve(import.meta.dirname, "../.openbot-build/codex-parallel-steps-e2e");
const cli = await runCauseEffect(resolveCodexCli());
await mkdir(OUT, { recursive: true });
const root = await mkdtemp(join(OUT, "run-"));
const home = join(root, "home");
const codexHome = join(home, ".codex");
await mkdir(codexHome, { recursive: true });
Object.assign(process.env, { HOME: home, CODEX_HOME: codexHome, OPENBOT_CODEX_PATH: cli.executable });
const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");

const REQUEST = "Run the parallel check.";
const SERVER_COMMAND = "sleep 9";
const NEXT_STEP_MS = 1_500;
const report: { passed: boolean; [key: string]: unknown } = { passed: false, codexVersion: cli.version ?? null };
const events: AgentEvent[] = [];
let requests = 0;
let failure: unknown;
let session = 0;

interface ToolArguments {
  cmd?: string;
  yield_time_ms?: number;
  name?: string;
  arguments?: { session_id: number };
}

const call = (name: string, args: ToolArguments, index = 0) => ({
  type: "function_call",
  name,
  arguments: JSON.stringify(args),
  call_id: `call_${requests}_${index}`,
  id: `fc_${requests}_${index}`,
});

function modelOutput(input: { type?: string; output?: unknown }[], parallelTurn: boolean) {
  requests++;
  const outputs = input.filter((item) => item.type === "function_call_output");
  session = Number(/session ID (\d+)/iu.exec(JSON.stringify(outputs[0]?.output ?? ""))?.[1] ?? session);
  if (parallelTurn && outputs.length === 0) return [call("exec_command", { cmd: SERVER_COMMAND, yield_time_ms: 300 })];
  if (parallelTurn && outputs.length === 1)
    return ["a", "b"].map((name, index) =>
      call("exec_command", { cmd: `python3 -c 'import time; time.sleep(1)' ${name}`, yield_time_ms: 5000 }, index),
    );
  if (parallelTurn && outputs.length === 3) return [call("exec_command", { cmd: "echo one", yield_time_ms: 5000 })];
  if (parallelTurn && outputs.length === 4)
    return [
      {
        ...call("tool_call", { name: "openbot.wait_for_command", arguments: { session_id: session } }),
        namespace: "openbot",
      },
    ];
  return [
    {
      type: "message",
      id: `msg_${requests}`,
      role: "assistant",
      phase: "final_answer",
      content: [{ type: "output_text", text: "Done." }],
    },
  ];
}

const server = createServer((request, response) => {
  let raw = "";
  request.on("data", (chunk) => {
    raw += chunk;
  });
  request.on("end", async () => {
    await new Promise((done) => setTimeout(done, raw.includes(REQUEST) ? NEXT_STEP_MS : 0));
    if (!request.url?.endsWith("/responses")) {
      response.writeHead(404).end();
      return;
    }
    try {
      const body = JSON.parse(raw);
      const output = modelOutput(body.input, raw.includes(REQUEST));
      const id = `response_${requests}`;
      const send = (event: { type: string; response?: object; output_index?: number; item?: object }) =>
        response.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      response.writeHead(200, { "content-type": "text/event-stream" });
      send({ type: "response.created", response: { id, status: "in_progress" } });
      for (const [output_index, item] of output.entries())
        send({ type: "response.output_item.done", output_index, item });
      send({
        type: "response.completed",
        response: { id, status: "completed", output, usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } },
      });
      response.end();
    } catch (error) {
      failure ??= error;
      response.writeHead(400).end();
    }
  });
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const address = server.address();
assert(address && typeof address !== "string");
const catalog = join(codexHome, "catalog.json");
await writeFile(catalog, JSON.stringify(MODEL_CATALOG));
await writeFile(
  join(codexHome, "config.toml"),
  `model_provider="fixture"
model_catalog_json=${JSON.stringify(catalog)}
[model_providers.fixture]
name="Fixture"
base_url="http://127.0.0.1:${address.port}/v1"
wire_api="responses"
env_key="FIXTURE_KEY"
`,
);

async function waitFor(label: string, ready: () => boolean | Promise<boolean>, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (!(await ready())) {
    if (failure) throw failure;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}`);
    await new Promise((done) => setTimeout(done, 25));
  }
}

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

const database = new OpenBotDatabase(join(root, "data"));
const store = new AgentStore(database.userDataPath, home, database);
const mailbox = new MailboxStore(database.userDataPath, store.sharedRoot, database);
const service = new AgentService({
  store,
  mailbox,
  browser,
  preferredProvider: "codex",
  offProviders: AGENT_PROVIDERS.filter((provider) => provider !== "codex"),
  clientFactory(provider, info) {
    assert.equal(provider, "codex");
    return new CodexAppServerClient(
      info.executable,
      15000,
      { CODEX_HOME: codexHome, FIXTURE_KEY: "test" },
      undefined,
      [],
      undefined,
      undefined,
      info.version,
    );
  },
});
service.on("event", (event: AgentEvent) => events.push(structuredClone(event)));
const turnsEnded = () => events.filter((event) => event.type === "turn-completed").length;
try {
  await runCauseEffect(service.initialize());
  const agent = await runCauseEffect(
    service.createAgent({
      name: "Maple",
      description: "Runs commands at the same time.",
      avatarSeed: "maple",
      avatarHue: null,
      provider: "codex",
      model: SEARCH_MODEL,
      initialMessage: "Say hello.",
    }),
  );
  await waitFor("the end of the first turn", () => turnsEnded() === 1);
  const from = events.length;
  await runCauseEffect(service.sendMessage({ agentId: agent.id, text: REQUEST }));
  await waitFor("the end of the turn", () => turnsEnded() === 2);
  const progress = events.slice(from).filter((event) => event.type === "turn-progress");
  const activity = progress
    .map((event) => shownTurnProgress(event).detail)
    .filter((text, index, texts) => text !== texts[index - 1]);
  const lines = progress.reduce<TurnStepLines>(
    (known, event) => appendTurnStepLine(known, event.turnId, event.detail, event.error, event.callId),
    {},
  );
  const steps = Object.values(lines)
    .flat()
    .map((line) => line.text);
  Object.assign(report, { activity, steps });
  const reviewing = "Reviewing the latest tool result…";
  const python = "Running the python3 command…";
  assert.deepEqual(
    activity,
    [
      "Running the sleep command…",
      python,
      "Running 2 steps…",
      python,
      reviewing,
      "Running the echo command…",
      reviewing,
      "Running a command…",
      reviewing,
    ],
    "The count holds the two calls of one batch, not the background command and not the wait.",
  );
  assert.equal(steps.filter((text) => text === python).length, 2, "Each call of the batch has one line.");
  assert.equal(steps.filter((text) => text === "Running a command…").length, 1, "The wait has one line.");
  report.passed = true;
} finally {
  await runCauseEffect(service.stop());
  database.close();
  server.close();
  const result = `${JSON.stringify(report, null, 2)}\n`;
  await writeFile(join(OUT, "report.json"), result);
  process.stdout.write(result);
  await rm(root, { recursive: true, force: true });
}

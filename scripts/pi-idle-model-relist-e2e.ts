import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Effect } from "effect";
import { ConversationRuntime } from "../src/backend/agent/conversation-runtime";
import { ProviderRuntime } from "../src/backend/agent/provider-runtime";
import { AgentStore } from "../src/backend/agent-store";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { OpenBotDatabase } from "../src/backend/openbot-database";
import { BUILT_IN_PROVIDER_DRIVERS, NO_PROVIDER_CREDENTIALS } from "../src/backend/provider-drivers";
import { readJsonl } from "./provider-fakes/host";

const OUT = resolve(import.meta.dirname, "../.openbot-build/pi-idle-model-relist-e2e");
const WAIT_MS = 15_000;
const QUIET_MS = 2_000;

const FAKE_PI = `#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
if (process.argv.includes("--version")) {
  process.stdout.write("1.8.0\\n");
  process.exit(0);
}
const log = (event) => fs.appendFileSync(process.env.FAKE_PI_LOG, JSON.stringify({ pid: process.pid, event }) + "\\n");
log("start");
function listed() {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.env.PI_CODING_AGENT_DIR, "models.json"), "utf8")).models;
  } catch {
    return [];
  }
}
const send = (frame) => process.stdout.write(JSON.stringify(frame) + "\\n");
const lines = readline.createInterface({ input: process.stdin });
lines.on("close", () => {
  log("exit");
  process.exit(0);
});
lines.on("line", (line) => {
  const message = JSON.parse(line);
  if (message.id === undefined) return;
  const reply = (data) => send({ type: "response", id: message.id, command: message.type, success: true, data });
  if (message.type === "get_available_models")
    return reply({ models: listed().map((id) => ({ provider: "openai", id, name: id })) });
  reply({});
});
`;

interface FakeLine {
  pid: number;
  event: "start" | "exit";
}

interface Report {
  passed: boolean;
  atStart?: { models: string[]; starts: number };
  idleStopped?: { starts: number; exits: number };
  afterChange?: { models: string[]; starts: number; exits: number; stillStopped: boolean; activations: number };
  afterSecondChange?: { models: string[]; starts: number };
  error?: string;
}

const root = await mkdtemp(join(tmpdir(), "openbot-pi-idle-model-relist-e2e-"));
const agentDirectory = join(root, "pi-agent");
const log = join(root, "pi.jsonl");
const executable = join(root, "bin", "pi");
const report: Report = { passed: false };
const saved = {
  OPENBOT_PI_PATH: process.env.OPENBOT_PI_PATH,
  PI_CODING_AGENT_DIR: process.env.PI_CODING_AGENT_DIR,
  FAKE_PI_LOG: process.env.FAKE_PI_LOG,
};
process.env.OPENBOT_PI_PATH = executable;
process.env.PI_CODING_AGENT_DIR = agentDirectory;
process.env.FAKE_PI_LOG = log;

async function counts(): Promise<{ starts: number; exits: number }> {
  const lines = await readJsonl<FakeLine>(log);
  return {
    starts: lines.filter((line) => line.event === "start").length,
    exits: lines.filter((line) => line.event === "exit").length,
  };
}

async function waitFor(label: string, ready: () => boolean | Promise<boolean>): Promise<void> {
  const deadline = Date.now() + WAIT_MS;
  while (!(await ready())) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((settle) => setTimeout(settle, 25));
  }
}

async function writeModels(models: string[]): Promise<void> {
  await writeFile(join(agentDirectory, "models.json"), JSON.stringify({ models }));
}

const store = new AgentStore(join(root, "profile"), join(root, "home"), new OpenBotDatabase(join(root, "profile")));
let activations = 0;
const providers = new ProviderRuntime({
  offProviders: BUILT_IN_PROVIDER_DRIVERS.map((driver) => driver.id).filter((id) => id !== "pi"),
  conversation: new ConversationRuntime(
    store,
    () => undefined,
    () => store.list(),
  ),
  hooks: {
    bindClient: () => undefined,
    onProvidersReady: () => Effect.void,
    onProviderLost: () => undefined,
    onClientStopped: () => Effect.void,
    isStopping: () => false,
    isProviderBusy: () => false,
    isAgentBusy: () => false,
    isProviderAssigned: () => true,
    onAgentClientLost: () => Effect.void,
    sharedRoot: () => join(root, "shared"),
    onProviderResumed: () => undefined,
    onProviderActivated: () =>
      Effect.sync(() => {
        activations += 1;
      }),
    captureConfigRevision: () => 0,
  },
  emit: () => undefined,
  emitError: () => undefined,
  requestTimeoutMs: 5_000,
  preferredProvider: "pi",
  clientFactory: null,
  bundledExecutables: {},
  credentials: NO_PROVIDER_CREDENTIALS,
  redactMcp: (text) => text,
  idleRelease: { afterMs: 300, checkMs: 150 },
});

const piModels = () =>
  providers
    .listModels()
    .filter((model) => model.provider === "pi")
    .map((model) => model.id.slice(model.id.indexOf("/") + 1))
    .sort();

try {
  await mkdir(join(root, "bin"), { recursive: true });
  await mkdir(agentDirectory, { recursive: true });
  await writeFile(executable, FAKE_PI);
  await chmod(executable, 0o755);
  await writeFile(join(agentDirectory, "auth.json"), JSON.stringify({ openai: { type: "oauth" } }));
  await writeModels(["first-model"]);

  await runCauseEffect(providers.start());
  await waitFor("Pi to list its first model", () => piModels().includes("first-model"));
  report.atStart = { models: piModels(), starts: (await counts()).starts };
  assert.equal(activations, 1, "Pi was activated once at start");

  await waitFor("the idle stop of Pi", () => providers.wakesAfterIdleStop("pi"));
  await waitFor("the Pi process to exit", async () => (await counts()).exits >= 1);
  report.idleStopped = await counts();

  await writeModels(["first-model", "second-model"]);
  await waitFor("the new Pi model in the catalog", () => piModels().includes("second-model"));
  await waitFor("the temporary Pi process to exit", async () => {
    const { starts, exits } = await counts();
    return starts === exits;
  });
  report.afterChange = {
    models: piModels(),
    ...(await counts()),
    stillStopped: providers.wakesAfterIdleStop("pi"),
    activations,
  };
  assert.deepEqual(report.afterChange.models, ["first-model", "second-model"]);
  assert.ok(report.afterChange.starts > report.idleStopped.starts, "A temporary Pi client read the models");
  assert.equal(report.afterChange.exits, report.afterChange.starts, "The temporary Pi client stopped");
  assert.ok(report.afterChange.stillStopped, "Pi stays stopped for idleness after the read");
  assert.equal(report.afterChange.activations, 1, "The read did not activate Pi");

  await writeModels(["first-model", "second-model", "third-model"]);
  await new Promise((settle) => setTimeout(settle, QUIET_MS));
  report.afterSecondChange = { models: piModels(), starts: (await counts()).starts };
  assert.equal(report.afterSecondChange.starts, report.afterChange.starts, "A second change soon after starts no Pi");
  assert.ok(!report.afterSecondChange.models.includes("third-model"));

  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? error.message : String(error);
  process.exitCode = 1;
} finally {
  for (const client of await runCauseEffect(providers.dispose())) await runCauseEffect(client.stop());
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
}
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

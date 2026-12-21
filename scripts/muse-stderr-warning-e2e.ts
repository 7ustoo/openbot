import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { teeLogLines } from "@openbot/logging";
import { Effect } from "effect";
import { ConversationRuntime } from "../src/backend/agent/conversation-runtime";
import { ProviderRuntime } from "../src/backend/agent/provider-runtime";
import { AgentStore } from "../src/backend/agent-store";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { OpenBotDatabase } from "../src/backend/openbot-database";
import { BUILT_IN_PROVIDER_DRIVERS, NO_PROVIDER_CREDENTIALS } from "../src/backend/provider-drivers";

const OUT = resolve(import.meta.dirname, "../.openbot-build/muse-stderr-warning-e2e");
const WAIT_MS = 20_000;
const WARNING =
  "warning: resume quarantined run:run-e2e (run_history_unreadable): invalid typed resume bundle: durable child run read failed: invalid child data after its terminal record; that turn is not restored into this session's history and is not retried automatically";
const LOGGED = "Muse logged a diagnostic.";

const FAKE_MUSE = `#!/usr/bin/env node
const readline = require("node:readline");
if (process.argv.includes("--version")) {
  process.stdout.write("muse 1.5.1-R11278.1\\n");
  process.exit(0);
}
if (process.argv[2] !== "serve") process.exit(0);
const send = (frame) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...frame }) + "\\n");
const lines = readline.createInterface({ input: process.stdin });
lines.on("close", () => process.exit(0));
lines.on("line", (line) => {
  const message = JSON.parse(line);
  if (message.id === undefined) return;
  const reply = (result) => send({ id: message.id, result });
  switch (message.method) {
    case "initialize":
      process.stderr.write(${JSON.stringify(`${WARNING}\n`)});
      return reply({ schema: { version: 1, fingerprint: "fake" }, sessionDurability: "durable", serverInfo: { name: "muse", version: "1.5.1" } });
    case "account/read":
      return reply({ state: "accountLogin", credentialRequired: true, label: "user@example.com" });
    case "model/list":
      return reply({ providerId: "meta", models: [{ modelId: "muse-1", displayLabel: "Muse 1", providerId: "meta" }] });
    default:
      return reply({});
  }
});
`;

const root = await mkdtemp(join(tmpdir(), "openbot-muse-stderr-warning-e2e-"));
const executable = join(root, "bin", "muse");
const savedPath = process.env.OPENBOT_MUSE_PATH;
process.env.OPENBOT_MUSE_PATH = executable;
const store = new AgentStore(join(root, "profile"), join(root, "home"), new OpenBotDatabase(join(root, "profile")));
const report: {
  passed: boolean;
  outcome: "logged" | "shown" | null;
  errorCodes: string[];
  loggedLine: string | null;
  error?: string;
} = { passed: false, outcome: null, errorCodes: [], loggedLine: null };

let settle: (outcome: "logged" | "shown") => void = () => {};
const decided = new Promise<"logged" | "shown">((done) => {
  settle = done;
});
const stopTee = teeLogLines(["provider-stderr"], (line) => {
  if (!line.includes(LOGGED) || !line.includes("resume quarantined run")) return;
  report.loggedLine = line.trim();
  settle("logged");
});

const runtime = new ProviderRuntime({
  offProviders: BUILT_IN_PROVIDER_DRIVERS.map((driver) => driver.id).filter((id) => id !== "muse"),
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
    onProviderActivated: () => Effect.void,
    captureConfigRevision: () => 0,
  },
  emit: () => undefined,
  emitError: (code) => {
    report.errorCodes.push(code);
    if (code === "muse_diagnostic") settle("shown");
  },
  requestTimeoutMs: 5_000,
  preferredProvider: "muse",
  clientFactory: null,
  bundledExecutables: {},
  credentials: NO_PROVIDER_CREDENTIALS,
  redactMcp: (text) => text,
});

let timer: ReturnType<typeof setTimeout> | undefined;
try {
  await mkdir(join(root, "bin"), { recursive: true });
  await writeFile(executable, FAKE_MUSE);
  await chmod(executable, 0o755);
  await Effect.runPromiseExit(runtime.ensureProvider("muse"));
  report.outcome = await Promise.race([
    decided,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Muse wrote the warning, but OpenBot did not handle it.")), WAIT_MS);
    }),
  ]);
  assert.equal(report.outcome, "logged", "The Muse warning goes to the log, not to an error message.");
  assert.ok(!report.errorCodes.includes("muse_diagnostic"), "No muse_diagnostic error event is sent.");
  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? error.message || String(error) : String(error);
} finally {
  clearTimeout(timer);
  stopTee();
  for (const client of await runCauseEffect(runtime.dispose())) await runCauseEffect(client.stop());
  if (savedPath === undefined) delete process.env.OPENBOT_MUSE_PATH;
  else process.env.OPENBOT_MUSE_PATH = savedPath;
  await rm(root, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  process.exitCode = report.passed ? 0 : 1;
}

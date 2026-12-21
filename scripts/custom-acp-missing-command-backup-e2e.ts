import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type AgentEvent, MODEL_SWITCH_ITEM_TYPES } from "@openbot/contracts/ipc";
import { sourceText } from "@openbot/i18n/source";
import { Effect } from "effect";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import { installFakeAgent, readJsonl, xorCipher } from "./provider-fakes/host";

const OUT = resolve(import.meta.dirname, "../.openbot-build/custom-acp-missing-command-backup-e2e");
const ROOT_ENV = "OPENBOT_CUSTOM_ACP_MISSING_COMMAND_ROOT";
if (!process.env[ROOT_ENV]) {
  const root = await mkdtemp(join(tmpdir(), "openbot-custom-acp-missing-command-"));
  const home = join(root, "home");
  mkdirSync(home, { recursive: true });
  const run = spawnSync(process.execPath, [import.meta.filename], {
    stdio: "inherit",
    env: { ...process.env, HOME: home, [ROOT_ENV]: root },
  });
  await rm(root, { recursive: true, force: true });
  process.exit(run.status ?? 1);
}
const root = process.env[ROOT_ENV];
const userData = join(root, "user-data");
const home = join(root, "home");
const goneCommand = join(root, "runtime", "1.0.0", "gone-agent");
const spareCommand = join(root, "bin", "spare-agent");
const goneLog = join(root, "gone.jsonl");
const spareLog = join(root, "spare.jsonl");
const crashyCommand = join(root, "bin", "crashy-agent");
const crashyLog = join(root, "crashy.jsonl");
const MAIN = "gone/fast";
const CRASHY = "crashy/fast";
const BACKUP = "spare/fast";
const WAIT_MS = 60_000;

const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { runCauseEffect } = await import("../src/backend/effect-boundary");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");
const { requireProviderDriver } = await import("../src/backend/provider-drivers");
const { CustomAgentStore } = await import("../src/main/custom-agent-store");

interface LogEntry {
  event: string;
  method?: string;
}

const report: {
  checks: { name: string; passed: boolean; detail?: string }[];
  firstMessage?: {
    status: string;
    error: string | null;
    agentModel: string;
    errors: string[];
    switchErrors: string[];
    switchNotes: string[];
  };
  secondAgentNotes?: string[];
  crashAfterStart?: { writerStatus: string; writerError: string | null; editorStatus: string; editorNotes: string[] };
  passed: boolean;
  error?: string;
} = { checks: [], passed: false };

const unused = () => Effect.die(new Error("Not used by this check."));
const browser: AgentBrowserHost = {
  listTabs: () => [],
  toolCanUseTab: () => false,
  prepareSecret: unused,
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

async function waitFor<T>(label: string, read: () => T | null | undefined | false, timeoutMs = WAIT_MS): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((done) => setTimeout(done, 50));
  }
}

function pass(name: string, condition: boolean, detail?: string) {
  report.checks.push({ name, passed: condition, ...(detail === undefined ? {} : { detail }) });
  assert.ok(condition, detail ? `${name}: ${detail}` : name);
}

async function prompts(log: string): Promise<number> {
  const entries = await readJsonl<LogEntry>(log).catch(() => []);
  return entries.filter((entry) => entry.event === "request" && entry.method === "session/prompt").length;
}

const customAgents = new CustomAgentStore({ path: join(root, "custom-agents.json"), cipher: xorCipher });
await installFakeAgent(goneCommand, "custom-acp");
await installFakeAgent(spareCommand, "custom-acp");
await installFakeAgent(crashyCommand, "custom-acp");
await runCauseEffect(customAgents.load());

async function saveCustomAgent(id: string, name: string, command: string, log: string, crash = false) {
  await runCauseEffect(
    customAgents.save({
      id,
      name,
      command,
      args: ["--acp"],
      env: [
        { name: "FAKE_LOG", value: log },
        { name: "FAKE_TITLE", value: name },
        { name: "FAKE_MODELS", value: "1" },
        ...(crash ? [{ name: "FAKE_CRASH", value: "1" }] : []),
      ],
      usagePrompt: null,
    }),
  );
}

await saveCustomAgent("gone", "Gone", goneCommand, goneLog);
await saveCustomAgent("spare", "Spare", spareCommand, spareLog);
await saveCustomAgent("crashy", "Crashy", crashyCommand, crashyLog);

const credentials = {
  apiKey: () => null,
  customProviders: () => [],
  mcpServers: () => [],
  customAgents: () => customAgents.configs(),
};
const database = new OpenBotDatabase(userData);
const events: AgentEvent[] = [];

function startService() {
  const store = new AgentStore(userData, home, database);
  const mailbox = new MailboxStore(userData, store.sharedRoot, store.database);
  const service = new AgentService({
    store,
    mailbox,
    browser,
    credentials,
    clientFactory: (_provider, cli) => requireProviderDriver("acp").createClient(cli, 20_000, credentials),
    preferredProvider: "acp",
    offProviders: AGENT_PROVIDERS.filter((provider) => provider !== "acp"),
  });
  service.on("event", (event) => events.push(event));
  return { store, mailbox, service };
}

let { store, mailbox, service } = startService();
let researchId = "";

const ended = (deliveryId: string) => {
  const value = mailbox.getDelivery(deliveryId)?.delivery.status;
  return value === "completed" || value === "failed" || value === "interrupted" ? value : null;
};

try {
  await runCauseEffect(service.initialize());
  const agent = await runCauseEffect(
    service.createAgent({
      name: "Helper",
      description: "Answers questions.",
      avatarSeed: "helper",
      avatarHue: null,
      provider: "acp",
      model: MAIN,
      initialMessage: "Hello.",
    }),
  );
  await waitFor("the greeting to end", () =>
    service.listQueue(agent.id).deliveries.every((delivery) => ["completed", "failed"].includes(delivery.status)),
  );
  const newAgent = (name: string, model: string) =>
    runCauseEffect(
      service.createAgent({
        name,
        description: "Answers questions.",
        avatarSeed: name.toLowerCase(),
        avatarHue: null,
        provider: "acp",
        model,
        initialMessage: "Hello.",
      }),
    );
  const research = await newAgent("Research", MAIN);
  const writer = await newAgent("Writer", CRASHY);
  const editor = await newAgent("Editor", CRASHY);
  await waitFor("the greetings to end", () =>
    [agent.id, research.id, writer.id, editor.id].every((id) =>
      service.listQueue(id).deliveries.every((delivery) => ["completed", "failed"].includes(delivery.status)),
    ),
  );
  pass("The main custom agent answers before its command is removed", (await prompts(goneLog)) >= 2);
  pass("The crashing custom agent answers before it crashes", (await prompts(crashyLog)) >= 2);
  for (const agentId of [agent.id, research.id, writer.id, editor.id])
    await runCauseEffect(
      service.updateAgent({
        agentId,
        backupModels: { automatic: true, order: [{ provider: "acp", model: BACKUP }] },
      }),
    );

  researchId = research.id;
  await runCauseEffect(service.stop());
  await rm(join(root, "runtime"), { recursive: true, force: true });
  ({ store, mailbox, service } = startService());
  await runCauseEffect(service.initialize());

  const since = events.length;
  const sparePromptsBefore = await prompts(spareLog);
  const receipt = await runCauseEffect(service.sendMessage({ agentId: agent.id, text: "Are you there?" }));
  const deliveryId = receipt.deliveries[0]?.id;
  assert.ok(deliveryId, "The message has a delivery.");
  const status = await waitFor("the message to end", () => ended(deliveryId));
  const error = mailbox.getDelivery(deliveryId)?.delivery.error ?? null;
  const errors = events
    .slice(since)
    .flatMap((event) =>
      event.type === "error" && event.agentId === agent.id && event.code === "delivery_start_failed"
        ? [event.message]
        : [],
    );
  const switchErrors = events
    .slice(since)
    .flatMap((event) => (event.type === "model-switch-error" && event.agentId === agent.id ? [event.reason] : []));
  const switchNotesOf = async (agentId: string) =>
    (await runCauseEffect(service.readConversation(agentId))).messages
      .filter((message) => message.itemType === MODEL_SWITCH_ITEM_TYPES["provider-error"])
      .map((message) => message.text);
  const switchNotes = await switchNotesOf(agent.id);
  const agentModel = store.get(agent.id)?.model ?? "missing";
  report.firstMessage = { status, error, agentModel, errors, switchErrors, switchNotes };

  pass("The message is answered, not failed", status === "completed", `${status}: ${error}`);
  pass("The backup custom agent answers it", (await prompts(spareLog)) > sparePromptsBefore);
  pass("The agent moves to its backup model", agentModel === BACKUP, agentModel);
  const missing = sourceText("error.provider.customAgentNotFound", { command: goneCommand });
  const namesMissing = (notes: string[]) =>
    notes.length === 1 && notes[0]?.includes(missing) === true && notes[0].toLowerCase().endsWith(`${BACKUP}.`);
  pass("The switch note names the missing command", namesMissing(switchNotes), JSON.stringify(switchNotes));
  pass("The start error is not shown a second time", errors.length === 0, JSON.stringify(errors));
  pass("The switch toast carries the start error", switchErrors.length === 1 && switchErrors[0] === missing);

  const secondSince = events.length;
  const second = await runCauseEffect(service.sendMessage({ agentId: agent.id, text: "One more question." }));
  const secondId = second.deliveries[0]?.id;
  assert.ok(secondId, "The second message has a delivery.");
  const secondStatus = await waitFor("the second message to end", () => ended(secondId));
  pass("The next message runs on the backup", secondStatus === "completed", secondStatus);
  const secondErrors = events
    .slice(secondSince)
    .filter((event) => event.type === "error" && event.code === "delivery_start_failed");
  pass("The next message shows no new error", secondErrors.length === 0, JSON.stringify(secondErrors));
  const notesAfterAnswers = await switchNotesOf(agent.id);
  pass(
    "The switch note still names the missing command after the backup answers",
    namesMissing(notesAfterAnswers),
    JSON.stringify(notesAfterAnswers),
  );

  const researchReceipt = await runCauseEffect(service.sendMessage({ agentId: researchId, text: "Any news?" }));
  const researchDelivery = researchReceipt.deliveries[0]?.id;
  assert.ok(researchDelivery, "The Research message has a delivery.");
  const researchStatus = await waitFor("the Research message to end", () => ended(researchDelivery));
  pass("Another agent on the held model is answered by the backup", researchStatus === "completed", researchStatus);
  const researchNotes = await switchNotesOf(researchId);
  report.secondAgentNotes = researchNotes;
  pass("Its switch note also names the missing command", namesMissing(researchNotes), JSON.stringify(researchNotes));

  await saveCustomAgent("crashy", "Crashy", crashyCommand, crashyLog, true);
  await runCauseEffect(service.stop());
  ({ store, mailbox, service } = startService());
  await runCauseEffect(service.initialize());
  const crashSince = events.length;
  const sparePromptsBeforeCrash = await prompts(spareLog);
  const writerReceipt = await runCauseEffect(service.sendMessage({ agentId: writer.id, text: "Draft it." }));
  const writerDelivery = writerReceipt.deliveries[0]?.id;
  assert.ok(writerDelivery, "The Writer message has a delivery.");
  const writerStatus = await waitFor("the Writer message to end", () => ended(writerDelivery));
  const writerError = mailbox.getDelivery(writerDelivery)?.delivery.error ?? null;
  pass(
    "A program that starts and then fails does not move the agent to its backup",
    writerStatus === "failed" &&
      store.get(writer.id)?.model === CRASHY &&
      (await prompts(spareLog)) === sparePromptsBeforeCrash,
    `${writerStatus} ${store.get(writer.id)?.model}: ${writerError}`,
  );

  await saveCustomAgent("crashy", "Crashy", crashyCommand, crashyLog);
  const crashyPromptsBefore = await prompts(crashyLog);
  const editorReceipt = await runCauseEffect(service.sendMessage({ agentId: editor.id, text: "Check it." }));
  const editorDelivery = editorReceipt.deliveries[0]?.id;
  assert.ok(editorDelivery, "The Editor message has a delivery.");
  const editorStatus = await waitFor("the Editor message to end", () => ended(editorDelivery));
  const editorNotes = await switchNotesOf(editor.id);
  report.crashAfterStart = { writerStatus, writerError, editorStatus, editorNotes };
  pass(
    "Another agent on that model is not held, and its own program answers",
    editorStatus === "completed" &&
      store.get(editor.id)?.model === CRASHY &&
      (await prompts(crashyLog)) > crashyPromptsBefore,
    `${editorStatus} ${store.get(editor.id)?.model}`,
  );
  const editorEvents = events
    .slice(crashSince)
    .filter(
      (event) =>
        ((event.type === "error" && event.code === "delivery_start_failed") || event.type === "model-switch-error") &&
        event.agentId === editor.id,
    );
  pass(
    "It gets no switch note and no error of the first agent",
    editorNotes.length === 0 && editorEvents.length === 0,
    JSON.stringify({ editorNotes, editorEvents }),
  );

  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.exitCode = 1;
} finally {
  await runCauseEffect(service.stop()).catch(() => {});
  database.close();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
  for (const check of report.checks) process.stdout.write(`${check.passed ? "PASS" : "FAIL"} ${check.name}\n`);
  process.stdout.write(`${report.passed ? "PASS" : "FAIL"} ${join(OUT, "report.json")}\n`);
  if (report.error) process.stdout.write(`${report.error}\n`);
}

import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AGENT_PROVIDERS, type AgentEvent } from "@openbot/contracts/ipc";
import { shownTurnProgress } from "@openbot/team-client/turn-progress";
import { Effect } from "effect";
import { reduceAgentActivity } from "../apps/mobile/src/features/workspace/model/agent-activity";
import {
  appendTurnStepLine as appendMobileStepLine,
  type TurnStepLines as MobileStepLines,
} from "../apps/mobile/src/features/workspace/model/turn-step-lines";
import {
  decodeTeamProtocolV8BaseCurrentEvent,
  encodeTeamProtocolV8BaseCurrentEvent,
} from "../packages/contracts/src/team-protocol/v8-base-adapter";
import type { AgentBrowserHost } from "../src/backend/agent/turn-lifecycle";
import { appendTurnStepLine, type TurnStepLines } from "../src/renderer/src/features/conversation/turn-step-lines";
import { waitForProvider } from "./provider-fakes/host";

type Progress = Extract<AgentEvent, { type: "turn-progress" }>;

const OUT = resolve(import.meta.dirname, "../.openbot-build/parallel-steps-e2e");
const PENDING = "Running a command…";
const SLEEP = "Running the sleep command…";
const MEMORIES = "Searching its memories…";
const REVIEW = "Reviewing the latest tool result…";
const root = await mkdtemp(join(tmpdir(), "openbot-parallel-steps-"));
const home = join(root, "home");
const PROVIDERS = ["opencode", "antigravity"] as const;
type Provider = (typeof PROVIDERS)[number];

process.env.HOME = home;
process.env.GEMINI_HOME = join(home, ".gemini");
process.env.XDG_CONFIG_HOME = join(home, ".config");
process.env.XDG_DATA_HOME = join(home, ".local/share");
process.env.XDG_CACHE_HOME = join(home, ".cache");
process.env.XDG_STATE_HOME = join(home, ".local/state");
mkdirSync(home, { recursive: true });
for (const provider of PROVIDERS) {
  const executable = join(root, provider);
  await writeFile(
    executable,
    [
      "#!/bin/sh",
      `if [ "$1" = "--version" ]; then echo ${provider === "opencode" ? "2.6.6" : "1.6.0"}; exit 0; fi`,
      `export FAKE_AGENT=${provider}`,
      `exec "${process.execPath}" "${resolve(import.meta.dirname, "provider-fakes/agents/opencode-parallel-steps.ts")}" "$@"`,
      "",
    ].join("\n"),
  );
  await chmod(executable, 0o755);
  process.env[`OPENBOT_${provider.toUpperCase()}_PATH`] = executable;
}

const { AgentService } = await import("../src/backend/agent-service");
const { AgentStore } = await import("../src/backend/agent-store");
const { runCauseEffect } = await import("../src/backend/effect-boundary");
const { MailboxStore } = await import("../src/backend/mailbox-store");
const { OpenBotDatabase } = await import("../src/backend/openbot-database");

const unused = () => Effect.die(new Error("Not used by this check."));
const browser: AgentBrowserHost = {
  listTabs: () => [],
  toolCanUseTab: () => false,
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

function overTheWire(event: Progress): Progress {
  const frame = encodeTeamProtocolV8BaseCurrentEvent(event);
  assert.ok(frame);
  const decoded = decodeTeamProtocolV8BaseCurrentEvent(JSON.parse(frame));
  assert.ok(decoded.kind === "known" && decoded.event.type === "turn-progress");
  return decoded.event;
}

function asOlderHost({ type, agentId, threadId, turnId, detail, running, activity, error }: Progress): Progress {
  return {
    type,
    agentId,
    threadId,
    turnId,
    detail,
    ...(running ? { running } : {}),
    ...(activity ? { activity } : {}),
    ...(error ? { error } : {}),
  };
}

const changes = (texts: readonly string[]) => texts.filter((text, index) => text !== texts[index - 1]);

function show(events: readonly Progress[]) {
  const desktop = events.reduce<TurnStepLines>(
    (lines, event) => appendTurnStepLine(lines, event.turnId, event.detail, event.error, event.callId),
    {},
  );
  const mobile = events.reduce<MobileStepLines>(
    (lines, event) => appendMobileStepLine(lines, event.turnId, event.detail, null, event.error, event.callId),
    {},
  );
  const mobileActivity: string[] = [];
  let activities: Parameters<typeof reduceAgentActivity>[0] = {};
  for (const event of events) {
    activities = reduceAgentActivity(activities, event);
    mobileActivity.push(activities[event.agentId]?.detail ?? "");
  }
  return {
    activity: changes(events.map((event) => shownTurnProgress(event).detail)),
    mobileActivity: changes(mobileActivity),
    steps: Object.values(desktop)
      .flat()
      .map((line) => line.text),
    mobileSteps: Object.values(mobile)
      .flat()
      .map((line) => line.text),
  };
}

const report: { passed: boolean; [key: string]: unknown } = { passed: false };
async function runTurn(provider: Provider, message: string) {
  const userData = join(root, `user-data-${provider}-${message.replaceAll(" ", "-")}`);
  const database = new OpenBotDatabase(userData);
  const store = new AgentStore(userData, home, database);
  const mailbox = new MailboxStore(userData, store.sharedRoot, store.database);
  const agents = new AgentService({
    store,
    mailbox,
    browser,
    requestTimeoutMs: 5_000,
    preferredProvider: provider,
    offProviders: AGENT_PROVIDERS.filter((other) => other !== provider),
  });
  const events: AgentEvent[] = [];
  agents.on("event", (event: AgentEvent) => events.push(structuredClone(event)));
  try {
    await runCauseEffect(agents.initialize());
    const agent = await runCauseEffect(
      agents.createAgent({
        name: "Parallel steps",
        description: "Checks steps that run at the same time.",
        avatarSeed: "parallel-steps",
        avatarHue: null,
        initialMessage: message,
      }),
    );
    await waitForProvider(`the ${provider} turn to end`, async () =>
      events.some((event) => event.type === "turn-completed" && event.agentId === agent.id),
    );
    const conversation = await runCauseEffect(agents.readConversation(agent.id));
    return {
      progress: events.filter(
        (event): event is Progress => event.type === "turn-progress" && event.agentId === agent.id,
      ),
      trace: conversation.messages.find((entry) => entry.trace)?.trace,
    };
  } finally {
    await runCauseEffect(agents.stop()).catch(() => {});
    database.close();
  }
}

try {
  const { progress, trace } = await runTurn("opencode", "run in parallel");
  const joined = show(progress.map(overTheWire));
  const local = show(progress);
  const olderHost = show(progress.map(asOlderHost));
  Object.assign(report, { local, olderHost });

  assert.deepEqual(joined, local, "A joined server shows the same as this computer.");
  assert.deepEqual(local.steps, [SLEEP, SLEEP, SLEEP, MEMORIES, REVIEW], "Each call has one line.");
  assert.deepEqual(local.mobileSteps, local.steps, "The phone lists the same steps.");
  assert.deepEqual(
    local.activity,
    [
      PENDING,
      "Running 2 steps…",
      "Running 3 steps…",
      "Running 4 steps…",
      "Running 3 steps…",
      "Running 2 steps…",
      SLEEP,
      REVIEW,
    ],
    "The activity line counts the open calls, then names the last one.",
  );
  assert.deepEqual(local.mobileActivity, local.activity, "The phone shows the same activity.");
  assert.ok(
    olderHost.activity.every((text) => !/\d/u.test(text)),
    "An event without the new fields shows its own text.",
  );
  assert.deepEqual(
    olderHost.steps,
    [PENDING, SLEEP, MEMORIES, REVIEW],
    "Without a call ID, equal lines join and a repeated event adds no line.",
  );

  const traced = trace?.steps.filter((step) => step.kind === "tool").map((step) => step.text);
  report.traced = traced;
  assert.deepEqual(traced, [SLEEP, SLEEP, SLEEP, MEMORIES], "The saved trace names the steps as the live list did.");

  for (const provider of PROVIDERS) {
    const beside = show((await runTurn(provider, "run beside a server")).progress);
    report[`${provider}BesideBackgroundCommand`] = beside;
    assert.deepEqual(
      beside.activity,
      ["npm run dev", "git", "python3"]
        .map((command) => `Running the ${command.split(" ")[0]} command…`)
        .flatMap((text, index) => (index === 0 ? [text] : [text, REVIEW])),
      `${provider}: a command in the background does not count with a later command.`,
    );
  }
  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.exitCode = 1;
} finally {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

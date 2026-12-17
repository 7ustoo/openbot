import { type ChildProcess, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { sourceText } from "@openbot/i18n/source";
import { ChannelImages } from "../src/backend/channel-images";
import { ChannelRoutineScheduler } from "../src/backend/channel-routine-scheduler";
import { ChannelRoutineStore } from "../src/backend/channel-routine-store";
import { ChannelService } from "../src/backend/channel-service";
import { WorkflowStore } from "../src/backend/workflows/workflow-store";
import { WorkflowTriggers, workflowScheduleDueAt } from "../src/backend/workflows/workflow-triggers";
import { routineTestThreads } from "./routine-test-threads";
const OUTPUT_BYTES = 256 * 1024;
      hooks: {
        emit: () => {},
        ownsRoutine: () => true,
        hasRoutine: () => true,
        requireKnownAgent: () => {},
        isSideThread: () => false,
      },
        routineThread: routineTestThreads(store, mailbox, conversation),
        waitThread: () => null,
        queueHold: () => null,
        routineDeleted: () => Effect.void,
        checkScriptSkips: () => Effect.succeed(false),
        forkRun: (run) => {
          Effect.runFork(run);
        },
    .taskRoutineDeliveries(fixture.agentId)
    .filter((message) => message.sender.kind === "routine" && message.sender.routineId === routine.id).length;
    skipped && mutation !== "skip" ? 0 : 1,
  if (mutation === "skip") {
    const [run] = fixture.runs.listRuns(fixture.agentId, saved.changed.id, 50, true);
    assert.equal(run?.status, "cancelled");
    assert.equal(run.deliveryId, null);
    assert.equal(run.missed?.count, 1);
    assert.equal(run.error, sourceText("status.agent.routineSkippedUsageLimit"));
  }
        .taskRoutineDeliveries(fixture.agentId)
        .filter((message) => message.sender.kind === "routine" && message.sender.routineId === saved.changed.id)[0]
        ?.text,
async function clockCorrection(): Promise<void> {
  const root = await newRoot();
  const start = new Date("2026-09-11T00:00:00Z");
  const input = {
    name: "Hourly",
    instruction: "Report the time.",
    active: true,
    timezone: "UTC",
    schedule: { kind: "hourly", minute: 1 },
    missedPolicy: "skip",
  } as const;
  const first = await openFixture(root);
  const routine = first.runs.create({ ...input, agentId: first.agentId }, start);
  first.scheduler.skipMissed(new Date("2026-09-11T15:00:00Z"));
  const history = first.runs.listRuns(first.agentId, routine.id, 50, true);
  assert.equal(history[0]?.missed?.count, 15);
  first.close();
  const fixture = await openFixture(root);
  try {
    const { runs, agentId, scheduler } = fixture;
    scheduler.skipMissed(start);
    const other = runs.create(
      { ...input, agentId, name: "Another routine", schedule: { kind: "hourly", minute: 2 } },
      start,
    );
    const now = new Date("2026-09-11T00:02:00Z");
    await runCauseEffect(scheduler.processDue(now));
    assert.deepEqual(fixture.errors, []);
    assert.deepEqual(runs.listRuns(agentId, routine.id, 50, true), history);
    assert.equal(runs.get(agentId, routine.id)?.trigger.nextRunAt, "2026-09-11T01:01:00.000Z");
    assert.equal(deliveryCount(fixture, other), 1);
    await runCauseEffect(scheduler.processDue(new Date("2026-09-11T01:01:00Z")));
    assert.equal(deliveryCount(fixture, routine), 1);
    scheduler.skipMissed(start);
    await runCauseEffect(scheduler.processDue(new Date("2026-09-11T01:01:00Z")));
    assert.equal(deliveryCount(fixture, routine), 1);
    assert.equal(runs.get(agentId, routine.id)?.trigger.nextRunAt, "2026-09-11T02:01:00.000Z");
    assert.deepEqual(fixture.errors, []);
  } finally {
    fixture.close();
  }
}

async function reactivatedOnce(): Promise<void> {
  const fixture = await openFixture(await newRoot());
  try {
    const { runs, agentId, scheduler } = fixture;
    const { first } = seed(fixture, "once", "unchanged");
    const due = new Date(first.trigger.nextRunAt);
    await runCauseEffect(scheduler.processDue(due));
    const saved = runs.listRuns(agentId, first.id);
    assert.equal(saved.length, 1);
    const enabled = runs.update({ agentId, routineId: first.id, active: true }, new Date(due.getTime() - 60_000));
    assert.equal(enabled.trigger.id, first.trigger.id);
    await runCauseEffect(scheduler.processDue(due));
    assert.equal(runs.get(agentId, first.id)?.active, false);
    assert.deepEqual(runs.listRuns(agentId, first.id), saved);
    assert.equal(deliveryCount(fixture, first), 1);
    assert.deepEqual(fixture.errors, []);
  } finally {
    fixture.close();
  }
}

async function groupedSkips(missedPolicy: "skip" | "run-once"): Promise<void> {
  const fixture = await openFixture(await newRoot());
  try {
    const { runs, agentId, scheduler, limited } = fixture;
    const start = new Date("2026-09-11T00:00:00Z");
    const at = (hour: number) => new Date(start.getTime() + hour * 3_600_000 + 60_000);
    const routine = runs.create(
      {
        agentId,
        name: "Limited",
        instruction: "Confirm the scheduled run.",
        active: true,
        timezone: "UTC",
        schedule: { kind: "hourly", minute: 1 },
        limitPolicy: "skip",
        missedPolicy,
      },
      start,
    );
    limited.add(agentId);
    for (const hour of [0, 1, 2, 3]) await runCauseEffect(scheduler.processDue(at(hour)));
    const history = runs.listRuns(agentId, routine.id, 50, true);
    assert.equal(history[0]?.missed?.count, 4);
    scheduler.skipMissed(start);
    for (const hour of [0, 1, 2, 3]) {
      await runCauseEffect(scheduler.processDue(at(hour)));
      assert.equal(runs.get(agentId, routine.id)?.trigger.nextRunAt, at(hour + 1).toISOString());
      assert.deepEqual(runs.listRuns(agentId, routine.id, 50, true), history);
    }
    limited.clear();
    await runCauseEffect(scheduler.processDue(at(4)));
    assert.equal(deliveryCount(fixture, routine), 1);
    const [active] = runs.listRuns(agentId, routine.id);
    assert.ok(active);
    runs.updateRunStatus(active.id, "succeeded");
    scheduler.skipMissed(start);
    await runCauseEffect(scheduler.processDue(at(1)));
    assert.equal(deliveryCount(fixture, routine), 2);
    if (missedPolicy === "run-once") {
      const current = runs.activeRuns(agentId, routine.id);
      assert.equal(current.length, 1);
      assert.ok(current[0]);
      runs.updateRunStatus(current[0].id, "succeeded");
      scheduler.skipMissed(at(3));
    } else await runCauseEffect(scheduler.processDue(at(2)));
    const skips = runs.listRuns(agentId, routine.id, 50, true).filter((run) => run.missed);
    assert.deepEqual(skips, history);
    assert.equal(runs.get(agentId, routine.id)?.trigger.nextRunAt, at(3).toISOString());
    if (missedPolicy === "run-once") {
      await runCauseEffect(scheduler.processDue(at(3)));
      assert.equal(deliveryCount(fixture, routine), 3);
    }
    assert.deepEqual(fixture.errors, []);
  } finally {
    fixture.close();
  }
}

async function failedRunWrite(boundary: "insert" | "advance"): Promise<void> {
  const fixture = await openFixture(await newRoot());
  try {
    const saved = seed(fixture, "cron", "unchanged");
    const operation =
      boundary === "insert"
        ? "BEFORE INSERT ON projection_routine_runs WHEN NEW.routine_name = 'First'"
        : "BEFORE UPDATE OF active ON projection_agent_routines WHEN OLD.name = 'First'";
    fixture.database.connection.exec(
      `CREATE TEMP TRIGGER reject_first ${operation} BEGIN SELECT RAISE(ABORT, 'The fixture rejected one run.'); END`,
    );
    await runCauseEffect(fixture.scheduler.processDue(saved.now));
    assert.deepEqual(fixture.errors, ["routine_scheduler_failed"]);
    assert.equal(runCount(fixture, saved.first), 0);
    assert.equal(deliveryCount(fixture, saved.changed), 1);
    assert.equal(deliveryCount(fixture, saved.last), 1);
    fixture.database.connection.exec("DROP TRIGGER reject_first");
    await runCauseEffect(fixture.scheduler.processDue(saved.now));
    for (const routine of [saved.first, saved.changed, saved.last]) assert.equal(deliveryCount(fixture, routine), 1);
  } finally {
    fixture.close();
  }
}

async function blockedDelivery(recovery: boolean): Promise<void> {
  const root = await newRoot();
  const now = Math.floor(Date.now() / 60_000) * 60_000;
  const at = (before: number) => new Date(now - before * 60_000);
  const input = {
    name: "Slow delivery",
    instruction: "Confirm the scheduled run.",
    active: true,
    timezone: "UTC",
    schedule: { kind: "hourly", minute: at(4).getUTCMinutes() },
  } as const;
  if (recovery) {
    const previous = await openFixture(root);
    try {
      const routine = previous.runs.create({ ...input, agentId: previous.agentId }, at(5));
      assert.ok(previous.runs.recordDue(routine, at(4), null));
    } finally {
      previous.close();
    }
  }
  const fixture = await openFixture(root);
  const { database, mailbox, agentId, store, scheduler, runs, errors } = fixture;
  const other = await runCauseEffect(
    store.createAgent({ name: "Other", description: "Second owner", avatarSeed: "second", avatarHue: null }),
  );
  const channels = new ChannelService(database, mailbox, new ChannelImages(join(root, "images")), {
    agents: () => store.list(),
    generate: () => Effect.die(new Error("No routing model runs in this test.")),
    schedule: () => {},
    interrupt: () => Effect.void,
    busy: () => false,
    changed: () => {},
    error: () => errors.push("channel"),
  });
  const channelId = randomUUID();
  const channelStates: string[] = [];
  const channelRuns = new ChannelRoutineStore(database);
  const webhookIssues: Effect.Effect<void>[] = [];
  const channelScheduler = new ChannelRoutineScheduler({
    channels,
    hooks: {
      changed: (id) => {
        for (const routine of channelRuns.list(id)) {
          const [latest] = channelRuns.listRuns(id, routine.id);
          if (latest) channelStates.push(latest.status);
        }
      },
      emitError: (code) => errors.push(code),
      excludedChannels: () => new Set(),
      usageLimited: () => false,
      forkRun: (run) => {
        webhookIssues.push(run);
      },
    },
  });
  const workflows = new WorkflowStore({ database, nextDueAt: workflowScheduleDueAt(() => "UTC") });
  const starts: string[] = [];
  const workflowStarted = Deferred.makeUnsafe<void>();
  const triggers = new WorkflowTriggers({
    store: workflows,
    timezone: () => "UTC",
    start: ({ claim }) =>
      Effect.gen(function* () {
        const scheduledFor = claim();
        if (!scheduledFor) return;
        starts.push(scheduledFor);
        yield* Deferred.succeed(workflowStarted, undefined);
      }),
    changed: () => {},
  });
  const jobs: Promise<void>[] = [];
  const fork = (job: Effect.Effect<void>) => {
    jobs.push(Effect.runPromise(job));
  };
  const timer = new RoutineTimer(
    () => [scheduler, channelScheduler, triggers],
    () => true,
    (code) => errors.push(code),
    fork,
  );
  const release = Deferred.makeUnsafe<void>();
  const entered = Deferred.makeUnsafe<void>();
  const secondPass = Deferred.makeUnsafe<void>();
  let insertedId: string | undefined;
  const original = mailbox.enqueue;
  try {
    await runCauseEffect(
      channels.command(
        {
          type: "save",
          operationId: randomUUID(),
          channelId,
          draft: {
            name: "Scheduled checks",
            title: "Check the schedule",
            instructions: "",
            members: [{ agentId: other.id }],
            leadAgentId: other.id,
          },
        },
        { id: "owner", name: "Owner" },
      ),
    );
    const first = recovery ? runs.list(agentId)[0] : runs.create({ ...input, agentId }, at(5));
    assert.ok(first);
    const later = runs.create(
      { ...input, agentId: other.id, name: "Independent", schedule: schedule("once", at(3)) },
      at(5),
    );
    const channel = channelRuns.create({ ...input, channelId, schedule: schedule("once", at(2)) }, at(5));
    workflows.create(
      {
        title: "Independent workflow",
        graph: {
          nodes: [
            {
              id: "start",
              kind: "trigger",
              at: { x: 0, y: 0 },
              fields: { trigger: "schedule" },
              schedule: schedule("once", at(1)),
            },
            { id: "end", kind: "output", at: { x: 300, y: 0 }, fields: { target: "notify" } },
          ],
          edges: [{ id: "edge", from: "start", to: "end", type: "text" }],
          strokes: [],
        },
      },
      at(5),
    );
    let attempts = 0;
    mailbox.enqueue = Effect.fn("RoutineDueFixture.holdDelivery")(function* (input: Parameters<typeof original>[0]) {
      if (input.sender.kind === "routine" && input.sender.routineId === first.id) {
        attempts += 1;
        yield* Deferred.succeed(entered, undefined);
        yield* Deferred.await(release);
      }
      const receipt = yield* original.call(mailbox, input);
      if (input.sender.kind === "routine" && input.sender.routineId === insertedId)
        yield* Deferred.succeed(secondPass, undefined);
      return receipt;
    });
    if (recovery) {
      await within(runCauseEffect(scheduler.resumePendingRuns(fork)), "start recovery");
      await within(runCauseEffect(scheduler.resumePendingRuns(fork)), "repeat recovery");
    }
    timer.arm();
    await within(Effect.runPromise(Deferred.await(entered)), "blocked delivery");
    await within(Effect.runPromise(Deferred.await(workflowStarted)), "workflow start");
    await within(Promise.all(jobs.slice(1)), "independent deliveries");
    assert.deepEqual(errors, []);
    assert.equal(runs.listRuns(other.id, later.id).filter((run) => run.deliveryId).length, 1);
    assert.equal(channels.store.tasks(channelId).length, 1);
    assert.ok(channelRuns.listRuns(channelId, channel.id)[0]?.requestMessageId);
    assert.deepEqual(starts, [at(1).toISOString()]);
    assert.equal(deliveryCount(fixture, first), 0);
    const next = new Date(at(4).getTime() + 3_600_000);
    assert.equal(timer.nextDueAt(), next.toISOString());
    const inserted = runs.create({ ...input, agentId, name: "Added later", schedule: schedule("once", at(1)) }, at(5));
    insertedId = inserted.id;
    timer.arm();
    await within(Effect.runPromise(Deferred.await(secondPass)), "second timer pass");
    assert.equal(deliveryCount(fixture, inserted), 1);
    assert.equal(deliveryCount(fixture, first), 0);
    await runCauseEffect(scheduler.processDue(next, () => true, fork));
    assert.equal(runs.listRuns(agentId, first.id).length, 1, "The pending delivery excludes another run.");
    await Effect.runPromise(Deferred.succeed(release, undefined));
    await within(Promise.all(jobs), "the first delivery");
    assert.equal(attempts, 1);
    assert.equal(deliveryCount(fixture, first), 1);
    assert.deepEqual(errors, []);
    if (!recovery) {
      const hook = channelScheduler.saveRecord(channelId, undefined, {
        name: "Webhook check",
        instruction: "Read the event.",
        active: true,
        timezone: "UTC",
        trigger: { kind: "webhook", eventType: null, filters: [], secretCiphertext: "sealed" },
      });
      const tasksBefore = channels.store.tasks(channelId).length;
      const received = await runCauseEffect(
        channelScheduler.receiveWebhook(channelId, hook.id, {
          deliveryId: "channel-webhook-1",
          eventType: "check",
          data: null,
          occurredAt: at(5).toISOString(),
          receivedAt: at(5).toISOString(),
        }),
      );
      assert.equal(received.kind, "started", "The channel webhook run was not stored.");
      assert.equal(channels.store.tasks(channelId).length, tasksBefore, "The request went out before the answer.");
      const [webhookIssue] = webhookIssues.splice(0);
      assert.ok(webhookIssue, "The channel request was not queued after the answer.");
      await Effect.runPromise(webhookIssue);
      assert.ok(channelRuns.listRuns(channelId, hook.id)[0]?.requestMessageId);
      assert.equal(channels.store.tasks(channelId).length, tasksBefore + 1, "The channel request did not go out.");
      const rejected = channelRuns.create({ ...input, channelId, schedule: schedule("once", at(1)) }, at(5));
      const requests: Effect.Effect<void>[] = [];
      await runCauseEffect(
        channelScheduler.processDue(
          at(0),
          () => true,
          (job) => requests.push(job),
        ),
      );
      const [issue] = requests;
      assert.ok(issue);
      assert.equal(channelRuns.listRuns(channelId, rejected.id)[0]?.status, "queued");
      database.connection.exec(
        `CREATE TEMP TRIGGER reject_request BEFORE INSERT ON projection_channel_messages
         BEGIN SELECT RAISE(ABORT, 'The fixture rejected the channel request.'); END`,
      );
      await Effect.runPromise(issue);
      assert.equal(channelRuns.listRuns(channelId, rejected.id)[0]?.status, "failed");
      assert.ok(channelStates.includes("failed"), "A client can see the failure after it read the queued run.");
      assert.deepEqual(errors, ["channel_routine_fire_failed"]);
    }
  } finally {
    timer.dispose();
    await Effect.runPromise(Deferred.succeed(release, undefined));
    await within(Promise.allSettled(jobs), "delivery cleanup");
    mailbox.enqueue = original;
    await Effect.runPromise(channels.stop());
    fixture.close();
  }
}

async function crashChild(root: string, kind: ScheduleKind): Promise<never> {
const cases: CaseResult[] = [];
  cases.push(row);
  await runCase("clock correction after a restart", clockCorrection);
  await runCase("a reactivated one-time trigger finishes at its recorded time", reactivatedOnce);
  await runCase("clock correction with grouped skips", () => groupedSkips("skip"));
  await runCase("one catch-up run after grouped skips", () => groupedSkips("run-once"));
  await runCase("a failed run write does not block later routines", () => failedRunWrite("insert"));
  await runCase("a failed trigger completion leaves the run ready to retry", () => failedRunWrite("advance"));
  await runCase("a blocked delivery allows another agent, a channel and a workflow to start", () =>
    blockedDelivery(false),
  );
  await runCase("a blocked recovery allows new work after a restart", () => blockedDelivery(true));
  for (const child of children) child.kill("SIGKILL");
  for (const root of ownedRoots) await rm(root, { recursive: true, force: true });
  const passed = cases.length === CASES.length + 10 && cases.every((row) => row.passed);
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, "report.json"), `${safe(JSON.stringify({ passed, cases }, null, 2))}\n`);
  process.stdout.write(`${passed ? "PASS" : "FAIL"}: report in ${join(OUT, "report.json")}\n`);
  if (!passed) process.exitCode = 1;

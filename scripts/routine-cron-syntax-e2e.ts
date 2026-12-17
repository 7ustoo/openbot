import { routineTestThreads } from "./routine-test-threads";
const RELEASED_NEXT_RUN: Record<string, string> = {
  "*/10/garbage * * * *": "2035-01-01T00:20:00.000Z",
  ",10 * * * *": "2035-01-01T01:00:00.000Z",
  "/10 * * * *": "2035-01-01T01:00:00.000Z",
  "-10/10 * * * *": "2035-01-01T01:00:00.000Z",
  "0-/10 * * * *": "2035-01-01T01:00:00.000Z",
  "0x5 * * * *": "2035-01-01T01:05:00.000Z",
  "1e1 * * * *": "2035-01-01T01:10:00.000Z",
  "+5 * * * *": "2035-01-01T01:05:00.000Z",
  "5.0 * * * *": "2035-01-01T01:05:00.000Z",
  "0-0x32/10 * * * *": "2035-01-01T00:20:00.000Z",
  "*/1e1 * * * *": "2035-01-01T00:20:00.000Z",
  "0,+10 * * * *": "2035-01-01T01:00:00.000Z",
  "0 1.0 * * *": "2035-01-01T01:00:00.000Z",
};
const INVALID = Object.keys(RELEASED_NEXT_RUN);
const VALID = ["*/10 * * * *", "0,10 * * * *", "0-50/10 * * * *", "00-50/010 * * * *"];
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
    .filter((entry) => entry.sender.kind === "routine" && entry.sender.routineId === routine.id);
    fixture.mailbox
      .taskRoutineDeliveries(fixture.agentId)
      .filter((entry) => entry.sender.kind === "routine" && entry.sender.routineId === routine.id).length,
  const expectedNext = RELEASED_NEXT_RUN[expression];
  assert.ok(expectedNext, "Each released stored case needs its next run.");
  await delivery(fixture, row, edited, expectedNext);

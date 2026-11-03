// Each save must fail. The value is the next run that the released parser reads after the 00:10 run.
// `Number` reads hex, exponent, sign and fraction forms, so a stored row with them still runs.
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
// Leading zeros are plain decimal digits, so saves keep them.
const VALID = ["*/10 * * * *", "0,10 * * * *", "0-50/10 * * * *", "00-50/010 * * * *"];
      hooks: { emit: () => {}, ownsRoutine: () => true, hasRoutine: () => true, requireKnownAgent: () => {} },
        routineThread: () => null,
        routineDeleted: () => Effect.void,
  const expectedNext = RELEASED_NEXT_RUN[expression];
  assert.ok(expectedNext, "Each released stored case needs its next run.");
  await delivery(fixture, row, edited, expectedNext);

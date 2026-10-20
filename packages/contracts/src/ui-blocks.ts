/**
 * The answer the host gives itself when nobody answers first, such as the Start button of the plan
 * card that `acknowledge_request` shows. Only the host sets it; an agent cannot.
 */
export interface UiBlockAutoAnswer {
  /** One of the block's actions. */
  actionId: string;
  /** ISO time. The host answers at this time. */
  at: string;
  /** The host gave the answer: nobody answered before `at`. */
  done?: boolean;
}

  /** Not on the `ui-blocks-v1` wire: a remote client shows the block without the countdown. */
  autoAnswer?: UiBlockAutoAnswer;
function readAutoAnswer(spec: UiBlockSpec, value: unknown): UiBlockAutoAnswer {
  const record = readRecord(value);
  const actionId = readId(record.actionId);
  check(actionsOf(spec).some((action) => action.id === actionId));
  const at = readString(record.at, UI_BLOCK_LIMITS.timestamp);
  check(Number.isFinite(Date.parse(at)));
  const autoAnswer: UiBlockAutoAnswer = { actionId, at };
  const done = readOptionalBoolean(record.done);
  if (done !== undefined) autoAnswer.done = done;
  return autoAnswer;
}

  if (record.autoAnswer !== undefined) state.autoAnswer = readAutoAnswer(spec, record.autoAnswer);

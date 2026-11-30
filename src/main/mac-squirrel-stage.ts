import { Effect, Schema } from "effect";
type SquirrelUpdater = Pick<AutoUpdater, "checkForUpdates" | "once" | "removeListener">;
class SquirrelStageFailed extends Schema.TaggedError<SquirrelStageFailed>()("SquirrelStageFailed", {
  message: Schema.String,
}) {}
const SQUIRREL_STAGE_TIMEOUT_MS = 240_000;
    const fail = (message: string) => {
      removeListeners();
      resume(Effect.fail(new SquirrelStageFailed({ message })));
    };
    const notStaged = () => fail("Squirrel found no update to stage.");
    const failed = (error: Error) => fail(error.message);
    const deadline = setTimeout(() => fail(`Squirrel did not stage the update within ${timeoutMs} ms.`), timeoutMs);
    try {
      nativeUpdater.checkForUpdates();
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error));
    }

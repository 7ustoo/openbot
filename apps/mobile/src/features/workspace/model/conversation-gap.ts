import type { ConversationPage } from "@openbot/contracts/ipc";
import { ConnectionUnavailableError, isConnectionStop } from "./connection-waits";

const GAP_TIME_LIMIT_MS = 3_000;

export type ReadGapPage = (cursor: string) => Promise<ConversationPage | null>;

function connectionEnded(error: unknown): boolean {
  return error instanceof ConnectionUnavailableError || (error instanceof Error && isConnectionStop(error));
}

export function gapPageReader(
  read: (cursor: string) => Promise<ConversationPage>,
  timeLimit: () => Promise<void> = () => new Promise((resolve) => setTimeout(resolve, GAP_TIME_LIMIT_MS)),
): ReadGapPage {
  let expiry: Promise<null> | undefined;
  let gaveUp = false;
  return async (cursor) => {
    if (gaveUp) return null;
    expiry ??= timeLimit().then(() => null);
    const page = await Promise.race([
      read(cursor).catch((error: unknown) => {
        if (connectionEnded(error)) throw error;
        return null;
      }),
      expiry,
    ]);
    gaveUp = page === null;
    return page;
  };
}

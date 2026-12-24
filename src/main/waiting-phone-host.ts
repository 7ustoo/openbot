import type { HostStatus, ServerSummary } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import type { RemoteWorkflowError } from "./remote-service-effects";

const MINUTE_MS = 60_000;
const CHECK_DELAYS_MS = [MINUTE_MS, 5 * MINUTE_MS, 15 * MINUTE_MS, 60 * MINUTE_MS, 120 * MINUTE_MS] as const;

type AccountServer = Pick<ServerSummary, "kind">;

interface WaitingPhoneHostOptions {
  accountId: () => string | null;
  host: {
    getStatus(): Pick<HostStatus, "configured" | "phase">;
    publishFirstTime(): Effect.Effect<unknown, RemoteWorkflowError>;
  };
  savedServers: () => readonly AccountServer[];
  refreshServers: () => Effect.Effect<readonly AccountServer[], RemoteWorkflowError>;
  hasPhone: () => Effect.Effect<boolean, RemoteWorkflowError>;
  announce: () => void;
  now?: () => number;
}

export class WaitingPhoneHost {
  readonly #options: WaitingPhoneHostOptions;
  readonly #now: () => number;
  #accountId: string | null = null;
  #checks = 0;
  #nextCheckAt = 0;
  #unannouncedAccountId: string | null = null;

  constructor(options: WaitingPhoneHostOptions) {
    this.#options = options;
    this.#now = options.now ?? Date.now;
  }

  signedOut(): void {
    this.#accountId = null;
    this.#unannouncedAccountId = null;
  }

  readonly check = Effect.fn("WaitingPhoneHost.check")(function* (
    this: WaitingPhoneHost,
  ): Effect.fn.Return<void, RemoteWorkflowError> {
    const accountId = this.#options.accountId();
    this.announceWhenOnline();
    if (!accountId || this.#options.host.getStatus().configured || hasRemoteServer(this.#options.savedServers()))
      return;
    if (!this.#isDue(accountId)) return;
    if (!(yield* this.#options.hasPhone())) return;
    if (hasRemoteServer(yield* this.#options.refreshServers())) return;
    if (accountId !== this.#options.accountId() || this.#options.host.getStatus().configured) return;
    yield* this.#options.host.publishFirstTime();
    if (!this.#options.host.getStatus().configured) return;
    this.#unannouncedAccountId = accountId;
    this.announceWhenOnline();
  }).bind(this);

  announceWhenOnline(): void {
    if (this.#unannouncedAccountId === null || this.#unannouncedAccountId !== this.#options.accountId()) return;
    if (this.#options.host.getStatus().phase !== "online") return;
    this.#unannouncedAccountId = null;
    this.#options.announce();
  }

  #isDue(accountId: string): boolean {
    if (accountId !== this.#accountId) {
      this.#accountId = accountId;
      this.#checks = 0;
      this.#nextCheckAt = 0;
    }
    const now = this.#now();
    if (now < this.#nextCheckAt) return false;
    this.#nextCheckAt = now + (CHECK_DELAYS_MS[Math.min(this.#checks, CHECK_DELAYS_MS.length - 1)] ?? 0);
    this.#checks += 1;
    return true;
  }
}

function hasRemoteServer(servers: readonly AccountServer[]): boolean {
  return servers.some((server) => server.kind === "remote");
}

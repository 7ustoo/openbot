import { createSocket } from "node:dgram";
import { networkInterfaces } from "node:os";
import { Effect } from "effect";

interface LocalNetwork {
  readonly outgoing: string | null;
  readonly addresses: ReadonlySet<string>;
  readonly tunnels: ReadonlySet<string>;
}

const NO_HARDWARE_ADDRESS = "00:00:00:00:00:00";
const ROUTE_PROBE_ADDRESS = "203.0.113.1";
const ROUTE_PROBE_PORT = 443;

const outgoingAddress = Effect.callback<string | null>((resume) => {
  const socket = createSocket("udp4");
  let finished = false;
  const finish = (address: string | null) => {
    if (finished) return;
    finished = true;
    socket.close();
    resume(Effect.succeed(address));
  };
  socket.on("error", () => finish(null));
  socket.connect(ROUTE_PROBE_PORT, ROUTE_PROBE_ADDRESS, (error?: Error) =>
    finish(error ? null : socket.address().address),
  );
});

const readLocalNetwork = Effect.gen(function* () {
  const listed = yield* Effect.sync(() =>
    Object.values(networkInterfaces())
      .flatMap((entries) => entries ?? [])
      .filter((entry) => entry.family === "IPv4" && !entry.internal),
  );
  return {
    outgoing: process.platform === "win32" ? null : yield* outgoingAddress,
    addresses: new Set(listed.map((entry) => entry.address)),
    tunnels: new Set(listed.filter((entry) => entry.mac === NO_HARDWARE_ADDRESS).map((entry) => entry.address)),
  } satisfies LocalNetwork;
}).pipe(Effect.catchCause(() => Effect.succeed(null)));

function endsConnections(before: LocalNetwork, now: LocalNetwork): boolean {
  if (now.addresses.size === 0) return false;
  if (before.outgoing === null)
    return now.outgoing === null && [...before.addresses].some((address) => !now.addresses.has(address));
  if (now.outgoing === null || now.outgoing === before.outgoing) return false;
  return !now.addresses.has(before.outgoing) || before.tunnels.has(before.outgoing) || now.tunnels.has(now.outgoing);
}

export class SessionConnection {
  #network: LocalNetwork | null = null;

  opened(): void {
    if (this.#network === null) this.answered();
  }

  answered(): void {
    Effect.runFork(
      Effect.map(readLocalNetwork, (network) => {
        if (network) this.#network = network;
      }),
    );
  }

  readonly lost = Effect.fn("SessionConnection.lost")(function* (this: SessionConnection) {
    if (this.#network === null) return false;
    const now = yield* readLocalNetwork;
    return this.#network !== null && now !== null && endsConnections(this.#network, now);
  }).bind(this);
}

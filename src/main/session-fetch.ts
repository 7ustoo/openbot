import { createOpenBotLogger } from "@openbot/logging";
import { Effect } from "effect";
import { net, session } from "electron";
import { hostAddresses, isPublicAddress, systemAddressLookup } from "../backend/network-address";

const logger = createOpenBotLogger("session-fetch");

export async function sessionFetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  try {
    return await net.fetch(input instanceof URL ? input.href : input, {
      ...init,
      credentials: "omit",
      cache: "no-store",
    });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const code = /^net::(ERR_[A-Z0-9_]+)$/u.exec(error.message)?.[1];
    if (code === undefined) throw error;
    throw new TypeError("fetch failed", { cause: Object.assign(error, { code }) });
  }
}

const MANUAL_REDIRECT_REFUSAL = "Redirect was cancelled";

const UNDELIVERED_STATUSES = new Set([403, 407, 502, 503, 504]);

const ADDRESS_LOOKUP_TIMEOUT_MS = 500;

const PROXY_LOOKUP_TIMEOUT_MS = 1_000;

const DIRECT_ANSWER_TIMEOUT_MS = 1_000;

export function resolveSessionProxy(url: string): Effect.Effect<string> {
  return Effect.tryPromise(() => session.defaultSession.resolveProxy(url)).pipe(
    Effect.tapError(() =>
      Effect.sync(() => logger.warn("OpenBot could not read the proxy settings. It connects directly.")),
    ),
    Effect.orElseSucceed(() => "DIRECT"),
  );
}

const connectsDirectly = Effect.fn("ModelServerFetch.connectsDirectly")(function* (url: string) {
  const addresses = yield* hostAddresses(new URL(url), systemAddressLookup).pipe(
    Effect.timeout(ADDRESS_LOOKUP_TIMEOUT_MS),
    Effect.catch(() => Effect.succeed<readonly string[]>([])),
  );
  if (addresses.length > 0 && !addresses.some(isPublicAddress)) return true;
  const rules = yield* resolveSessionProxy(url).pipe(
    Effect.timeoutOrElse({ duration: PROXY_LOOKUP_TIMEOUT_MS, orElse: () => Effect.succeed("DIRECT") }),
  );
  return rules === "DIRECT";
});

async function fetchBeforeDeadline(url: string, init: RequestInit): Promise<Response> {
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), DIRECT_ANSWER_TIMEOUT_MS);
  try {
    const signal = init.signal ? AbortSignal.any([init.signal, deadline.signal]) : deadline.signal;
    return await fetch(url, { ...init, signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function modelServerFetch(url: string, init: RequestInit): Promise<Response> {
  if (await Effect.runPromise(connectsDirectly(url))) return await fetch(url, init);
  let proxied: Response;
  try {
    proxied = await sessionFetch(url, init);
  } catch (error) {
    if (init.redirect === "manual" && error instanceof Error && error.message === MANUAL_REDIRECT_REFUSAL) {
      return new Response(null, { status: 302 });
    }
    return await fetch(url, init);
  }
  if (!UNDELIVERED_STATUSES.has(proxied.status)) return proxied;
  try {
    const direct = await fetchBeforeDeadline(url, init);
    await proxied.body?.cancel().catch(() => undefined);
    return direct;
  } catch {
    return proxied;
  }
}

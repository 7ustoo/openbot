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

const PROXY_ANSWER_TIMEOUT_MS = 5_000;

export function resolveSessionProxy(url: string): Effect.Effect<string> {
  return Effect.tryPromise(() => session.defaultSession.resolveProxy(url)).pipe(
    Effect.tapError(() =>
      Effect.sync(() => logger.warn("OpenBot could not read the proxy settings. It connects directly.")),
    ),
    Effect.orElseSucceed(() => "DIRECT"),
  );
}

type ModelServerRoute = "direct" | "proxy" | "unknown";

const modelServerRoute = Effect.fn("ModelServerFetch.route")(function* (
  url: string,
): Effect.fn.Return<ModelServerRoute> {
  const addresses = yield* hostAddresses(new URL(url), systemAddressLookup).pipe(
    Effect.timeout(ADDRESS_LOOKUP_TIMEOUT_MS),
    Effect.catch(() => Effect.succeed<readonly string[]>([])),
  );
  if (addresses.length > 0 && !addresses.some(isPublicAddress)) return "direct";
  return yield* resolveSessionProxy(url).pipe(
    Effect.map((rules): ModelServerRoute => (rules === "DIRECT" ? "direct" : "proxy")),
    Effect.timeoutOrElse({
      duration: PROXY_LOOKUP_TIMEOUT_MS,
      orElse: () => Effect.succeed<ModelServerRoute>("unknown"),
    }),
  );
});

async function answerWithin(
  timeoutMs: number,
  fetcher: typeof sessionFetch,
  url: string,
  init: RequestInit,
): Promise<Response> {
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), timeoutMs);
  try {
    const signal = init.signal ? AbortSignal.any([init.signal, deadline.signal]) : deadline.signal;
    return await fetcher(url, { ...init, signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchThroughProxy(url: string, init: RequestInit): Promise<Response> {
  let proxied: Response;
  try {
    proxied = await answerWithin(PROXY_ANSWER_TIMEOUT_MS, sessionFetch, url, init);
  } catch (error) {
    if (init.redirect === "manual" && error instanceof Error && error.message === MANUAL_REDIRECT_REFUSAL) {
      return new Response(null, { status: 302 });
    }
    return await fetch(url, init);
  }
  if (!UNDELIVERED_STATUSES.has(proxied.status)) return proxied;
  try {
    const direct = await answerWithin(DIRECT_ANSWER_TIMEOUT_MS, fetch, url, init);
    await proxied.body?.cancel().catch(() => undefined);
    return direct;
  } catch {
    return proxied;
  }
}

async function firstWorkingAnswer(direct: Promise<Response>, proxied: Promise<Response>): Promise<Response> {
  const working = (answer: Promise<Response>) =>
    answer.then((response) => (response.ok ? response : Promise.reject(new Error("The answer is not a success."))));
  return await Promise.any([working(direct), working(proxied)]).catch(() => proxied.catch(() => direct));
}

export async function modelServerFetch(url: string, init: RequestInit): Promise<Response> {
  const route = await Effect.runPromise(modelServerRoute(url));
  if (route === "direct") return await fetch(url, init);
  if (route === "proxy") return await fetchThroughProxy(url, init);
  return await firstWorkingAnswer(fetch(url, init), fetchThroughProxy(url, init));
}

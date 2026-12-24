import { Effect } from "effect";
import { net, session } from "electron";
import { hostAddresses, isPublicAddress, systemAddressLookup } from "../backend/network-address";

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

const UNDELIVERED_STATUSES = new Set([502, 503, 504]);

const ADDRESS_LOOKUP_TIMEOUT_MS = 1_000;

async function hasProxy(url: string): Promise<boolean> {
  const rules = await session.defaultSession.resolveProxy(url).catch(() => "DIRECT");
  return rules !== "DIRECT";
}

async function isOnLocalNetwork(url: string): Promise<boolean> {
  const addresses = await Effect.runPromise(
    hostAddresses(new URL(url), systemAddressLookup).pipe(
      Effect.timeout(ADDRESS_LOOKUP_TIMEOUT_MS),
      Effect.catch(() => Effect.succeed<readonly string[]>([])),
    ),
  );
  return addresses.length > 0 && !addresses.some(isPublicAddress);
}

export async function modelServerFetch(url: string, init: RequestInit): Promise<Response> {
  if (!(await hasProxy(url)) || (await isOnLocalNetwork(url))) return await fetch(url, init);
  let undelivered: Response | null = null;
  try {
    const response = await sessionFetch(url, init);
    if (!UNDELIVERED_STATUSES.has(response.status)) return response;
    undelivered = response;
  } catch (error) {
    if (init.redirect === "manual" && error instanceof Error && error.message === MANUAL_REDIRECT_REFUSAL) {
      return new Response(null, { status: 302 });
    }
  }
  try {
    const direct = await fetch(url, init);
    await undelivered?.body?.cancel().catch(() => undefined);
    return direct;
  } catch (error) {
    if (undelivered) return undelivered;
    throw error;
  }
}

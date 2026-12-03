import { net } from "electron";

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

const SESSION_REFUSED_HEADER = /^(?:content-length|cookie2|host|origin|referer|te|trailer|proxy-.*|sec-fetch-mode)$/u;

export async function modelServerFetch(url: string, init: RequestInit): Promise<Response> {
  const names = [...new Headers(init.headers).keys()];
  if (names.some((name) => SESSION_REFUSED_HEADER.test(name))) return await fetch(url, init);
  try {
    return await sessionFetch(url, init);
  } catch (error) {
    if (init.redirect === "manual" && error instanceof Error && error.message === MANUAL_REDIRECT_REFUSAL) {
      return new Response(null, { status: 302 });
    }
    throw error;
  }
}

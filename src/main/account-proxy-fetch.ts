import type { IncomingMessage } from "node:http";
import { request } from "node:https";
import { pipeline, Readable } from "node:stream";
import { session } from "electron";
import { HttpsProxyAgent } from "https-proxy-agent";
import { sessionFetch } from "./session-fetch";

const REDIRECTS = new Set([301, 302, 303, 307, 308]);

async function resolveAccountProxy(url: string, signal: AbortSignal): Promise<URL | null> {
  signal.throwIfAborted();
  const rules = await new Promise<string>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    void session.defaultSession
      .resolveProxy(url)
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", abort));
  });
  const match = /^(PROXY|HTTPS)\s+([^\s;/\\@?#]+)$/u.exec(rules.trim());
  if (!match) return null;
  return URL.parse(`${match[1] === "HTTPS" ? "https" : "http"}://${match[2]}`);
}

function accountResponse(response: IncomingMessage, method: string): Response {
  const status = response.statusCode ?? 0;
  const headers = new Headers();
  for (const [name, value] of Object.entries(response.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(name, item);
    } else if (value !== undefined) headers.set(name, value);
  }
  const empty = method === "HEAD" || status === 204 || status === 205 || status === 304;
  if (empty) response.resume();
  const body = empty ? null : Readable.toWeb(response);
  if (body && !(body instanceof ReadableStream)) throw new TypeError("fetch failed");
  return new Response(body, {
    status,
    headers,
    ...(response.statusMessage === undefined ? {} : { statusText: response.statusMessage }),
  });
}

function bodyByteLength(body: RequestInit["body"]): number | undefined {
  if (typeof body === "string") return Buffer.byteLength(body);
  return body instanceof ArrayBuffer || ArrayBuffer.isView(body) ? body.byteLength : undefined;
}

function sendThroughProxy(input: Request, proxy: URL, byteLength: number | undefined): Promise<Response | null> {
  return new Promise((resolve, reject) => {
    const { method, signal } = input;
    const agent = new HttpsProxyAgent(proxy, { signal, rejectUnauthorized: true });
    const headers = Object.fromEntries(input.headers);
    headers["accept-encoding"] = "identity";
    if (byteLength !== undefined) headers["content-length"] = String(byteLength);
    const outgoing = request(input.url, { agent, method, headers, signal, rejectUnauthorized: true });
    outgoing.on("error", reject);
    outgoing.once("proxyConnect", ({ statusCode }: { statusCode: number }) => {
      if (statusCode === 200) return;
      if (statusCode === 407) resolve(null);
      else reject(new Error("Proxy refused CONNECT"));
      outgoing.destroy();
    });
    outgoing.once("response", (response) => {
      try {
        resolve(accountResponse(response, method));
      } catch (error) {
        response.destroy();
        reject(error);
      }
    });
    outgoing.once("socket", () => {
      if (outgoing.destroyed) return;
      if (!input.body) {
        outgoing.end();
        return;
      }
      pipeline(Readable.from(input.body), outgoing, (error) => {
        if (error) reject(error);
      });
    });
  });
}

export function accountProxyFetch(apiUrl: string): typeof sessionFetch {
  return async (input, init) => {
    let url = new URL(input instanceof Request ? input.url : input);
    if (url.protocol !== "https:" || url.origin !== apiUrl) return sessionFetch(input, init);
    let options = init;
    for (let redirects = 0; ; redirects++) {
      const current = new Request(redirects === 0 ? input : url, options);
      const byteLength = bodyByteLength(options?.body);
      let response: Response | null;
      try {
        const proxy = await resolveAccountProxy(current.url, current.signal);
        response = proxy ? await sendThroughProxy(current, proxy, byteLength) : null;
      } catch (cause) {
        current.signal.throwIfAborted();
        throw new TypeError("fetch failed", { cause });
      }
      if (!response) return sessionFetch(current);
      const location = response.headers.get("location");
      if (!REDIRECTS.has(response.status) || current.redirect === "manual" || !location) return response;
      await response.body?.cancel();
      if (current.redirect === "error" || redirects >= 20) throw new TypeError("fetch failed");
      url = new URL(location, url);
      if (url.origin !== apiUrl) throw new TypeError("fetch failed");
      if (
        ((response.status === 301 || response.status === 302) && current.method === "POST") ||
        (response.status === 303 && current.method !== "HEAD")
      ) {
        const headers = new Headers(current.headers);
        for (const name of [
          "content-type",
          "content-length",
          "content-encoding",
          "content-language",
          "content-location",
        ])
          headers.delete(name);
        options = { ...options, method: "GET", headers, body: null, signal: current.signal };
      } else if (!current.body) {
        options = { ...options, method: current.method, headers: current.headers, signal: current.signal };
      } else if (options?.body == null || options.body instanceof ReadableStream) {
        throw new TypeError("fetch failed");
      }
    }
  };
}

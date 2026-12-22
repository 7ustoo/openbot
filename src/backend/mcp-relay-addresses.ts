import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type RequestListener, type Server } from "node:http";
import { Effect } from "effect";
import { type ProviderClientOperationError, providerCall } from "./provider-client-effects";

export interface McpRelayAddress {
  readonly url: string;
  readonly token: string;
  readonly reused: boolean;
  serve(listener: RequestListener): void;
  release(reusable: boolean): void;
}

export class McpRelayAddresses {
  #listening: Promise<{ server: Server; url: string }> | null = null;
  readonly #newest = new Map<string, { launch: string; token: string; idle: boolean }>();
  readonly #serving = new Map<string, RequestListener>();

  readonly claim = Effect.fn("McpRelayAddresses.claim")(function* (
    this: McpRelayAddresses,
    owner: string,
    launch: string,
  ): Effect.fn.Return<McpRelayAddress, ProviderClientOperationError> {
    this.#listening ??= this.#listen();
    const listening = this.#listening;
    const { url } = yield* providerCall(() => listening).pipe(
      Effect.tapError(() =>
        Effect.sync(() => {
          if (this.#listening === listening) this.#listening = null;
        }),
      ),
    );
    const last = this.#newest.get(owner);
    const reused = last?.idle === true && last.launch === launch;
    const claimed = { launch, token: reused ? last.token : randomBytes(32).toString("base64url"), idle: false };
    const { token } = claimed;
    this.#newest.set(owner, claimed);
    return {
      url,
      token,
      reused,
      serve: (listener) => {
        this.#serving.set(token, listener);
      },
      release: (reusable) => {
        this.#serving.delete(token);
        claimed.idle = reusable;
      },
    };
  });

  readonly close = Effect.fn("McpRelayAddresses.close")(function* (
    this: McpRelayAddresses,
  ): Effect.fn.Return<void, ProviderClientOperationError> {
    const listening = this.#listening;
    this.#listening = null;
    this.#newest.clear();
    this.#serving.clear();
    if (!listening) return;
    yield* providerCall(async () => {
      const { server } = await listening;
      const closed = new Promise<void>((resolve) => server.close(() => resolve()));
      server.closeAllConnections();
      await closed;
    });
  });

  async #listen(): Promise<{ server: Server; url: string }> {
    const server = createServer((request, response) => {
      const listener = this.#listenerFor(request.headers.authorization);
      if (listener) listener(request, response);
      else response.writeHead(401).end();
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", () => {
        server.off("error", reject);
        resolve();
      });
    });
    server.unref();
    const address = server.address();
    if (!address || typeof address === "string") {
      server.close();
      throw new Error("The MCP server relay has no port.");
    }
    return { server, url: `http://127.0.0.1:${address.port}/mcp` };
  }

  #listenerFor(authorization: string | undefined): RequestListener | null {
    const given = Buffer.from(authorization ?? "");
    for (const [token, listener] of this.#serving) {
      const expected = Buffer.from(`Bearer ${token}`);
      if (given.length === expected.length && timingSafeEqual(given, expected)) return listener;
    }
    return null;
  }
}

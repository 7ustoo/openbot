import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type RequestListener, type Server } from "node:http";
import type { JSONRPCRequest } from "@modelcontextprotocol/sdk/types.js";
import { Effect } from "effect";
import { type ProviderClientOperationError, providerCall } from "./provider-client-effects";

export interface McpToolListing {
  readonly client: JSONRPCRequest["params"];
  readonly digest: string;
}

type ListAgain = (client: McpToolListing["client"]) => Effect.Effect<string | null>;

export interface McpRelayAddress {
  readonly url: string;
  readonly token: string;
  readonly listing: McpToolListing | null;
  serve(listener: RequestListener): void;
  release(listing: McpToolListing | null): void;
}

export class McpRelayAddresses {
  #listening: Promise<{ server: Server; url: string }> | null = null;
  readonly #newest = new Map<string, { launch: string; token: string; idle: McpToolListing | null }>();
  readonly #serving = new Map<string, RequestListener>();

  readonly claim = Effect.fn("McpRelayAddresses.claim")(function* (
    this: McpRelayAddresses,
    owner: string,
    launch: string,
    listAgain: ListAgain,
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
    const listing = last?.launch === launch ? last.idle : null;
    let reused = false;
    if (last && listing) {
      last.idle = null;
      const digest = yield* listAgain(listing.client).pipe(
        Effect.onInterrupt(() =>
          Effect.sync(() => {
            last.idle = listing;
          }),
        ),
      );
      reused = digest === listing.digest;
    }
    const claimed: { launch: string; token: string; idle: McpToolListing | null } = {
      launch,
      token: last && reused ? last.token : randomBytes(32).toString("base64url"),
      idle: null,
    };
    const { token } = claimed;
    this.#newest.set(owner, claimed);
    return {
      url,
      token,
      listing: reused ? listing : null,
      serve: (listener) => {
        this.#serving.set(token, listener);
      },
      release: (latest) => {
        this.#serving.delete(token);
        claimed.idle = latest;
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

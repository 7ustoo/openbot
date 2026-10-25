import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
/**
 * The SDK transport classes declare their handlers and `sessionId` as `T | undefined`, which
 * `exactOptionalPropertyTypes` does not accept as a `Transport`. This one forwards to such a class.
 */
function asTransport(inner: {
  start(): Promise<void>;
  send: Transport["send"];
  close(): Promise<void>;
  onclose?: (() => void) | undefined;
  onerror?: ((error: Error) => void) | undefined;
  onmessage?: Transport["onmessage"] | undefined;
  setProtocolVersion?: ((version: string) => void) | undefined;
}): Transport {
  const transport: Transport = {
    start: () => {
      inner.onclose = () => transport.onclose?.();
      inner.onerror = (error) => transport.onerror?.(error);
      inner.onmessage = (message, extra) => transport.onmessage?.(message, extra);
      return inner.start();
    },
    send: (message, options) => inner.send(message, options),
    close: () => inner.close(),
    setProtocolVersion: (version) => inner.setProtocolVersion?.(version),
  };
  return transport;
}

/**
 * 2.1.4 names the calling session in `_meta`.
 */
async function whoami(session: LocalMcpSession, caller?: string): Promise<string> {
      asTransport(
        }),
      ),
    const result = await client.callTool({
      name: "whoami",
      arguments: {},
      ...(caller === undefined ? {} : { _meta: { "ai.opencode/sessionID": caller } }),
    });

  // Both chats in a turn at once: the session that OpenCode names gets the call.
  assert.equal(await whoami(first, "thread-second"), "thread-second", "The named session gets the call.");
  assert.equal(await whoami(second, "thread-first"), "thread-first", "The named session gets the call.");

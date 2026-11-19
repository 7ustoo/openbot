import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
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

async function whoami(session: LocalMcpSession, caller?: string): Promise<string> {
      asTransport(
        }),
      ),
    const result = await client.callTool({
      name: "whoami",
      arguments: {},
      ...(caller === undefined ? {} : { _meta: { "ai.opencode/sessionID": caller } }),
    });
function withToken(session: LocalMcpSession, token: string): LocalMcpSession {
  const server = session.servers[0];
  assert.ok(server);
  return { ...session, servers: [{ ...server, headers: [{ name: "Authorization", value: token }] }] };
}


  assert.equal(await whoami(first, "thread-second"), "thread-second", "The named session gets the call.");
  assert.equal(await whoami(second, "thread-first"), "thread-first", "The named session gets the call.");
  const slow = await open("thread-slow", "/agents/slow");
  const firstToken = authorization(slow);
  assert.equal(slow.dropped(Date.now(), 30_000), false, "A session request that just left has not given up.");
  assert.equal(slow.dropped(Date.now() - 31_000, 30_000), true, "A server not listed by the limit is given up.");
  const joiner = await open("thread-joiner", "/agents/slow");
  const secondToken = authorization(joiner);
  assert.notEqual(secondToken, firstToken, "A chat that joins a given-up server gets a new token.");
  assert.equal(slow.dropped(Date.now() - 31_000, 30_000), false, "Only the session that sent a token judges it.");
  assert.equal(joiner.dropped(Date.now() - 31_000, 30_000), true, "The joiner judges its own token.");
  const renewed = joiner.renew();
  const thirdToken = authorization(joiner);
  assert.equal(renewed, joiner.servers, "A renew changes the session's servers in place.");
  assert.notEqual(thirdToken, secondToken, "A renew of a given-up server makes a new token.");
  slow.renew();
  assert.equal(authorization(slow), thirdToken, "A renew gives each session of the folder the newest token.");
  turns.set("thread-slow", "turn-slow");
  for (const token of [firstToken, secondToken, thirdToken])
    assert.equal(await whoami(withToken(slow, token)), "thread-slow", "Each token of the folder reaches its sessions.");
  turns.set("thread-slow", null);
  slow.close();
  joiner.close();
  for (const token of [firstToken, secondToken, thirdToken])
    assert.ok(await refused(withToken(slow, token)), "All tokens end with the last session in the directory.");


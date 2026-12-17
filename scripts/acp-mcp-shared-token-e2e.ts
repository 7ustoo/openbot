import { connect } from "node:net";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import {
  type DynamicToolNamespace,
  LocalMcpBridge,
  type LocalMcpSession,
  type LocalMcpTrace,
} from "../src/backend/local-mcp-bridge";
  trace?: LocalMcpTrace;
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

async function untilTrue(condition: () => boolean): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (!condition()) {
    assert.ok(Date.now() < deadline, "The bridge did not reach the expected state.");
    await new Promise((done) => setImmediate(done));
  }
}


  assert.equal(await whoami(first, "thread-second"), "thread-second", "The named session gets the call.");
  assert.equal(await whoami(second, "thread-first"), "thread-first", "The named session gets the call.");
  assert.equal(authorization(third), authorization(first), "A new session after the last close gets the same token.");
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
  const back = await open("thread-back", "/agents/slow");
  assert.equal(authorization(back), thirdToken, "A directory that opens again gets its newest token.");
  assert.equal(await refused(withToken(back, firstToken)), true, "An older token stays refused after the reopen.");
  assert.equal(back.dropped(Date.now() - 31_000, 30_000), true, "A server not listed by the limit is given up.");
  back.close();
  const fresh = await open("thread-fresh", "/agents/slow");
  assert.notEqual(authorization(fresh), thirdToken, "A given-up directory gets a new token when it opens again.");
  fresh.close();

  const traced = await open("thread-traced", "/agents/traced");
  const tracedFrom = Date.now();
  const before = traced.trace(tracedFrom);
  turns.set("thread-traced", "turn-traced");
  assert.equal(await whoami(traced), "thread-traced", "The traced session gets its call.");
  turns.set("thread-traced", null);
  const url = traced.servers[0]?.url ?? "";
  assert.equal((await fetch(url, { method: "POST" })).status, 401, "A request without a token is refused.");
  assert.equal(
    (await fetch(url, { method: "POST", headers: { Authorization: "Bearer wrong" } })).status,
    401,
    "A request with a wrong token is refused.",
  );
  assert.equal(
    (await fetch(url, { method: "POST", headers: { Authorization: "Basic wrong" } })).status,
    401,
    "A request without a Bearer token is refused.",
  );
  const silent = connect(traced.trace(0).port ?? 0, "127.0.0.1");
  await untilTrue(() => traced.trace(tracedFrom).connectionsWithoutRequest === 1);
  silent.destroy();
  await untilTrue(() => traced.trace(tracedFrom).closedWithoutRequest === 1);
  const trace = traced.trace(tracedFrom);
  report.trace = trace;
  assert.equal(trace.connectionsWithoutRequest, 0, "A closed silent connection is no longer open.");
  const requests = trace.servers[0]?.requests ?? [];
  assert.ok(traced.trace(0).connections > 0, "The trace counts connections.");
  assert.equal(traced.trace(Date.now() + 1).connections, 0, "The trace counts no connection before its start.");
  for (const kind of ["refusedWithoutHeader", "refusedWrongToken", "refusedNotBearer"] as const)
    assert.equal(trace[kind] - before[kind], 1, `The trace counts one more ${kind} request.`);
  assert.equal(trace.servers[0]?.listed, false, "The trace shows that no tool list was asked for.");
  for (const expected of [/ POST initialize 200 in \d+ms$/, / POST tools\/call 200 in \d+ms$/])
    assert.ok(
      requests.some((request) => expected.test(request)),
      `The trace has a request like ${expected}: ${requests.join("; ")}`,
    );
  const serialized = JSON.stringify(trace);
  assert.ok(!serialized.includes(authorization(traced).slice(7)), "The trace does not contain the token.");
  traced.close();


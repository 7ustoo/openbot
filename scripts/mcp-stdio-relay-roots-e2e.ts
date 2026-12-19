import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { JSONRPCMessageSchema, LATEST_PROTOCOL_VERSION } from "@modelcontextprotocol/sdk/types.js";
import { Effect } from "effect";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { startStdioMcpRelay } from "../src/backend/mcp-stdio-relay";

const OUT = resolve(import.meta.dirname, "../.openbot-build/mcp-stdio-relay-roots-e2e");
const SERVER = `
const lines = require("node:readline").createInterface({ input: process.stdin });
const send = (body) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...body }) + "\\n");
let nextId = 0;
const calls = new Map();
lines.on("line", (line) => {
  const { id, method, params, result, error } = JSON.parse(line);
  if (method === "initialize") {
    send({ id, result: { protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: "roots", version: "1" } } });
  } else if (method === "tools/call") {
    calls.set(nextId, id);
    send({ id: nextId++, method: "roots/list" });
  } else if (calls.has(id)) {
    const text = JSON.stringify(error ? error.code : result.roots);
    send({ id: calls.get(id), result: { content: [{ type: "text", text }] } });
    calls.delete(id);
  }
});
`;

const workspaceRoots = [join(OUT, "My project #1"), join(OUT, "shared")];
const local = JSON.stringify(workspaceRoots.map((path) => ({ uri: pathToFileURL(path).href })));
const providerRoots = [{ uri: "file:///provider" }];
const report: { passed: boolean; checks: string[] } = { passed: false, checks: [] };

async function nextEvent(reader: ReadableStreamDefaultReader<Uint8Array>) {
  let buffer = "";
  const decoder = new TextDecoder();
  while (!buffer.includes("\n\n")) {
    const part = await reader.read();
    assert.ok(!part.done, "The stream ended before the reply");
    buffer += decoder.decode(part.value, { stream: true });
  }
  const data = buffer.split("\n").find((line) => line.startsWith("data:"));
  assert.ok(data);
  return JSONRPCMessageSchema.parse(JSON.parse(data.slice(5)));
}

async function scenario(supportsRoots: boolean) {
  const relay = await runCauseEffect(
    startStdioMcpRelay({
      command: process.execPath,
      args: ["-e", SERVER],
      env: {},
      cwd: process.cwd(),
      workspaceRoots,
    }),
  );
  const headers = new Headers({
    authorization: `Bearer ${relay.token}`,
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  });
  const post = (body: { id?: string | number; method?: string; params?: unknown; result?: unknown }) =>
    fetch(relay.url, {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", ...body }),
      signal: AbortSignal.timeout(5000),
    });
  const owned = async (expected: string) => {
    const answer = await Effect.runPromise(relay.callTool("folders", {}).pipe(Effect.timeout(5000)));
    assert.ok(answer && "result" in answer);
    assert.deepEqual(answer.result.content, [{ type: "text", text: expected }]);
  };
  const reply = async (reader: ReadableStreamDefaultReader<Uint8Array>) => {
    const request = await nextEvent(reader);
    assert.ok("method" in request && request.method === "roots/list" && "id" in request);
    assert.equal((await post({ id: request.id, result: { roots: providerRoots } })).status, 202);
  };
  try {
    const init = await post({
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: LATEST_PROTOCOL_VERSION,
        capabilities: supportsRoots ? { roots: {} } : {},
        clientInfo: { name: "provider", version: "1" },
      },
    });
    const sessionId = init.headers.get("mcp-session-id");
    assert.ok(sessionId);
    await init.text();
    headers.set("mcp-session-id", sessionId);
    assert.equal((await post({ method: "notifications/initialized" })).status, 202);
    await owned(local);
    report.checks.push("OpenBot call without GET");
    const call = await post({ id: 0, method: "tools/call", params: { name: "folders", arguments: {} } });
    const stream = call.body?.getReader();
    assert.ok(stream);
    if (supportsRoots) {
      await owned("-32601");
      report.checks.push("Overlapping calls do not disclose the workspace");
      await reply(stream);
    }
    const answer = await nextEvent(stream);
    assert.deepEqual(answer, {
      jsonrpc: "2.0",
      id: 0,
      result: { content: [{ type: "text", text: supportsRoots ? JSON.stringify(providerRoots) : "-32601" }] },
    });
    report.checks.push(supportsRoots ? "Provider replies on POST" : "Provider without roots");
    if (!supportsRoots) return;
    const events = await fetch(relay.url, { headers, signal: AbortSignal.timeout(5000) });
    assert.equal(events.status, 200);
    const reader = events.body?.getReader();
    assert.ok(reader);
    const [withEvents] = await Promise.all([
      post({ id: 2, method: "tools/call", params: { name: "folders", arguments: {} } }),
      reply(reader),
    ]);
    const providerStream = withEvents.body?.getReader();
    assert.ok(providerStream);
    assert.deepEqual(await nextEvent(providerStream), {
      jsonrpc: "2.0",
      id: 2,
      result: { content: [{ type: "text", text: JSON.stringify(providerRoots) }] },
    });
    report.checks.push("Provider call with GET");
    await Promise.all([owned(JSON.stringify(providerRoots)), reply(reader)]);
    report.checks.push("Provider replies on GET");
    const interrupted = owned(local);
    const unanswered = await nextEvent(reader);
    assert.ok("method" in unanswered && unanswered.method === "roots/list");
    await reader.cancel();
    await interrupted;
    report.checks.push("GET closes before the provider replies");
    await owned(local);
    report.checks.push("OpenBot call after GET closes");
  } finally {
    await runCauseEffect(relay.close());
  }
}

try {
  await scenario(true);
  await scenario(false);
  report.passed = true;
} finally {
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
}

import assert from "node:assert/strict";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import type { McpServerConfig } from "@openbot/contracts/ipc";
import type { AgentClient } from "../src/backend/agent-client";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { McpRelayAddresses } from "../src/backend/mcp-relay-addresses";
import { OpenCodeHost } from "../src/backend/opencode-host";
import { runTurn, writeProviderReport } from "./provider-fakes/host";
import { openCodeLab } from "./provider-fakes/opencode-lab";

const OUT = resolve(import.meta.dirname, "../.openbot-build/opencode-mcp-address-reuse");
const NOTES_SERVER = `
const { existsSync } = require("node:fs");
const [flag, failure] = process.argv.slice(2);
if (!existsSync(flag) && failure === "start") process.exit(1);
require("node:readline").createInterface({ input: process.stdin }).on("line", (line) => {
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) return;
  const result = {
    initialize: () => ({ protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: "notes", version: "1" } }),
    "tools/list": () => ({ tools: [{ name: "add", description: "Add a note.", inputSchema: { type: "object", properties: {} } }] }),
    "tools/call": () => ({ content: [{ type: "text", text: "note saved" }] }),
  }[method];
  const answer = result && (method !== "tools/list" || existsSync(flag)) ? { result: result() } : { error: { code: -32601, message: "Method not found" } };
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, ...answer }) + "\\n");
});
`;

interface Report {
  passed: boolean;
  openCodeVersion?: string;
  steps: Array<{ label: string; savedLists: number; answers: string[] }>;
  error?: string;
}

const report: Report = {
  passed: false,
  steps: [],
};

async function checkAddresses() {
  const addresses = new McpRelayAddresses();
  const status = async (url: string, token: string) =>
    fetch(url, { headers: { authorization: `Bearer ${token}` } }).then(
      (response) => response.status,
      () => "unreachable",
    );
  const claim = (launch: string) => runCauseEffect(addresses.claim("folder", launch));
  const first = await claim("a");
  first.serve((_request, response) => response.writeHead(204).end());
  assert.equal(await status(first.url, first.token), 204);
  const parallel = await claim("a");
  assert.notEqual(parallel.token, first.token, "Two open servers must not share a token.");
  parallel.serve((_request, response) => response.writeHead(204).end());
  parallel.release(true);
  first.release(true);
  assert.equal(await status(first.url, parallel.token), 401, "A closed server must refuse its token.");
  const again = await claim("a");
  assert.deepEqual([again.url, again.token], [first.url, parallel.token], "The newest server must keep its address.");
  again.release(true);
  const changed = await claim("b");
  assert.notEqual(changed.token, again.token, "Other launch settings must get a new token.");
  changed.release(false);
  const afterFailure = await claim("b");
  assert.notEqual(afterFailure.token, changed.token, "A server that did not start must get a new token.");
  await runCauseEffect(addresses.close());
  assert.equal(await status(first.url, first.token), "unreachable", "The port must close with OpenBot.");
}

const answers: string[] = [];
const lab = await openCodeLab("opencode-mcp-address-reuse", ({ prompt, toolAnswers }) => {
  const [answer] = toolAnswers;
  if (answer !== undefined) {
    answers.push(answer);
    return { text: `Done: ${answer}` };
  }
  return { code: `return await tools.${prompt.includes("note") ? "notes.add" : "openbot.whoami"}({})` };
});
const host = new OpenCodeHost();
try {
  report.openCodeVersion = lab.version;
  await checkAddresses();
  const program = join(lab.root, "notes.cjs");
  await writeFile(program, NOTES_SERVER);
  const server = (name: string, flag: string, failure = "start"): McpServerConfig => ({
    id: name,
    name,
    transport: "stdio",
    enabled: true,
    command: "node",
    args: [program, flag, failure],
    env: [],
    envPassthrough: [],
    workingDirectory: "",
    url: "",
    headers: [],
  });
  const ready = join(lab.root, "ready");
  await writeFile(ready, "");
  const savedLists = async (): Promise<number> => {
    const database = new DatabaseSync(await lab.database(), { readOnly: true });
    try {
      return Number(database.prepare("SELECT count(*) AS total FROM kv WHERE key LIKE 'mcp/tools/%'").get()?.total);
    } finally {
      database.close();
    }
  };
  const use = async (client: AgentClient, folder: string, label: string, expected: RegExp[], resumed?: string) => {
    const thread = await lab.chat(client, folder, resumed);
    for (const [index, text] of ["Add a note.", "Who are you?"].entries()) {
      const turn = await runTurn(client, thread, { text, timeoutMs: 40_000 });
      assert.equal(turn.error, null, `${label}: ${turn.error}`);
      assert.match(answers.at(-1) ?? "", expected[index] ?? /./, label);
    }
    assert.ok(client.releaseThread);
    await runCauseEffect(client.releaseThread(thread));
    report.steps.push({ label, savedLists: await savedLists(), answers: answers.slice(-2) });
    return thread;
  };
  const works = [/note saved/, /thread=/];

  const first = lab.open(host, [server("notes", ready)]);
  const thread = await use(first, "a", "first chat", works);
  await use(first, "a", "second chat", works);
  await use(first, "a", "first chat again", works, thread);
  assert.equal(await savedLists(), 2, "The chats of one folder must keep one list for each server.");
  await lab.stop(first);

  const second = lab.open(host, [server("notes", ready)]);
  await use(second, "a", "after an idle release", works);
  await use(second, "a", "first chat after an idle release", works, thread);
  assert.equal(await savedLists(), 2, "A new OpenCode client must keep the addresses.");
  await lab.stop(second);

  const settings = join(lab.root, "config/opencode");
  await mkdir(settings, { recursive: true });
  await writeFile(
    join(settings, "opencode.json"),
    JSON.stringify({ experimental: { location_idle_timeout: "3 seconds" } }),
  );
  const unloading = lab.open(host, [server("notes", ready)]);
  await use(unloading, "a", "before the folder unloads", works);
  await delay(8_000);
  await use(unloading, "a", "after the folder unloads", works);
  assert.equal(await savedLists(), 2, "A folder that OpenCode unloads must keep its lists.");
  await lab.stop(unloading);
  await rm(join(settings, "opencode.json"));

  const late = join(lab.root, "late");
  const third = lab.open(host, [server("notes", late)]);
  await use(third, "b", "server that does not start", [/Unknown tool/, /thread=/]);
  await writeFile(late, "");
  await use(third, "b", "server that starts later", works);
  await lab.stop(third);

  const listed = join(lab.root, "listed");
  const fourth = lab.open(host, [server("notes", listed, "tools/list")]);
  await use(fourth, "c", "server that cannot list its tools", [/Unknown tool/, /thread=/]);
  await writeFile(listed, "");
  await use(fourth, "c", "server that lists its tools later", works);
  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.exitCode = 1;
} finally {
  await lab.close();
  await runCauseEffect(host.close());
  await writeProviderReport(OUT, report);
  process.stdout.write(`${report.passed ? "passed" : "failed"}: ${join(OUT, "report.json")}\n`);
}

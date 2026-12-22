import assert from "node:assert/strict";
import { existsSync, readFileSync, watch } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { AgentModelOption } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import { ProfileClients } from "../src/backend/agent/profile-clients";
import type { GenerationObserver } from "../src/backend/agent/profile-generation";
import { screenInkObserver } from "../src/backend/agent/screen-assistant-ink";
import { SCREEN_ASSISTANT_OUTPUT } from "../src/backend/agent/screen-assistant-model";
import { WarmGenerations } from "../src/backend/agent/warm-generations";
import { ClaudeAgentClient } from "../src/backend/claude-client";
import { observeInk } from "../src/main/screen-assistant-ink-stream";
import { completeLines } from "./complete-lines";

const output = resolve(".openbot-build/screen-assistant-claude-threads");
const root = await mkdtemp(join(tmpdir(), "openbot-glide-claude-"));
const executable = join(root, "claude");
const logPath = join(root, "events.log");
const CLOSE_MS = 700;
const ANSWER_MS = 400;
const drawing = {
  mode: "done",
  summary: "Draw two boxes.",
  edits: {
    tools: { rectangle: "r" },
    items: [
      { kind: "rectangle", x: 100, y: 100, x2: 200, y2: 200 },
      { kind: "rectangle", x: 300, y: 100, x2: 400, y2: 200 },
    ],
  },
};
const standIn = `#!${process.execPath}
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const args = process.argv.slice(2);
if (args.includes("--version")) {
  process.stdout.write("2.1.354 (Claude Code)\\n");
  process.exit(0);
}
const log = (event) => fs.appendFileSync(${JSON.stringify(logPath)}, event + " " + process.pid + "\\n");
const write = (message) => process.stdout.write(JSON.stringify(message) + "\\n");
const session_id = randomUUID();
let closing = false;
const close = () => {
  if (closing) return;
  closing = true;
  log("closing");
  setTimeout(() => {
    log("exit");
    process.exit(0);
  }, ${CLOSE_MS});
};
process.on("SIGTERM", close);
process.stdin.on("end", close);
log("start");
if (process.env.CLAUDE_CODE_ENABLE_FINE_GRAINED_TOOL_STREAMING === "1") log("stream");
let used = false;
const lines = require("node:readline").createInterface({ input: process.stdin });
lines.on("line", (line) => {
  const message = JSON.parse(line);
  if (message.type === "control_request")
    return write({ type: "control_response", response: { subtype: "success", request_id: message.request_id, response: {} } });
  if (message.type !== "user") return;
  log(used ? "reuse" : "use");
  used = true;
  const text = JSON.stringify(message.message).match(/REQUEST-[a-z]+/)[0];
  const drawing = text === "REQUEST-drawing" ? ${JSON.stringify(drawing)} : null;
  if (drawing) {
    const stream = (event) => write({ type: "stream_event", event, uuid: randomUUID(), session_id, parent_tool_use_id: null });
    stream({ type: "message_start", message: { id: "msg_drawing", type: "message", role: "assistant", model: "claude-sonnet-5-6", content: [],
      stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
    stream({ type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "toolu_drawing", name: "StructuredOutput", input: {} } });
    for (const partial_json of JSON.stringify(drawing).match(/.{1,24}/g))
      stream({ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json } });
  }
  setTimeout(() => write({ type: "result", subtype: "success", is_error: false, result: "", structured_output: drawing ?? { mode: "done", reply: text },
    uuid: randomUUID(), session_id, parent_tool_use_id: null, user_message_uuid: message.uuid, user_message_uuids: [message.uuid],
    terminal_reason: "completed", duration_ms: 1, duration_api_ms: 1, num_turns: 1, total_cost_usd: 0,
    usage: { input_tokens: 1, output_tokens: 1 }, permission_denials: [] }), text === "REQUEST-instant" ? 0 : ${ANSWER_MS});
});
`;
await writeFile(executable, standIn, { mode: 0o755 });
await writeFile(logPath, "");

const model: AgentModelOption = {
  provider: "claude",
  id: "claude-sonnet-5-6",
  name: "Sonnet",
  description: "",
  defaultReasoningEffort: "low",
  supportedReasoningEfforts: ["low"],
};
const names = new Map<string, number>();
const events = () =>
  completeLines(existsSync(logPath) ? readFileSync(logPath, "utf8") : "").map((line) => {
    const [event = "", pid = ""] = line.split(" ");
    if (!names.has(pid)) names.set(pid, names.size + 1);
    return `${event} ${names.get(pid)}`;
  });
async function seen(event: string) {
  const signal = AbortSignal.timeout(8_000);
  const found = Promise.withResolvers<void>();
  const look = () => {
    if (events().includes(event)) found.resolve();
  };
  const watcher = watch(logPath, look);
  signal.addEventListener("abort", () => found.reject(new Error(`Missing ${event}: ${events().join(", ")}`)));
  look();
  try {
    await found.promise;
  } finally {
    watcher.close();
  }
}

const clients: ClaudeAgentClient[] = [];
const createClient = () => {
  const client = new ClaudeAgentClient(
    { executable, version: "2.1.354" },
    undefined,
    undefined,
    5_000,
    undefined,
    undefined,
    undefined,
    undefined,
    join(root, "state"),
  );
  clients.push(client);
  return client;
};
let owner = createClient();
const warm = new WarmGenerations({ ownerFor: () => owner, createClient, profileClients: new ProfileClients() });
const step = (request: string, selected = model, observe?: GenerationObserver) =>
  Effect.runPromise(warm.generate("claude", selected, request, observe, [], SCREEN_ASSISTANT_OUTPUT, "screen"), {
    signal: AbortSignal.timeout(10_000),
  });
const checks: string[] = [];
const check = (name: string, passed: boolean) => {
  assert.ok(passed, `${name} ${events().join(", ")}`);
  checks.push(name);
};

let passed = false;
try {
  await Effect.runPromise(warm.prepareScreen(model, SCREEN_ASSISTANT_OUTPUT));
  await seen("start 1");
  check("Preparation starts a Claude process and sends no input.", !events().includes("use 1"));
  assert.deepEqual(JSON.parse(await step("REQUEST-first")), { mode: "done", reply: "REQUEST-first" });
  check("The first step uses the prepared process.", events().includes("use 1") && !events().includes("use 2"));
  check("The answer arrives before the used process closes.", !events().includes("exit 1"));
  await seen("start 2");
  assert.match(await step("REQUEST-second"), /REQUEST-second/u);
  check("The next step uses the spare process.", events().includes("use 2") && !events().includes("start 4"));
  await seen("exit 1");
  await seen("start 3");
  assert.match(await step("REQUEST-model", { ...model, id: "claude-haiku-5-5" }), /REQUEST-model/u);
  check("Another model does not use the spare process.", !events().includes("use 3"));
  await seen("closing 3");
  check("No process gets a second request.", !events().some((event) => event.startsWith("reuse")));
  let answered = false;
  const early: number[] = [];
  const drawings = observeInk({
    size: { width: 1000, height: 1000 },
    display: { width: 1000, height: 1000 },
    edits: (plan) => {
      if (!answered) early.push(plan?.edits?.items.length ?? 0);
    },
  });
  const receive = screenInkObserver(() => (text) => text, drawings);
  const drawn = await step("REQUEST-drawing", model, (_notification, prefix) => {
    if (prefix !== undefined) receive(prefix);
  });
  answered = true;
  assert.deepEqual(JSON.parse(drawn), drawing);
  assert.deepEqual(early.slice(0, 2), [1, 2]);
  check("Claude streams each complete drawing item before its answer ends.", events().includes("stream 1"));
  await step("REQUEST-instant");
  const closing = events().filter((event) => event.startsWith("closing ")).length;
  const exited = events().filter((event) => event.startsWith("exit ")).length;
  check("An answer that arrives before the spare process is ready does not wait for a shutdown.", closing > exited);
  assert.match(await step("REQUEST-recovered"), /REQUEST-recovered/u);
  const before = clients.length;
  await Effect.runPromise(owner.stop());
  owner = createClient();
  assert.match(await step("REQUEST-account"), /REQUEST-account/u);
  check("After an account change a new client answers.", clients.length === before + 2);
  await Effect.runPromise(warm.dispose());
  const log = events();
  const started = log.filter((event) => event.startsWith("start ")).length;
  const ended = log.filter((event) => event.startsWith("exit ")).length;
  check("Shutdown leaves no Claude process.", started > 0 && started === ended);
  passed = true;
} finally {
  await Effect.runPromise(warm.dispose());
  await mkdir(output, { recursive: true });
  await writeFile(join(output, "report.json"), `${JSON.stringify({ passed, checks, events: events() }, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
}
process.stdout.write(`${JSON.stringify({ passed, checks: checks.length })}\n`);

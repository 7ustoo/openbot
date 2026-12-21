import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { AgentSummary, VoiceLiveEvent } from "@openbot/contracts/ipc";
import { redactSecrets } from "@openbot/logging";
import { Effect, Schema } from "effect";
import { LiveVoice, type LiveVoiceRelayed, type LiveVoiceRoute } from "../src/backend/agent/live-voice";
import type { AgentClient, DiagnosticOrigin } from "../src/backend/agent-client";
import { redactMcpValues } from "../src/backend/mcp-redaction";
import {
  type AppServerNotification,
  type AppServerRequest,
  getArray,
  getString,
  type RequestId,
  type ResponseDecoder,
} from "../src/backend/protocol";

const OUT = resolve(import.meta.dirname, "../.openbot-build/screen-assistant-live-voice-e2e");
const decodeQuoted = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.String));

const agent = {
  id: "glide-voice-agent",
  name: "Ada",
  title: "",
  description: "",
  notifications: false,
  provider: "codex",
  model: "gpt-5.5",
  reasoningEffort: "low",
  threadId: "glide-voice-chat",
  workspacePath: "",
  preview: "",
  updatedAt: null,
  avatarSeed: "glide-voice",
  avatarHue: null,
  avatarUrl: null,
} satisfies AgentSummary;

interface ClientEvents {
  notification: [AppServerNotification];
  request: [AppServerRequest];
  exit: [Error];
  diagnostic: [string, DiagnosticOrigin?];
  speech: [string];
}

interface RealtimeStart {
  readonly prompt: string | null;
  readonly developer: string | null;
  readonly voice: string | null;
}

class RelayServer extends EventEmitter<ClientEvents> implements AgentClient {
  readonly provider = "codex";
  running = false;
  stopped = false;
  realtime: RealtimeStart | null = null;
  readonly spoken: string[] = [];
  readonly answers: string[] = [];

  constructor(readonly thread: string) {
    super();
  }

  start() {
    this.running = true;
  }

  stop() {
    return Effect.sync(() => {
      this.running = false;
    });
  }

  notify() {}

  request<T>(method: string, params: unknown, decode: ResponseDecoder<T>) {
    return Effect.sync(() => {
      if (method === "config/read") return decode({ config: {} });
      if (method === "thread/start") return decode({ thread: { id: this.thread } });
      if (method === "thread/realtime/start") {
        const [first] = getArray(params, "initialItems");
        this.realtime = {
          prompt: getString(params, "prompt"),
          developer: getString(first, "text"),
          voice: getString(params, "voice"),
        };
        this.emit("notification", { method: "thread/realtime/sdp", params: { threadId: this.thread, sdp: "answer" } });
      }
      if (method === "thread/realtime/appendSpeech") {
        const speech = getString(params, "text");
        assert.ok(speech);
        if (speech.startsWith("Final answer: ")) this.answers.push(decodeQuoted(speech.slice("Final answer: ".length)));
        this.spoken.push(speech);
        this.emit("speech", speech);
      }
      if (method === "thread/realtime/stop") this.stopped = true;
      return decode({});
    });
  }

  respond() {
    assert.fail("The voice thread cannot use tools.");
  }

  respondError(_id: RequestId) {
    assert.fail("Unexpected tool request.");
  }

  userSays(text: string) {
    this.emit("notification", {
      method: "thread/realtime/transcript/done",
      params: { threadId: this.thread, role: "user", text },
    });
  }

  handoff(id: string, request: string) {
    this.emit("notification", {
      method: "thread/realtime/itemAdded",
      params: { threadId: this.thread, item: { type: "handoff_request", handoff_id: id, input_transcript: request } },
    });
  }

  fails(message: string) {
    this.emit("notification", { method: "thread/realtime/error", params: { threadId: this.thread, message } });
  }

  async speechAfter(action: () => void): Promise<string> {
    const speech = once(this, "speech", { signal: AbortSignal.timeout(5_000) });
    action();
    const [text] = await speech;
    return text;
  }
}

const servers: RelayServer[] = [];
const relayAgents: (string | null)[] = [];
const delivered: LiveVoiceRelayed[] = [];
const agentEvents: VoiceLiveEvent[] = [];
const prepared: string[] = [];
const voice = new LiveVoice({
  agent: () => agent,
  relay: (target) =>
    Effect.sync(() => {
      const server = new RelayServer(`voice-${servers.length + 1}`);
      servers.push(server);
      relayAgents.push(target?.id ?? null);
      return { client: server, model: agent.model, effort: agent.reasoningEffort };
    }),
  prepare: (agentId) =>
    Effect.sync(() => {
      prepared.push(agentId);
    }),
  send: (_agentId, relayed) =>
    Effect.sync(() => {
      delivered.push(relayed);
      return String(delivered.length);
    }),
  reply: () => null,
  turn: () => null,
  busy: () => false,
  answer: () => null,
  summarize: () => Effect.succeed("Summary."),
  emit: (event) => {
    agentEvents.push(event);
  },
  redact: (text) => text.replaceAll("private-value", "redacted"),
  redactForAgent: (text) => redactMcpValues(text, ["private-value"], redactSecrets),
  otherAccounts: () => false,
  signInRequired: () => false,
});

function glideRoute() {
  const requests: string[] = [];
  const ended: (string | null)[] = [];
  const route: LiveVoiceRoute = {
    request: (text) => {
      requests.push(text);
    },
    ended: (error) => {
      ended.push(error);
    },
  };
  return { route, requests, ended };
}

try {
  const agentSession = await Effect.runPromise(voice.start({ agentId: agent.id, sdp: "offer" }, null));
  const agentServer = servers[0];
  assert.ok(agentServer);

  const first = glideRoute();
  const glideSession = await Effect.runPromise(voice.startRouted("offer", "juniper", first.route));
  const glideServer = servers[1];
  assert.ok(glideServer);
  assert.equal(glideSession.sdp, "answer");
  assert.deepEqual(relayAgents, [agent.id, null]);
  assert.equal(agentServer.stopped, false, "A Glide call must not stop the call of an agent.");
  assert.ok(!agentEvents.some((event) => event.type === "ended"));
  assert.match(glideServer.realtime?.prompt ?? "", /Glide, a screen assistant/);
  assert.match(glideServer.realtime?.developer ?? "", /Glide/);
  assert.doesNotMatch(glideServer.realtime?.developer ?? "", /full answer is in the chat/);
  assert.equal(glideServer.realtime?.voice, "juniper");
  assert.notEqual(glideServer.realtime?.prompt, agentServer.realtime?.prompt);

  glideServer.userSays("Open Excalidraw and draw a grid.");
  glideServer.handoff("grid", "Open Excalidraw and draw a grid.");
  glideServer.handoff("grid", "Open Excalidraw and draw a grid.");
  glideServer.handoff("blank", "   ");
  assert.deepEqual(first.requests, ["Open Excalidraw and draw a grid."]);
  assert.deepEqual(delivered, [], "A Glide request must not go to an agent chat.");
  assert.deepEqual(prepared, []);
  assert.ok(!agentEvents.some((event) => event.type === "transcript"));

  const longRequest = "x".repeat(5_000);
  glideServer.handoff("long", longRequest);
  assert.equal(first.requests.at(-1)?.length, 4_000);

  const said = await glideServer.speechAfter(() => voice.say(glideSession.sessionId, "Done. Key private-value."));
  assert.equal(said, `Final answer: ${JSON.stringify("Done. Key redacted.")}`);
  const longReply = "Step one is done and the next step is ready. ".repeat(60);
  const long = await glideServer.speechAfter(() => voice.say(glideSession.sessionId, longReply));
  assert.ok(long.startsWith("Long answer: "));
  assert.equal(decodeQuoted(long.slice("Long answer: ".length)).length, 1_000);
  const beforeIgnored = glideServer.spoken.length;
  voice.say(agentSession.sessionId, "Not for the agent call.");
  voice.say(glideSession.sessionId, "   ");
  voice.say("missing-session", "Nobody hears this.");
  assert.equal(glideServer.spoken.length, beforeIgnored);
  assert.ok(!agentServer.spoken.includes("Not for the agent call."));

  const second = glideRoute();
  const replaced = await Effect.runPromise(voice.startRouted("offer", null, second.route));
  assert.ok(glideServer.stopped, "A new Glide call must stop the previous Glide call.");
  assert.equal(agentServer.stopped, false);
  assert.deepEqual(first.ended, [null]);
  const replacementServer = servers[2];
  assert.ok(replacementServer);
  assert.equal(replacementServer.realtime?.voice, null);

  replacementServer.fails("network lost");
  assert.equal(second.ended.length, 1);
  assert.ok(second.ended[0]);
  assert.ok(!agentEvents.some((event) => event.type === "ended"));
  replacementServer.handoff("after-end", "Ignore this.");
  assert.deepEqual(second.requests, []);

  const third = glideRoute();
  const stoppedSession = await Effect.runPromise(voice.startRouted("offer", null, third.route));
  await Effect.runPromise(voice.stop(stoppedSession.sessionId));
  assert.ok(servers[3]?.stopped);
  assert.equal(agentServer.stopped, false);

  await Effect.runPromise(voice.stop(agentSession.sessionId));
  assert.ok(agentServer.stopped);

  const report = {
    glidePrompt: glideServer.realtime?.prompt,
    glideVoice: glideServer.realtime?.voice,
    requests: first.requests.map((text) => (text.length > 80 ? `${text.slice(0, 20)}… (${text.length})` : text)),
    spoken: glideServer.spoken.map((text) => (text.length > 120 ? `${text.slice(0, 60)}… (${text.length})` : text)),
    replacedSession: replaced.sessionId !== glideSession.sessionId,
    firstEnded: first.ended,
    secondEnded: second.ended,
    thirdEnded: third.ended,
    agentCallKept: true,
    agentEvents: agentEvents.map((event) => event.type),
    delivered: delivered.length,
  };
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
} finally {
  await Effect.runPromise(voice.dispose());
}

process.stdout.write(`Glide live voice e2e passed: ${join(OUT, "report.json")}\n`);

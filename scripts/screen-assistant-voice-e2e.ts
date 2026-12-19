import assert from "node:assert/strict";
import {
  DEFAULT_SPEECH_SETTINGS,
  DEFAULT_VOICE_SETTINGS,
  SCREEN_ASSISTANT_QUEUE_LIMIT,
  type ScreenAssistantView,
} from "@openbot/contracts/ipc";
import { connectChannelE2e, writeReport } from "./channel-e2e-support";

type EventKind = "start" | "end" | "cancel" | "recorded" | "transcribe" | "say" | "stop" | "close";

interface VoiceEvent {
  kind: EventKind;
  at: number;
  id?: number;
  text?: string;
}

interface GlideVoice {
  events: VoiceEvent[];
  ready: () => boolean;
  tracks: () => number;
  speak: (resume: boolean) => number;
  release: (text: string | null) => void;
  submission: () => string | undefined;
  respond: (queued: number | null) => void;
  blocked: () => number;
  dispose: () => Promise<void>;
}

declare global {
  interface Window {
    glideVoice: GlideVoice;
  }
}

const name = "screen-assistant-voice";
const client = await connectChannelE2e(name);
const { page } = client;
const url = new URL("/glide-voice-test?surface=screen-ask", page.url()).href;
const failures: string[] = [];
const checks: string[] = [];
let passed = false;
let events: VoiceEvent[] = [];
page.on("pageerror", (error) => failures.push(error.name));
try {
  await page.route(url, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><html lang="en"><body><div id="root"></div></body></html>',
    }),
  );
  await page.evaluate(async (url) => {
    const frame = document.createElement("iframe");
    frame.name = "glide-voice-test";
    frame.style.cssText = "position:fixed;top:8px;left:8px;width:580px;height:220px;z-index:2147483647;border:0";
    const loaded = new Promise<void>((resolve) => {
      frame.onload = () => resolve();
    });
    frame.src = url;
    document.body.append(frame);
    await loaded;
  }, url);
  const frame = page.frame({ url });
  assert.ok(frame);
  await frame.evaluate(
    async ({ voiceSettings, speechSettings }) => {
      const api = window.parent.openbot;
      const audio = new AudioContext();
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const floor = 0.0004;
      gain.gain.value = floor;
      tone.connect(gain);
      tone.start();
      const streams: MediaStream[] = [];
      const events: VoiceEvent[] = [];
      const pending: ReturnType<typeof Promise.withResolvers<string>>[] = [];
      const stamp = (kind: EventKind, id?: number, text?: string) => {
        events.push({
          kind,
          at: Math.round(performance.now()),
          ...(id !== undefined ? { id } : {}),
          ...(text ? { text } : {}),
        });
      };
      let blocked = 0;
      const unexpected = async () => {
        blocked++;
        throw new Error("Unexpected screen, speech service or agent request.");
      };
      let calibrated = false;
      let remaining = 0;
      let resume = false;
      const pulse = () => {
        remaining = 4;
        gain.gain.value = 0.18;
      };
      const read = AnalyserNode.prototype.getFloatTimeDomainData;
      AnalyserNode.prototype.getFloatTimeDomainData = function (samples) {
        read.call(this, samples);
        const loud = samples.some((sample) => Math.abs(sample) > 0.02);
        if (!loud && samples.some((sample) => Math.abs(sample) > 0.0001)) calibrated = true;
        if (loud && remaining && --remaining === 0) gain.gain.value = floor;
      };
      navigator.mediaDevices.getUserMedia = async () => {
        await audio.resume();
        calibrated = false;
        gain.gain.value = floor;
        const output = audio.createMediaStreamDestination();
        gain.connect(output);
        streams.push(output.stream);
        return output.stream;
      };
      window.MediaRecorder = class extends MediaRecorder {
        override stop() {
          super.stop();
          stamp("recorded");
        }
      };
      const tracks = () =>
        streams.flatMap((stream) => stream.getTracks()).filter((track) => track.readyState === "live");
      let submitted: { text: string; receipt: ReturnType<typeof Promise.withResolvers<void>> } | undefined;
      let notify: ((view: ScreenAssistantView) => void) | undefined;
      const publish = (busy: boolean, queued: number) => {
        notify?.({ busy, queued, title: "", confirmation: null, error: null, marks: [], model: "", reply: null });
      };
      window.glideVoice = {
        events,
        tracks: () => tracks().length,
        ready: () => calibrated && tracks().length === 1,
        speak: (continuation) => {
          resume = continuation;
          pulse();
          return events.length;
        },
        release: (text) => {
          const request = pending.shift();
          if (!request) throw new Error("No pending transcription.");
          if (text === null) request.reject(new Error("Fixture transcription failure."));
          else request.resolve(text);
        },
        submission: () => submitted?.text,
        respond: (queued) => {
          if (!submitted) throw new Error("Missing submission.");
          const { receipt } = submitted;
          submitted = undefined;
          if (queued === null) receipt.reject(new Error("Fixture delivery failure."));
          else {
            publish(true, queued);
            receipt.resolve();
          }
        },
        blocked: () => blocked,
        dispose: async () => {
          submitted?.receipt.resolve();
          for (const request of pending) request.resolve("");
          for (const track of tracks()) track.stop();
          await audio.close();
        },
      };
      window.close = () => stamp("close");
      const agent = {
        id: "voice-fixture",
        name: "Ada",
        title: "",
        description: "",
        avatarSeed: "Ada",
        avatarColor: null,
        avatarHue: null,
        avatarUrl: null,
      };
      const workspace = {
        agents: [agent],
        agentId: agent.id,
        serverId: "local",
        serverName: "Fixture",
        shortcut: null,
      };
      const model = { modelId: "parakeet-tdt-0.6b-v3", phase: "ready", progress: null, message: null } as const;
      window.openbot = {
        ...api,
        agent: { ...api.agent, sendMessage: unexpected, importAttachmentData: unexpected },
        voice: {
          ...api.voice,
          getServer: async () => null,
          getSettings: async () => ({ ...voiceSettings, modelId: model.modelId, saved: true }),
          getSpeechSettings: async () => ({ ...speechSettings, smartTurn: true }),
          getModelStatuses: async () => [model],
          prepareModel: async () => model,
          onModelStatus: () => () => {},
          onSpeechModelStatus: () => () => {},
          predictTurnEnd: async () => 1,
          prepareAgent: unexpected,
          keepRecording: unexpected,
          startStream: unexpected,
          transcribe: async ({ audio }) => {
            if (audio.length <= 44 || new TextDecoder().decode(audio.subarray(0, 4)) !== "RIFF") return unexpected();
            const request = Promise.withResolvers<string>();
            pending.push(request);
            stamp("transcribe");
            return { text: await request.promise };
          },
        },
        screenAsk: {
          ...api.screenAsk,
          takeSnapshot: async () => ({ mode: "quick", workspace }),
          ready: async () => undefined,
          onReplies: () => () => {},
          onAssistantView: (listener) => {
            notify = listener;
            return () => {
              notify = undefined;
            };
          },
          setIncludeScreen: async (enabled) => enabled,
          setCompact: async () => undefined,
          captureSession: unexpected,
          assistantCommand: async (command) => {
            if (command.kind === "prepare") return;
            if (command.kind === "speech") {
              stamp(command.phase, command.utteranceId);
              if (resume && command.phase === "end") {
                resume = false;
                pulse();
              }
            } else if (command.kind === "say" && command.voice) stamp("say", command.utteranceId, command.text);
            else if (command.kind === "say" && !submitted) {
              const receipt = Promise.withResolvers<void>();
              submitted = { text: command.text, receipt };
              await receipt.promise;
            } else if (command.kind === "clearQueue") publish(true, 0);
            else return unexpected();
          },
          stopControl: async () => {
            stamp("stop");
            publish(false, 0);
          },
        },
      };
      const entry = "/src/helper.tsx";
      await import(entry);
    },
    { voiceSettings: DEFAULT_VOICE_SETTINGS, speechSettings: DEFAULT_SPEECH_SETTINGS },
  );
  const ready = () => frame.waitForFunction(() => window.glideVoice.ready(), undefined, { timeout: 8000 });
  const read = async () => {
    events = await frame.evaluate(() => window.glideVoice.events);
    return events;
  };
  const wait = async (kind: EventKind, offset: number) => {
    await frame.waitForFunction(
      ({ kind, offset }) => window.glideVoice.events.slice(offset).some((event) => event.kind === kind),
      { kind, offset },
      { timeout: 8000 },
    );
    return (await read()).slice(offset);
  };
  const speak = (resume = false) => frame.evaluate((resume) => window.glideVoice.speak(resume), resume);
  const release = (text: string | null) => frame.evaluate((text) => window.glideVoice.release(text), text);
  const mute = frame.getByRole("button", { name: "Mute the microphone" });
  const open = frame.getByRole("button", { name: "Open microphone" });
  await frame.getByRole("button", { name: "Start with the microphone and screen control" }).click();
  await ready();
  const first = await speak(true);
  const paused = await wait("transcribe", first);
  assert.deepEqual(
    paused.map(({ kind }) => kind),
    ["start", "end", "end", "recorded", "transcribe"],
  );
  const firstId = paused[0]?.id;
  assert.ok(firstId && paused[1]?.id === firstId && paused[2]?.id === firstId);
  checks.push("A pause and resumed speech update the same ID before transcription.");
  const second = await speak();
  const queued = await wait("recorded", second);
  assert.deepEqual(
    queued.map(({ kind }) => kind),
    ["start", "end", "recorded"],
  );
  const secondId = queued[0]?.id;
  assert.ok(secondId && secondId > firstId && queued[1]?.id === secondId);
  await release("Circle here.");
  await wait("transcribe", second);
  await release("Actually, point here.");
  await frame.waitForFunction(() => window.glideVoice.events.filter((event) => event.kind === "say").length === 2);
  assert.deepEqual(
    (await read()).filter((event) => event.kind === "say").map(({ id, text }) => [id, text]),
    [
      [firstId, "Circle here."],
      [secondId, "Actually, point here."],
    ],
  );
  checks.push("A queued correction keeps its own ID while the first transcription is pending.");
  for (const text of ["", "Um.", null]) {
    const offset = await speak();
    await wait("transcribe", offset);
    await release(text);
    const cancelled = await wait("cancel", offset);
    assert.equal(cancelled[0]?.id, cancelled.at(-1)?.id);
  }
  checks.push("Silence, ignored filler and transcription errors cancel the pending ID.");
  const blocked = await speak();
  await wait("transcribe", blocked);
  const next = await speak();
  await wait("recorded", next);
  await frame.getByRole("button", { name: "Stop", exact: true }).click();
  const stopped = await wait("stop", blocked);
  const ids = (rows: VoiceEvent[], kind: EventKind) =>
    rows.filter((event) => event.kind === kind).map((event) => event.id);
  assert.deepEqual(ids(stopped, "cancel"), ids(stopped, "start"));
  await release("Discard after Stop.");
  await ready();
  checks.push("Stop cancels the active and queued IDs before releasing a late transcript.");
  const muted = await speak();
  await wait("transcribe", muted);
  await mute.click();
  await wait("cancel", muted);
  await release("Discard after mute.");
  await frame.waitForFunction(() => window.glideVoice.tracks() === 0);
  await open.click();
  await ready();
  const spokenStop = await speak();
  await wait("transcribe", spokenStop);
  await release("Stop.");
  await wait("stop", spokenStop);
  checks.push("Mute discards the old command and the next spoken Stop works.");
  await frame.getByRole("button", { name: "Stop screen control", pressed: true }).click();
  await open.or(mute).waitFor();
  await ready();
  const privateStart = await speak();
  await wait("transcribe", privateStart);
  await release("Text only.");
  const privateVoice = await wait("say", privateStart);
  assert.deepEqual(
    privateVoice.map(({ kind }) => kind),
    ["recorded", "transcribe", "say"],
  );
  assert.equal(privateVoice.at(-1)?.id, undefined);
  checks.push("Speech without screen access sends no pointer events or ID.");
  await mute.click();
  await frame.waitForFunction(() => window.glideVoice.tracks() === 0);
  const keyboard = frame.getByRole("button", { name: "Type a request" });
  const entry = frame.getByRole("textbox");
  const stop = frame.getByRole("button", { name: "Stop", exact: true });
  const submit = async (text: string) => {
    await entry.fill(text);
    await entry.press("Enter");
    await frame.waitForFunction((value) => window.glideVoice.submission() === value, text, { timeout: 3000 });
  };
  const respond = (queued: number | null) => frame.evaluate((queued) => window.glideVoice.respond(queued), queued);
  await keyboard.click();
  await submit("Keep my draft.");
  await stop.waitFor({ timeout: 3000 });
  await respond(null);
  await frame.getByRole("alert").waitFor();
  await stop.waitFor({ state: "hidden" });
  assert.equal(await entry.inputValue(), "Keep my draft.");
  await submit("Please draw a diagram.");
  await entry.fill("The next request.");
  await respond(0);
  await frame.getByRole("button", { name: "Queue request" }).waitFor();
  assert.equal(await entry.inputValue(), "The next request.");
  await submit("The next request.");
  await respond(SCREEN_ASSISTANT_QUEUE_LIMIT);
  const clearQueue = frame.getByRole("button", { name: /Clear waiting requests/ });
  await clearQueue.waitFor();
  await entry.fill("Do not send this.");
  await clearQueue.click();
  await clearQueue.waitFor({ state: "hidden" });
  await entry.press("Escape");
  await stop.waitFor({ state: "hidden" });
  assert.equal(await entry.inputValue(), "Do not send this.");
  await keyboard.click();
  checks.push(
    "Stop is available before delivery. A rejected request, a queued request, Clear and Escape preserve drafts.",
  );
  await open.click();
  await ready();
  await frame.getByRole("button", { name: "Allow screen control" }).click();
  await frame.getByRole("button", { name: "Stop screen control", pressed: true }).waitFor();
  await ready();
  const closing = await speak();
  await wait("start", closing);
  await frame.getByRole("button", { name: "Close Glide", exact: true }).click();
  await wait("close", closing);
  await frame.waitForFunction(() => window.glideVoice.tracks() === 0);
  const starts = ids(events, "start");
  assert.deepEqual(
    starts,
    [...new Set(starts)].sort((a, b) => Number(a) - Number(b)),
  );
  assert.deepEqual(ids(events, "cancel").sort(), starts.slice(2).sort());
  assert.deepEqual(ids(events, "say"), [firstId, secondId, undefined]);
  assert.equal(await frame.evaluate(() => window.glideVoice.blocked()), 0);
  assert.deepEqual(failures, []);
  checks.push("Each remaining ID is cancelled once. No screen data or provider requests are used.");
  passed = true;
} finally {
  const frame = page.frame({ url });
  if (frame) {
    events = await frame.evaluate(() => window.glideVoice?.events ?? []);
    await frame.evaluate(() => window.glideVoice?.dispose());
  }
  await page.locator('iframe[name="glide-voice-test"]').evaluateAll((frames) => {
    for (const frame of frames) frame.remove();
  });
  await page.unroute(url);
  await client.close();
  const path = writeReport(name, { passed, checks, events, failures });
  process.stdout.write(`${JSON.stringify({ passed, checks: checks.length, path })}\n`);
}

import { VOICE_AUDIO_LIMITS } from "@openbot/contracts/ipc";
import { encodePcm16, samplesToWav } from "@openbot/ui/voice-recording";

const CHECK_AFTER_MS = 240;
export const SMART_TURN_MINIMUM_PAUSE_MS = 400;
const COMPLETE_PROBABILITY = 0.7;
const COMMAND_LEAD = VOICE_AUDIO_LIMITS.sampleRate * 0.32;
const COMMAND_TAIL = VOICE_AUDIO_LIMITS.sampleRate * 0.45;
const aboveSilence = (sample: number) => Math.abs(sample) > 0.001;

export function screenCommandWav(samples: Float32Array): Uint8Array {
  const first = samples.findIndex(aboveSilence);
  if (first < 0) return samplesToWav(samples);
  const last = samples.findLastIndex(aboveSilence);
  return samplesToWav(samples.subarray(Math.max(0, first - COMMAND_LEAD), last + 1 + COMMAND_TAIL));
}

export function createSmartTurn(
  context: AudioContext,
  source: MediaStreamAudioSourceNode,
  predict: (pcm: Uint8Array) => Promise<number | null>,
) {
  const ring = new Float32Array(VOICE_AUDIO_LIMITS.turnSamples);
  const processor = context.createScriptProcessor(1024, 1, 1);
  const sink = context.createGain();
  sink.gain.value = 0;
  let cursor = 0;
  let length = 0;
  let pause: { complete: boolean } | undefined;

  processor.onaudioprocess = (event) => {
    const samples = event.inputBuffer.getChannelData(0);
    const first = Math.min(ring.length - cursor, samples.length);
    ring.set(samples.subarray(0, first), cursor);
    ring.set(samples.subarray(first));
    cursor = (cursor + samples.length) % ring.length;
    length = Math.min(ring.length, length + samples.length);
  };
  source.connect(processor);
  processor.connect(sink);
  sink.connect(context.destination);

  function check(quietMs: number): boolean {
    if (quietMs < CHECK_AFTER_MS || length === 0) return false;
    if (pause) return pause.complete && quietMs >= SMART_TURN_MINIMUM_PAUSE_MS;
    const pending = { complete: false };
    pause = pending;
    const samples = new Float32Array(length);
    const start = (cursor + ring.length - length) % ring.length;
    const first = ring.subarray(start, start + length);
    samples.set(first);
    samples.set(ring.subarray(0, length - first.length), first.length);
    const pcm = encodePcm16(samples);
    samples.fill(0);
    void predict(pcm)
      .then((probability) => {
        if (pause === pending && probability !== null) pending.complete = probability >= COMPLETE_PROBABILITY;
      })
      .catch(() => undefined)
      .finally(() => pcm.fill(0));
    return false;
  }

  function commandAudio(elapsedMs: number): Uint8Array | undefined {
    const recordedMs = (length * 1000) / VOICE_AUDIO_LIMITS.sampleRate;
    if (length === ring.length || recordedMs < elapsedMs - 200) return undefined;
    if (length === 0) return undefined;
    return screenCommandWav(ring.subarray(0, length));
  }

  function reset(): void {
    pause = undefined;
    ring.fill(0);
    cursor = 0;
    length = 0;
  }

  return {
    check,
    commandAudio,
    resume() {
      pause = undefined;
    },
    reset,
    dispose() {
      processor.onaudioprocess = null;
      source.disconnect(processor);
      processor.disconnect();
      sink.disconnect();
      reset();
    },
  };
}

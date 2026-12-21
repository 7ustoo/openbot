import { DEFAULT_GLIDE_PREFERENCES, type GlidePreferences, isGlidePreferences } from "@openbot/contracts/ipc";
import { createSignal } from "solid-js";

const STORAGE_KEY = "openbot:glide-preferences";
const GLIDE_KEYS = [
  "microphone",
  "screen",
  "replySize",
  "replyColor",
  "model",
  "fastMode",
  "liveVoice",
  "agent",
] as const satisfies readonly (keyof GlidePreferences)[];

function copyChoice<K extends keyof GlidePreferences>(
  choices: Partial<GlidePreferences>,
  preferences: GlidePreferences,
  key: K,
): void {
  choices[key] = preferences[key];
}

function choicesFrom(saved: unknown): Partial<GlidePreferences> {
  if (typeof saved !== "object" || saved === null) return {};
  const merged = { ...DEFAULT_GLIDE_PREFERENCES, ...saved };
  if (!isGlidePreferences(merged)) return {};
  const choices: Partial<GlidePreferences> = {};
  for (const key of GLIDE_KEYS) if (Object.hasOwn(saved, key)) copyChoice(choices, merged, key);
  return choices;
}

function readChoices(): Partial<GlidePreferences> {
  try {
    return choicesFrom(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}"));
  } catch {
    return {};
  }
}

let choices = readChoices();
const [preferences, setPreferences] = createSignal<GlidePreferences>({ ...DEFAULT_GLIDE_PREFERENCES, ...choices });

export const glidePreferences = preferences;

export function changeGlidePreferences(patch: Partial<GlidePreferences>): void {
  choices = { ...choices, ...patch };
  setPreferences({ ...DEFAULT_GLIDE_PREFERENCES, ...choices });
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
  } catch {}
}

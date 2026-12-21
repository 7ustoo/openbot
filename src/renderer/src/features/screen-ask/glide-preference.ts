import { DEFAULT_GLIDE_PREFERENCES, type GlidePreferences, isGlidePreferences } from "@openbot/contracts/ipc";
import { createSignal } from "solid-js";

const STORAGE_KEY = "openbot:glide-preferences";

function readGlidePreferences(): GlidePreferences {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_GLIDE_PREFERENCES;
    const value = JSON.parse(saved);
    return isGlidePreferences(value) ? value : DEFAULT_GLIDE_PREFERENCES;
  } catch {
    return DEFAULT_GLIDE_PREFERENCES;
  }
}

const [preferences, setPreferences] = createSignal<GlidePreferences>(readGlidePreferences());

export const glidePreferences = preferences;

export function changeGlidePreferences(patch: Partial<GlidePreferences>): void {
  const next = { ...preferences(), ...patch };
  setPreferences(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

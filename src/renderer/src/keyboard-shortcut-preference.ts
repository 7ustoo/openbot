import type { AppTextKey } from "@openbot/i18n";
import {
  parseShortcutOverrides,
  resolveShortcut,
  type ShortcutChord,
  type ShortcutCommand,
  type ShortcutEnvironment,
  type ShortcutKeyEvent,
  type ShortcutOverrides,
  serializeShortcutOverrides,
  shortcutMatches,
  shortcutText,
  withShortcut,
} from "@openbot/ui/features/settings/keyboard-shortcuts";
import { createSignal } from "solid-js";
import { currentDevicePlatform } from "./send-shortcut-preference";

const KEYBOARD_SHORTCUTS_STORAGE_KEY = "openbot:keyboard-shortcuts";


export function shortcutEnvironment(): ShortcutEnvironment {
  return {
    platform: currentDevicePlatform(),
    browser: typeof window === "undefined" || !("openbot" in window),
    development: import.meta.env.DEV,
  };
}

export function useShortcutOverrides(): () => ShortcutOverrides {
  return overrides;
}

export function setShortcut(command: ShortcutCommand, key: ShortcutChord | null): void {
  const next = withShortcut(overrides(), command, key);
  writeOverrides(next);
  setOverridesSignal(next);
}

export function resetShortcuts(keep?: ShortcutCommand): void {
  const next = keep ? withShortcut({}, keep, overrides()[keep] ?? null) : {};
  writeOverrides(next);
  setOverridesSignal(next);
}

function currentShortcut(command: ShortcutCommand): ShortcutChord {
  return resolveShortcut(command, overrides(), shortcutEnvironment());
}

export function matchesShortcut(event: ShortcutKeyEvent, command: ShortcutCommand): boolean {
  return shortcutMatches(event, currentShortcut(command));
}

export function shortcutLabel(command: ShortcutCommand, translate: (key: AppTextKey) => string): string {
  return shortcutText(currentShortcut(command), shortcutEnvironment().platform, translate);
}

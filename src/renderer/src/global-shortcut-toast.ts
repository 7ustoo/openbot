import { toast } from "@openbot/ui";
import {
  type GlobalShortcutCommand,
  type ShortcutChord,
  shortcutText,
} from "@openbot/ui/features/settings/keyboard-shortcuts";
import { useText } from "@openbot/ui/text";
import { createEffect, onCleanup } from "solid-js";
import { modeShortcut, screenShortcut, selectionShortcut } from "./global-shortcut-preference";
import { shortcutEnvironment } from "./keyboard-shortcut-preference";

const TOASTS = {
  askScreen: { id: "screen-shortcut-taken", shownKey: "openbot:screen-ask-taken-shown" },
  screenMode: { id: "screen-mode-taken", shownKey: "openbot:screen-mode-taken-shown" },
  readSelection: { id: "selection-shortcut-taken", shownKey: "openbot:read-selection-taken-shown" },
};

function chordId(key: ShortcutChord): string {
  return [key.ctrl, key.alt, key.shift, key.meta, key.code].join(":");
}

function readShown(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeShown(key: string, id: string | null): void {
  try {
    if (id === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, id);
  } catch {}
}

export function createGlobalShortcutToasts(openSettings: (command: GlobalShortcutCommand) => void): void {
  createShortcutToast(screenShortcut, openSettings);
  createShortcutToast(modeShortcut, openSettings);
  createShortcutToast(selectionShortcut, openSettings);
}

function createShortcutToast(
  preference: typeof screenShortcut,
  openSettings: (command: GlobalShortcutCommand) => void,
): void {
  const { t } = useText();
  const { id: toastId, shownKey } = TOASTS[preference.command];
  createEffect(
    () => {
      const key = preference.blocked();
      if (!key) return preference.status() === "on" ? "resolved" : null;
      const shortcut = shortcutText(key, shortcutEnvironment().platform, t);
      return {
        id: chordId(key),
        ...noticeText(preference.command, shortcut, t),
        label: t("agent.screenAsk.takenNotice.action"),
      };
    },
    (notice) => {
      if (!notice || notice === "resolved") {
        if (notice === "resolved") writeShown(shownKey, null);
        toast.dismiss(toastId);
        return;
      }
      if (readShown(shownKey) === notice.id) return;
      writeShown(shownKey, notice.id);
      toast(notice.title, {
        id: toastId,
        description: notice.description,
        duration: Number.POSITIVE_INFINITY,
        action: {
          label: notice.label,
          onClick: () => {
            toast.dismiss(toastId);
            openSettings(preference.command);
          },
        },
      });
    },
  );
  onCleanup(() => toast.dismiss(toastId));
}

function noticeText(
  command: keyof typeof TOASTS,
  shortcut: string,
  t: ReturnType<typeof useText>["t"],
): { title: string; description: string } {
  if (command === "askScreen")
    return {
      title: t("agent.screenAsk.takenNotice.title", { shortcut }),
      description: t("agent.screenAsk.takenNotice.description", { shortcut }),
    };
  return {
    title: t(command === "screenMode" ? "agent.screenAsk.live.title" : "settings.shortcuts.command.readSelection"),
    description: t("agent.screenAsk.taken", { shortcut }),
  };
}

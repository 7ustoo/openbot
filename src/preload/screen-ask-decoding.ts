import {
  isMicrophoneAccess,
  isScreenAskImage,
  isScreenAskReplies,
  isScreenAskSnapshot,
  isScreenAskTarget,
  isScreenAskWorkspace,
  isScreenAssistantLiveEvent,
  isScreenAssistantView,
  type MicrophoneAccess,
  type ScreenAskImage,
  type ScreenAskLaunch,
  type ScreenAskReplies,
  type ScreenAskTarget,
  type ScreenAssistantLiveEvent,
  type ScreenAssistantView,
  type ScreenShortcutStatuses,
} from "@openbot/contracts/ipc";
import { isDynamicRecord } from "@openbot/contracts/runtime-values";
import { decodeGlobalShortcutStatus } from "./shortcut-decoding";

export function decodeScreenShortcuts(value: unknown): ScreenShortcutStatuses {
  if (!isDynamicRecord(value)) throw new Error("Invalid screen shortcut settings.");
  return {
    askScreen: decodeGlobalShortcutStatus(value.askScreen),
    screenMode: decodeGlobalShortcutStatus(value.screenMode),
  };
}

export function decodeMicrophoneAccess(value: unknown): MicrophoneAccess {
  if (isMicrophoneAccess(value)) return value;
  throw new Error("Invalid microphone access.");
}

export function decodeScreenSessionStarted(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  throw new Error("Invalid screen session state.");
}

export function decodeScreenAssistantView(value: unknown): ScreenAssistantView {
  if (isScreenAssistantView(value)) return value;
  throw new Error("Invalid screen assistant view.");
}

export function decodeScreenAssistantLiveEvent(value: unknown): ScreenAssistantLiveEvent {
  if (isScreenAssistantLiveEvent(value)) return value;
  throw new Error("Invalid screen assistant live voice event.");
}

export function decodeScreenAskImage(value: unknown): ScreenAskImage {
  if (isScreenAskImage(value)) return value;
  throw new Error("Invalid screen area image.");
}

export function decodeScreenAskLaunch(value: unknown): ScreenAskLaunch {
  if (isDynamicRecord(value) && value.mode === "quick" && isScreenAskWorkspace(value.workspace) && !("image" in value))
    return { mode: "quick", workspace: value.workspace };
  if (isScreenAskSnapshot(value) && !("mode" in value)) return value;
  throw new Error("Invalid screen selection image.");
}

export function decodeScreenAskTarget(value: unknown): ScreenAskTarget | null {
  return value === null ? null : decodeScreenChat(value);
}

export function decodeScreenChat(value: unknown): ScreenAskTarget {
  if (isScreenAskTarget(value)) return value;
  throw new Error("Invalid screen question target.");
}

export function decodeScreenAskReplies(value: unknown): ScreenAskReplies {
  if (isScreenAskReplies(value)) return value;
  throw new Error("Invalid screen question replies.");
}

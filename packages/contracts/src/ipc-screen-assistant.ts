import { integerInRange, isBoundedString } from "./ipc-bounded-values";
import { isScreenAskRect, type ScreenAskRect } from "./ipc-screen-ask";
import { VOICE_LIVE_LIMITS } from "./ipc-voice";
import { isDynamicRecord, isOneOf, isValueArray } from "./runtime-values";
import {
  isScreenInkMark,
  isScreenReplyPosition,
  SCREEN_INK_LIMIT,
  type ScreenInkMark,
  type ScreenReplyPosition,
  screenInkColor,
} from "./screen-ink-v1";

export {
  isScreenInkMark,
  isScreenReplyPosition,
  SCREEN_INK_KINDS,
  SCREEN_INK_LIMIT,
  type ScreenInkMark,
  type ScreenReplyPosition,
  type ScreenReplySide,
  screenCoordinate,
  screenInkColor,
} from "./screen-ink-v1";

export const SCREEN_ASSISTANT_TEXT = 4_000;
export const SCREEN_REPLY_REGION_LIMIT = 64;
export const SCREEN_ASSISTANT_QUEUE_LIMIT = 12;
export const SCREEN_ASSISTANT_REPEAT_LIMIT = 300;

export type ScreenAssistantCommand =
  | { kind: "say"; text: string; voice?: true; utteranceId?: number }
  | { kind: "speech"; phase: "start" | "end" | "cancel"; utteranceId: number }
  | { kind: "accept" | "dismiss"; requestId: string }
  | { kind: "prepare" }
  | { kind: "clear" }
  | { kind: "clearQueue" };

export function isScreenAssistantCommand(value: unknown): value is ScreenAssistantCommand {
  if (!isDynamicRecord(value)) return false;
  const size = Object.keys(value).length;
  if (value.kind === "speech")
    return (
      size === 3 &&
      isOneOf(["start", "end", "cancel"], value.phase) &&
      integerInRange(value.utteranceId, 1, Number.MAX_SAFE_INTEGER)
    );
  if (value.kind === "say")
    return (
      (value.voice === true
        ? value.utteranceId === undefined
          ? size === 3
          : size === 4 && integerInRange(value.utteranceId, 1, Number.MAX_SAFE_INTEGER)
        : value.voice === undefined && size === 2) &&
      isBoundedString(value.text, SCREEN_ASSISTANT_TEXT) &&
      value.text.trim().length > 0
    );
  if (value.kind === "accept" || value.kind === "dismiss")
    return size === 2 && isBoundedString(value.requestId, 64) && value.requestId.length > 0;
  return (value.kind === "clear" || value.kind === "clearQueue" || value.kind === "prepare") && size === 1;
}

export interface ScreenAssistantLiveStart {
  sdp: string;
}

export type ScreenAssistantLiveEvent =
  | { type: "request"; sessionId: string; text: string }
  | { type: "ended"; sessionId: string; error: string | null };

export function isScreenAssistantLiveStart(value: unknown): value is ScreenAssistantLiveStart {
  return (
    isDynamicRecord(value) &&
    Object.keys(value).length === 1 &&
    isBoundedString(value.sdp, VOICE_LIVE_LIMITS.maximumSdpLength) &&
    value.sdp.length > 0
  );
}

export function isScreenAssistantLiveEvent(value: unknown): value is ScreenAssistantLiveEvent {
  if (!isDynamicRecord(value) || Object.keys(value).length !== 3 || !isBoundedString(value.sessionId, 64)) return false;
  if (value.type === "request")
    return isBoundedString(value.text, SCREEN_ASSISTANT_TEXT) && value.text.trim().length > 0;
  return value.type === "ended" && (value.error === null || isBoundedString(value.error, 2_000));
}

export interface ScreenAssistantView {
  busy: boolean;
  title: string;
  model: string;
  error: string | null;
  panelBottom?: number;
  replyLayout?: { panel: ScreenAskRect; workArea: ScreenAskRect };
  queued?: number;
  progress?: { position: number; total: number } | null;
  reply: {
    text: string;
    color: string | null;
    size: number;
    position?: ScreenReplyPosition;
    avoid?: ScreenAskRect[];
  } | null;
  confirmation: { requestId: string; text: string } | null;
  marks: ScreenInkMark[];
}

export function isScreenAssistantView(value: unknown): value is ScreenAssistantView {
  if (!isDynamicRecord(value)) return false;
  const hasPanel = Object.hasOwn(value, "panelBottom");
  const hasLayout = Object.hasOwn(value, "replyLayout");
  const hasQueue = Object.hasOwn(value, "queued");
  const hasProgress = Object.hasOwn(value, "progress");
  if (Object.keys(value).length !== 7 + Number(hasPanel) + Number(hasQueue) + Number(hasProgress) + Number(hasLayout))
    return false;
  if (hasPanel && !integerInRange(value.panelBottom, 0, 65535)) return false;
  const layout = value.replyLayout;
  if (
    hasLayout &&
    !(
      isDynamicRecord(layout) &&
      Object.keys(layout).length === 2 &&
      isScreenAskRect(layout.panel) &&
      Object.keys(layout.panel).length === 4 &&
      isScreenAskRect(layout.workArea) &&
      Object.keys(layout.workArea).length === 4
    )
  )
    return false;
  if (hasQueue && !integerInRange(value.queued, 0, SCREEN_ASSISTANT_QUEUE_LIMIT)) return false;
  const { progress } = value;
  if (
    hasProgress &&
    progress !== null &&
    !(
      isDynamicRecord(progress) &&
      Object.keys(progress).length === 2 &&
      integerInRange(progress.total, 2, SCREEN_ASSISTANT_REPEAT_LIMIT) &&
      integerInRange(progress.position, 1, progress.total)
    )
  )
    return false;
  const { reply, confirmation, marks } = value;
  return (
    typeof value.busy === "boolean" &&
    isBoundedString(value.title, 64) &&
    isBoundedString(value.model, 128) &&
    (value.error === null || isBoundedString(value.error, 2_000)) &&
    (reply === null ||
      (isDynamicRecord(reply) &&
        Object.keys(reply).length ===
          3 + Number(Object.hasOwn(reply, "position")) + Number(Object.hasOwn(reply, "avoid")) &&
        (!Object.hasOwn(reply, "avoid") ||
          (isValueArray(reply.avoid) &&
            reply.avoid.length <= SCREEN_REPLY_REGION_LIMIT &&
            reply.avoid.every((area) => isScreenAskRect(area) && Object.keys(area).length === 4))) &&
        (!Object.hasOwn(reply, "position") || isScreenReplyPosition(reply.position)) &&
        isBoundedString(reply.text, 2_000) &&
        (reply.color === null || screenInkColor(reply.color)) &&
        integerInRange(reply.size, 10, 128))) &&
    (confirmation === null ||
      (isDynamicRecord(confirmation) &&
        Object.keys(confirmation).length === 2 &&
        isBoundedString(confirmation.requestId, 64) &&
        confirmation.requestId.length > 0 &&
        isBoundedString(confirmation.text, 300) &&
        confirmation.text.trim().length > 0)) &&
    isValueArray(marks) &&
    marks.length <= SCREEN_INK_LIMIT &&
    marks.every(isScreenInkMark)
  );
}

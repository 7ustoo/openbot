import { integerInRange, isBoundedString, isIdentifier } from "../ipc-bounded-values";
import { isDynamicRecord, isValueArray } from "../runtime-values";
import { isScreenInkMark, isScreenReplyPosition, SCREEN_INK_LIMIT, type ScreenReplyPosition } from "../screen-ink-v1";
import { adminRoute, empty, fields, identifier, type OptionalRouteCodec, oneOf, string } from "./admin-wire";

export const SCREEN_ASSISTANT_CAPABILITY = "screen-assistant-v1";
export const SCREEN_ASSISTANT_ROUTE = "/v1/screen-assistant/step";
export const SCREEN_ASSISTANT_PREPARE_CAPABILITY = "screen-assistant-prepare-v1";
export const SCREEN_ASSISTANT_PREPARE_ROUTE = "/v1/screen-assistant/prepare";
export const SCREEN_ASSISTANT_INK_CAPABILITY = "screen-assistant-ink-v1";
export const SCREEN_ASSISTANT_REPLY_CAPABILITY = "screen-assistant-reply-v1";
export const SCREEN_ASSISTANT_INK_ROUTE = "/v1/screen-assistant/ink";
export const SCREEN_ASSISTANT_PROMPT_LIMIT = 32_000;
export const SCREEN_ASSISTANT_IMAGE_LIMIT = 740_000;
export const SCREEN_ASSISTANT_REPLY_LIMIT = 20_000;

export interface ScreenAssistantStep {
  agentId: string;
  prompt: string;
  image?: string;
  model?: "agent";
}

export interface ScreenAssistantPreparation {
  agentId: string;
  model?: "agent";
}

export interface ScreenAssistantAnswer {
  model: string;
  text: string;
}

export interface ScreenAssistantInkEvent {
  type: "screen-assistant-ink";
  requestId: string;
  sequence: number;
  text: string;
}

export interface ScreenReplyPreview {
  reply: string;
  replyPosition?: ScreenReplyPosition;
}

export type ScreenAssistantPreviewEvent =
  | ScreenAssistantInkEvent
  | {
      type: "screen-assistant-reply";
      requestId: string;
      sequence: number;
      preview: ScreenReplyPreview | null;
    };

const answer = fields({ model: identifier, text: string(SCREEN_ASSISTANT_REPLY_LIMIT) });

export const SCREEN_ASSISTANT_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [SCREEN_ASSISTANT_PREPARE_ROUTE, adminRoute(fields({ agentId: identifier }, { model: oneOf("agent") }), empty)],
  [SCREEN_ASSISTANT_INK_ROUTE, adminRoute(parseScreenAssistantInk, answer)],
  [
    SCREEN_ASSISTANT_ROUTE,
    adminRoute(
      fields(
        { agentId: identifier, prompt: string(SCREEN_ASSISTANT_PROMPT_LIMIT) },
        { image: string(SCREEN_ASSISTANT_IMAGE_LIMIT), model: oneOf("agent") },
      ),
      answer,
    ),
  ],
]);

export function parseScreenAssistantInk(value: unknown) {
  if (
    !isDynamicRecord(value) ||
    Object.keys(value).length !== 4 ||
    !isIdentifier(value.requestId) ||
    !value.requestId.trim() ||
    !integerInRange(value.width, 1, 16_384) ||
    !integerInRange(value.height, 1, 16_384)
  )
    throw new Error("Invalid screen assistant drawing request.");
  const { requestId, width, height } = value;
  return { requestId, width, height, step: { ...parseScreenAssistantStep(value.step) } };
}

function isDrawingText(text: unknown): text is string {
  if (text === "") return true;
  if (!isBoundedString(text, SCREEN_ASSISTANT_REPLY_LIMIT)) return false;
  let data: unknown;
  try {
    data = JSON.parse(text);
    if (
      !isDynamicRecord(data) ||
      Object.keys(data).length !== 2 ||
      data.mode !== "done" ||
      !isValueArray(data.marks) ||
      !data.marks.length ||
      data.marks.length > SCREEN_INK_LIMIT
    )
      return false;
    const ids = new Set<string>();
    for (const mark of data.marks) {
      if (!isScreenInkMark(mark) || mark.kind === "pointer" || ids.has(mark.id)) return false;
      ids.add(mark.id);
    }
    return true;
  } catch {
    return false;
  }
}

export function screenAssistantInkEvent(value: unknown): ScreenAssistantInkEvent | null {
  if (!isDynamicRecord(value) || value.type !== "screen-assistant-ink") return null;
  const { requestId, sequence, text } = value;
  if (
    Object.keys(value).length !== 4 ||
    !isIdentifier(requestId) ||
    !requestId.trim() ||
    !integerInRange(sequence, 1, Number.MAX_SAFE_INTEGER) ||
    !isDrawingText(text)
  )
    throw new Error("Invalid screen assistant drawing event.");
  return { type: value.type, requestId, sequence, text };
}

function isReplyPreview(value: unknown): value is ScreenReplyPreview {
  return (
    isDynamicRecord(value) &&
    isBoundedString(value.reply, 2000) &&
    !!value.reply.trim() &&
    (Object.hasOwn(value, "replyPosition")
      ? Object.keys(value).length === 2 && isScreenReplyPosition(value.replyPosition)
      : Object.keys(value).length === 1)
  );
}

export function screenAssistantPreviewEvent(value: unknown): ScreenAssistantPreviewEvent | null {
  if (!isDynamicRecord(value) || value.type !== "screen-assistant-reply") return screenAssistantInkEvent(value);
  const { requestId, sequence, preview } = value;
  if (
    Object.keys(value).length !== 4 ||
    !isIdentifier(requestId) ||
    !requestId.trim() ||
    !integerInRange(sequence, 1, Number.MAX_SAFE_INTEGER) ||
    (preview !== null && !isReplyPreview(preview))
  )
    throw new Error("Invalid screen assistant reply event.");
  return { type: value.type, requestId, sequence, preview };
}

export function parseScreenAssistantPreparation(value: unknown): ScreenAssistantPreparation {
  if (
    !isDynamicRecord(value) ||
    Object.keys(value).some((key) => key !== "agentId" && key !== "model") ||
    !isIdentifier(value.agentId) ||
    (value.model !== undefined && value.model !== "agent")
  )
    throw new Error("Invalid screen assistant preparation.");
  return { agentId: value.agentId, ...(value.model ? { model: value.model } : {}) };
}

export function parseScreenAssistantStep(value: unknown): ScreenAssistantStep {
  if (
    !isDynamicRecord(value) ||
    Object.keys(value).some((key) => key !== "agentId" && key !== "prompt" && key !== "image" && key !== "model") ||
    !isIdentifier(value.agentId) ||
    (value.model !== undefined && value.model !== "agent") ||
    !isBoundedString(value.prompt, SCREEN_ASSISTANT_PROMPT_LIMIT) ||
    !value.prompt.trim() ||
    (value.image !== undefined &&
      (!isBoundedString(value.image, SCREEN_ASSISTANT_IMAGE_LIMIT) ||
        !/^\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(value.image) ||
        value.image.length % 4 !== 0))
  )
    throw new Error("Invalid screen assistant step.");
  return {
    agentId: value.agentId,
    prompt: value.prompt,
    ...(value.image ? { image: value.image } : {}),
    ...(value.model ? { model: value.model } : {}),
  };
}

export function decodeScreenAssistantAnswer(value: unknown): ScreenAssistantAnswer {
  if (
    !isDynamicRecord(value) ||
    Object.keys(value).length !== 2 ||
    !isIdentifier(value.model) ||
    !isBoundedString(value.text, SCREEN_ASSISTANT_REPLY_LIMIT) ||
    !value.text.trim()
  )
    throw new Error("Invalid screen assistant response.");
  return { model: value.model, text: value.text };
}

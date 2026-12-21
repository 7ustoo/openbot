import { INPUT_LIMITS } from "./input-limits";
import {
  AGENT_DOCK_LIMITS,
  AGENT_DOCK_WAIT_REASONS,
  type AgentDockAgent,
  type AgentDockMessage,
  type AgentDockWaitReason,
  isAgentDockAgent,
  isAgentDockMessage,
} from "./ipc-agent-dock";
import { type AgentModelId, isAgentModel } from "./ipc-agent-identity";
import type { ChatWindowTarget } from "./ipc-app-auth";
import { integerInRange, isBoundedString, isIdentifier } from "./ipc-bounded-values";
import { type GlobalShortcutKey, type GlobalShortcutStatus, isGlobalShortcutKey } from "./ipc-global-shortcut";
import { isBoolean, isDynamicRecord, isOneOf, isValueArray } from "./runtime-values";
import { screenInkColor } from "./screen-ink-v1";

export const SCREEN_ASK_FILE = "screen-selection.png";
export const SCREEN_ASK_MAX_PIXELS = 4096 * 2160;

export interface ScreenShortcutStatuses {
  askScreen: GlobalShortcutStatus;
  screenMode: GlobalShortcutStatus;
}

export const GLIDE_AGENT_MODEL = "agent";
export type GlideModel = typeof GLIDE_AGENT_MODEL | AgentModelId;
export const GLIDE_REPLY_SIZES = [14, 18, 24, 32] as const;
export const GLIDE_REPLY_COLORS = ["#FFFFFF", "#FFD60A", "#64D2FF", "#30D158", "#FF9F0A", "#FF6482"] as const;

export interface GlidePreferences {
  microphone: boolean;
  screen: boolean;
  replySize: number;
  replyColor: string | null;
  model: GlideModel;
  fastMode: boolean;
  liveVoice: boolean;
  agent: ChatWindowTarget | null;
}

export const DEFAULT_GLIDE_PREFERENCES: GlidePreferences = {
  microphone: true,
  screen: true,
  replySize: 18,
  replyColor: null,
  model: GLIDE_AGENT_MODEL,
  fastMode: true,
  liveVoice: false,
  agent: null,
};

export function isGlidePreferences(value: unknown): value is GlidePreferences {
  return (
    isDynamicRecord(value) &&
    Object.keys(value).length === 8 &&
    isBoolean(value.microphone) &&
    isBoolean(value.screen) &&
    integerInRange(value.replySize, 10, 128) &&
    (value.replyColor === null || screenInkColor(value.replyColor)) &&
    isAgentModel(value.model) &&
    isBoolean(value.fastMode) &&
    isBoolean(value.liveVoice) &&
    (value.agent === null || isGlideAgent(value.agent))
  );
}

function isGlideAgent(value: unknown): value is ChatWindowTarget {
  return (
    isDynamicRecord(value) &&
    Object.keys(value).length === 2 &&
    isIdentifier(value.serverId) &&
    isIdentifier(value.agentId)
  );
}

export const MICROPHONE_ACCESS = ["granted", "denied", "restricted", "not-determined", "unknown"] as const;
export type MicrophoneAccess = (typeof MICROPHONE_ACCESS)[number];

export function isMicrophoneAccess(value: unknown): value is MicrophoneAccess {
  return isOneOf(MICROPHONE_ACCESS, value);
}

export interface ScreenAskWorkspace extends ChatWindowTarget {
  serverName: string;
  agents: (AgentDockAgent & { mainChat?: boolean })[];
  shortcut: GlobalShortcutKey | null;
  modeShortcut?: GlobalShortcutKey | null;
  glide?: GlidePreferences;
}

export interface ScreenAskRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScreenAskDraft extends ChatWindowTarget {
  text: string;
}

export function isScreenAskDraft(value: unknown): value is ScreenAskDraft {
  return (
    isDynamicRecord(value) &&
    isIdentifier(value.serverId) &&
    isIdentifier(value.agentId) &&
    isBoundedString(value.text, INPUT_LIMITS.messageText)
  );
}

export interface ScreenAskImage {
  bgra: Uint8Array;
  width: number;
  height: number;
}

export interface ScreenAskSession extends ChatWindowTarget {
  area: ScreenAskRect;
  covers: ScreenAskRect[];
}

export interface ScreenAskSnapshot {
  draft?: string;
  workspace: ScreenAskWorkspace;
  image: ScreenAskImage;
  workArea: ScreenAskRect;
  cursor: { x: number; y: number };
}

export type ScreenAskLaunch = ScreenAskSnapshot | { mode: "quick"; workspace: ScreenAskWorkspace };

export interface ScreenAskTarget extends ChatWindowTarget {
  messageId: string;
}

export interface ScreenAskChat extends ScreenAskTarget {
  selection: ScreenAskRect | null;
}

const REPLY_STATES = ["working", "queued", "failed", "unavailable", "idle"] as const;

export interface ScreenAskReplies extends ScreenAskTarget {
  running?: { deliveryId: string; turnId: string };
  messages: AgentDockMessage[];
  state: (typeof REPLY_STATES)[number];
  wait: AgentDockWaitReason | null;
}

export function isScreenAskWorkspace(value: unknown): value is ScreenAskWorkspace {
  return (
    isDynamicRecord(value) &&
    isIdentifier(value.serverId) &&
    isBoundedString(value.serverName, AGENT_DOCK_LIMITS.displayLabel) &&
    isIdentifier(value.agentId) &&
    (value.shortcut === null || isGlobalShortcutKey(value.shortcut)) &&
    (value.modeShortcut === undefined || value.modeShortcut === null || isGlobalShortcutKey(value.modeShortcut)) &&
    (value.glide === undefined || isGlidePreferences(value.glide)) &&
    isValueArray(value.agents) &&
    value.agents.length <= INPUT_LIMITS.hostAgents &&
    value.agents.every(
      (agent): agent is ScreenAskWorkspace["agents"][number] =>
        isDynamicRecord(agent) &&
        (agent.mainChat === undefined || isBoolean(agent.mainChat)) &&
        isAgentDockAgent(agent),
    ) &&
    value.agents.some((agent) => agent.id === value.agentId)
  );
}

export function isScreenAskRect(value: unknown): value is ScreenAskRect {
  const max = AGENT_DOCK_LIMITS.inputExtent;
  return (
    isDynamicRecord(value) &&
    integerInRange(value.x, 0, max) &&
    integerInRange(value.y, 0, max) &&
    integerInRange(value.width, 1, max) &&
    integerInRange(value.height, 1, max)
  );
}

export function isScreenAskSession(value: unknown): value is ScreenAskSession {
  return (
    isDynamicRecord(value) &&
    isIdentifier(value.serverId) &&
    isIdentifier(value.agentId) &&
    isScreenAskRect(value.area) &&
    isValueArray(value.covers) &&
    value.covers.length <= 256 &&
    value.covers.every(isScreenAskRect)
  );
}

export function isScreenAskImage(value: unknown): value is ScreenAskImage {
  return (
    isDynamicRecord(value) &&
    integerInRange(value.width, 1, AGENT_DOCK_LIMITS.inputExtent) &&
    integerInRange(value.height, 1, AGENT_DOCK_LIMITS.inputExtent) &&
    value.width * value.height <= SCREEN_ASK_MAX_PIXELS &&
    value.bgra instanceof Uint8Array &&
    value.bgra.length === value.width * value.height * 4
  );
}

export function isScreenAskSnapshot(value: unknown): value is ScreenAskSnapshot {
  return (
    isDynamicRecord(value) &&
    isScreenAskWorkspace(value.workspace) &&
    (value.draft === undefined || isBoundedString(value.draft, INPUT_LIMITS.messageText)) &&
    isScreenAskImage(value.image) &&
    isScreenAskRect(value.workArea) &&
    isDynamicRecord(value.cursor) &&
    integerInRange(value.cursor.x, 0, AGENT_DOCK_LIMITS.inputExtent) &&
    integerInRange(value.cursor.y, 0, AGENT_DOCK_LIMITS.inputExtent)
  );
}

export function isScreenAskTarget(value: unknown): value is ScreenAskTarget {
  return (
    isDynamicRecord(value) &&
    isIdentifier(value.serverId) &&
    isIdentifier(value.agentId) &&
    isIdentifier(value.messageId)
  );
}

export function isScreenAskChat(value: unknown): value is ScreenAskChat {
  return (
    isDynamicRecord(value) && (value.selection === null || isScreenAskRect(value.selection)) && isScreenAskTarget(value)
  );
}

export function isScreenAskReplies(value: unknown): value is ScreenAskReplies {
  return (
    isDynamicRecord(value) &&
    isOneOf(REPLY_STATES, value.state) &&
    (value.running === undefined ||
      (isDynamicRecord(value.running) &&
        isIdentifier(value.running.deliveryId) &&
        isIdentifier(value.running.turnId))) &&
    (value.wait === null || isOneOf(AGENT_DOCK_WAIT_REASONS, value.wait)) &&
    Array.isArray(value.messages) &&
    value.messages.length <= AGENT_DOCK_LIMITS.messages &&
    value.messages.every(isAgentDockMessage) &&
    isScreenAskTarget(value)
  );
}

export function screenAskPanel(
  area: ScreenAskRect,
  selection: ScreenAskRect,
  size: { width: number; height: number },
): ScreenAskRect {
  const gap = 12;
  const left = area.x + gap;
  const top = area.y + gap;
  const right = area.x + area.width - gap;
  const bottom = area.y + area.height - gap;
  const width = Math.max(1, Math.min(size.width, right - left));
  const height = Math.max(1, Math.min(size.height, bottom - top));
  const center = selection.x + Math.round((selection.width - width) / 2);
  const x = Math.max(left, Math.min(center, right - width));
  const below = selection.y + selection.height + gap;
  const above = selection.y - height - gap;
  if (below + height <= bottom) return { x, y: below, width, height };
  if (above >= top) return { x, y: above, width, height };
  const y = Math.max(top, Math.min(selection.y, bottom - height));
  const after = selection.x + selection.width + gap;
  const before = selection.x - width - gap;
  if (after + width <= right) return { x: after, y, width, height };
  if (before >= left) return { x: before, y, width, height };
  return { x, y: bottom - below >= selection.y - top ? bottom - height : top, width, height };
}

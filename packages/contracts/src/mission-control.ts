import { INPUT_LIMITS } from "./input-limits";
import { isBoolean, isDynamicRecord, isNumber, isString } from "./runtime-values";

export const DEFAULT_MISSION_CONTROL_URL = "https://142-132-176-120.sslip.io/";
export const DASHBOARD_MISSION_CONTROL_VIEW = ":mission-control";
export const MISSION_CONTROL_PARTITION = "persist:openbot-mission-control";

export interface MissionControlBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MissionControlShowInput {
  url: string;
  bounds: MissionControlBounds;
}

export interface MissionControlState {
  url: string;
  loading: boolean;
}

export function parseMissionControlUrl(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === "" || trimmed.length > INPUT_LIMITS.browserUrl) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  if (parsed.username !== "" || parsed.password !== "") return null;
  return parsed.toString();
}

export function isMissionControlBounds(value: unknown): value is MissionControlBounds {
  if (!isDynamicRecord(value)) return false;
  return (
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.width) &&
    isFiniteNumber(value.height) &&
    value.width >= 0 &&
    value.height >= 0
  );
}

export function isMissionControlShowInput(value: unknown): value is MissionControlShowInput {
  if (!isDynamicRecord(value) || !isString(value.url)) return false;
  return parseMissionControlUrl(value.url) !== null && isMissionControlBounds(value.bounds);
}

export function isMissionControlState(value: unknown): value is MissionControlState {
  return isDynamicRecord(value) && isString(value.url) && isBoolean(value.loading);
}

function isFiniteNumber(value: unknown): value is number {
  return isNumber(value) && Number.isFinite(value);
}

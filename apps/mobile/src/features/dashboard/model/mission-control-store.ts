import { DEFAULT_MISSION_CONTROL_URL, parseMissionControlUrl } from "@openbot/contracts/mission-control";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

const urlKey = "openbot.mobile.mission-control-url.v1";
const openKey = "openbot.mobile.mission-control-open.v1";

function readUrl(): string | null {
  try {
    const stored = SecureStore.getItem(urlKey);
    if (stored === null) return DEFAULT_MISSION_CONTROL_URL;
    if (stored === "") return null;
    return parseMissionControlUrl(stored);
  } catch {
    return DEFAULT_MISSION_CONTROL_URL;
  }
}

function readOpen(): boolean {
  try {
    const stored = SecureStore.getItem(openKey);
    if (stored === null) return true;
    return stored === "true";
  } catch {
    return true;
  }
}

export const useMissionControlUrl = create<{ url: string | null }>(() => ({ url: readUrl() }));
export const useMissionControlOpen = create<{ open: boolean }>(() => ({ open: readOpen() }));

export function saveMissionControlUrl(url: string | null): void {
  const parsed = url === null ? null : parseMissionControlUrl(url);
  useMissionControlUrl.setState({ url: parsed });
  SecureStore.setItemAsync(urlKey, parsed ?? "").catch(() => undefined);
  if (parsed === null) selectMissionControl(false);
}

export function selectMissionControl(open: boolean): void {
  useMissionControlOpen.setState({ open });
  SecureStore.setItemAsync(openKey, String(open)).catch(() => undefined);
}

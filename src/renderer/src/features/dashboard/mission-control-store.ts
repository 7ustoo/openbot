import {
  DASHBOARD_MISSION_CONTROL_VIEW,
  DEFAULT_MISSION_CONTROL_URL,
  parseMissionControlUrl,
} from "@openbot/contracts/mission-control";
import { createEffect, createSignal, untrack } from "solid-js";

const urlKey = "openbot:mission-control-url";
const viewKey = (serverId: string) => `openbot:mission-control-open:${serverId}`;

export function createMissionControlStore(serverId: () => string) {
  const [url, setUrl] = createSignal<string | null>(readUrl());
  const [open, setOpen] = createSignal(readOpen(untrack(serverId)));
  const [currentUrl, setCurrentUrl] = createSignal(url() ?? "");

  createEffect(serverId, (server) => {
    setOpen(readOpen(server));
  });

  const saveUrl = (next: string | null) => {
    const parsed = next === null ? null : parseMissionControlUrl(next);
    setUrl(parsed);
    writeUrl(parsed);
    if (parsed === null) setOpenState(untrack(serverId), false, setOpen);
    else setCurrentUrl(parsed);
  };

  const select = (shown: boolean) => {
    setOpenState(untrack(serverId), shown, setOpen);
  };

  return {
    url,
    open,
    currentUrl,
    setCurrentUrl,
    saveUrl,
    select,
    view: DASHBOARD_MISSION_CONTROL_VIEW,
  };
}

function readUrl(): string | null {
  try {
    const stored = localStorage.getItem(urlKey);
    if (stored === null) return DEFAULT_MISSION_CONTROL_URL;
    if (stored === "") return null;
    return parseMissionControlUrl(stored);
  } catch {
    return DEFAULT_MISSION_CONTROL_URL;
  }
}

function writeUrl(url: string | null): void {
  try {
    localStorage.setItem(urlKey, url ?? "");
  } catch {}
}

function readOpen(serverId: string): boolean {
  try {
    const stored = localStorage.getItem(viewKey(serverId));
    if (stored === null) return true;
    return stored === "true";
  } catch {
    return true;
  }
}

function setOpenState(serverId: string, open: boolean, setOpen: (value: boolean) => void): void {
  setOpen(open);
  try {
    localStorage.setItem(viewKey(serverId), String(open));
  } catch {}
}

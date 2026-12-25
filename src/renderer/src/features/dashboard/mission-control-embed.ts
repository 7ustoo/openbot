import type { MissionControlBounds } from "@openbot/contracts/mission-control";
import { createEffect, onCleanup } from "solid-js";

export function missionControlNativeAvailable(): boolean {
  return "openbot" in window && typeof window.openbot?.missionControl?.show === "function";
}

export function bindMissionControlNativeSlot(options: {
  url: () => string | null;
  open: () => boolean;
  onUrl: (url: string) => void;
}): (element: HTMLElement | null) => void {
  let slot: HTMLElement | null = null;
  let frame = 0;
  const observer = new ResizeObserver(() => schedule());

  const hide = () => {
    if (!missionControlNativeAvailable()) return;
    void window.openbot.missionControl.hide().catch(() => undefined);
  };

  const sync = () => {
    frame = 0;
    const url = options.url();
    if (!missionControlNativeAvailable() || !options.open() || url === null || slot === null || !slot.isConnected) {
      hide();
      return;
    }
    const bounds = readBounds(slot);
    if (bounds.width < 1 || bounds.height < 1) {
      hide();
      return;
    }
    void window.openbot.missionControl.show({ url, bounds }).catch(() => undefined);
  };

  const schedule = () => {
    if (frame !== 0) return;
    frame = requestAnimationFrame(sync);
  };

  const stopState = missionControlNativeAvailable()
    ? window.openbot.missionControl.onState((state) => {
        if (state.url) options.onUrl(state.url);
      })
    : () => undefined;

  window.addEventListener("resize", schedule);
  createEffect(
    () => ({ url: options.url(), open: options.open() }),
    () => {
      schedule();
    },
  );
  onCleanup(() => {
    if (frame !== 0) cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("resize", schedule);
    stopState();
    hide();
  });

  return (element) => {
    if (slot) observer.unobserve(slot);
    slot = element;
    if (slot) observer.observe(slot);
    schedule();
  };
}

export function reloadMissionControl(): void {
  if (!missionControlNativeAvailable()) return;
  void window.openbot.missionControl.reload().catch(() => undefined);
}

export function navigateMissionControl(url: string): void {
  if (!missionControlNativeAvailable()) return;
  void window.openbot.missionControl.navigate(url).catch(() => undefined);
}

function readBounds(element: HTMLElement): MissionControlBounds {
  const rect = element.getBoundingClientRect();
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

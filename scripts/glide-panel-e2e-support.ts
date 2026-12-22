import { isGlideModel, isGlidePreferences } from "@openbot/contracts/ipc";
import type { Frame, Page } from "playwright-core";

type GlideScope = Page | Frame;

const CLEAR = "Clear drawings and reply";

export async function glideReady(scope: GlideScope): Promise<boolean> {
  return scope.getByRole("button", { name: "Close Glide", exact: true }).isVisible();
}

export async function glideCanClear(scope: GlideScope): Promise<boolean> {
  return scope.getByRole("button", { name: CLEAR, exact: true }).isVisible();
}

export async function glideClear(scope: GlideScope): Promise<void> {
  await scope.getByRole("button", { name: CLEAR, exact: true }).click();
}

export async function openTestGlide(page: Page, provider?: string) {
  const { serverId, settings } = await page.evaluate(async () => {
    const server = (await window.openbot.servers.list()).find((item) => item.active);
    if (
      server?.state !== "online" ||
      (server.kind === "remote" && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(server.apiUrl ?? "").hostname))
    )
      throw new Error("Use a local development host.");
    const host = await (await fetch("/src/features/screen-ask/ScreenAskHost.tsx")).text();
    const loadedPreference = host.match(/"(\/src\/features\/screen-ask\/glide-preference\.ts[^"]*)"/)?.[1];
    if (!loadedPreference) throw new Error("The Glide preferences are not loaded.");
    const settings = (await import(loadedPreference)).glidePreferences();
    return { serverId: server.id, settings };
  });
  if (!isGlidePreferences(settings) || settings.screen || settings.input !== "type")
    throw new Error("In Settings > Glide, turn off screen access and choose typing.");
  const models = (await page.evaluate((id) => window.openbot.agent.listModels(id), serverId)).filter(isGlideModel);
  const model = settings.model;
  if (provider && !models.some((option) => option.id === model && option.provider === provider))
    throw new Error("Select the requested provider's model in Settings > Glide.");
  await page.evaluate((serverId) => window.openbot.screenAsk.openMode({ serverId }), serverId);
  return { model, models };
}

export async function glideTextField(scope: GlideScope) {
  const field = scope.getByRole("textbox");
  await field.waitFor({ timeout: 5000 });
  return field;
}

export async function glideWaitForInputBubble(scope: GlideScope) {
  await scope.waitForFunction(
    () => {
      const bar = document.querySelector(".screen-assistant-bar");
      const entry = document.querySelector(".screen-assistant-entry");
      if (!bar || !entry) return false;
      const toolbar = bar.getBoundingClientRect();
      const bubble = entry.getBoundingClientRect();
      return (
        getComputedStyle(entry).opacity === "1" &&
        toolbar.width === bubble.width &&
        toolbar.left === bubble.left &&
        bubble.top === toolbar.bottom + 8 &&
        bubble.height === 40 &&
        bubble.bottom < innerHeight
      );
    },
    undefined,
    { timeout: 3000 },
  );
}

export async function glideWaitForSend(scope: GlideScope) {
  await scope.waitForFunction(
    () => {
      const input = document.querySelector(".screen-assistant-field input");
      return input instanceof HTMLInputElement && input.value === "";
    },
    undefined,
    { timeout: 6000 },
  );
}

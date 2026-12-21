import type { Frame, Page } from "playwright-core";

type GlideScope = Page | Frame;

const SHARE = "Allow screen control";
const UNSHARE = "Stop screen control";
const TYPE = "Type a request";
const CLEAR = "Clear drawings and reply";

function shareButton(scope: GlideScope) {
  return scope.getByRole("button", { name: new RegExp(`^(?:${SHARE}|${UNSHARE})$`) });
}

export async function glideReady(scope: GlideScope): Promise<boolean> {
  return scope.getByRole("button", { name: TYPE, exact: true }).isVisible();
}

export async function glideSharing(scope: GlideScope): Promise<boolean> {
  return (await shareButton(scope).getAttribute("aria-pressed")) === "true";
}

export async function glideCanClear(scope: GlideScope): Promise<boolean> {
  return scope.getByRole("button", { name: CLEAR, exact: true }).isVisible();
}

export async function glideToggleShare(scope: GlideScope): Promise<void> {
  await shareButton(scope).click();
}

export async function glideUntilSharing(scope: GlideScope, on: boolean, timeoutMs = 15_000): Promise<void> {
  await scope
    .getByRole("button", { name: on ? UNSHARE : SHARE, exact: true, pressed: on })
    .waitFor({ timeout: timeoutMs });
}

export async function glideClear(scope: GlideScope): Promise<void> {
  await scope.getByRole("button", { name: CLEAR, exact: true }).click();
}

export async function glideType(scope: GlideScope): Promise<void> {
  await scope.getByRole("button", { name: TYPE, exact: true }).click();
}

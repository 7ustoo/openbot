import { isDynamicRecord, isValueArray } from "@openbot/contracts/runtime-values";
import type { Point, Rectangle } from "electron";
import { elementFrames } from "./cua-driver-element-cursor";
import type { AssistantTarget } from "./screen-assistant-desktop";
import type { AssistantAction, AssistantImageSize, ButtonPosition } from "./screen-assistant-plan";

export interface ScreenButton {
  name: string;
  token: string;
  revision: number;
  bounds: Rectangle;
  center: Point;
  enabled: boolean;
}

export function buttonName(label: string): string {
  return label.trim().replace(/\s+/gu, " ").toLowerCase();
}

export function buttonLabel(target: string): string {
  return buttonName(target)
    .replace(/^the /u, "")
    .replace(/(?: button)?(?: once)?$/u, "");
}

function localButton(name: string): boolean {
  return /^(?:search|find|find next|find previous|help|preview|zoom in|zoom out|reset zoom|show sidebar|hide sidebar|toggle sidebar|show details|hide details|full screen|exit full screen)$/u.test(
    name,
  );
}

export function localButtons(
  buttons: readonly ScreenButton[],
  targets: readonly string[],
  visible: (point: Point) => boolean,
) {
  const selected: ScreenButton[] = [];
  for (const target of targets) {
    const name = buttonLabel(target);
    if (!localButton(name)) return [];
    const button = namedButton(buttons, name);
    if (!button || selected.includes(button) || !visible(button.center)) return [];
    selected.push(button);
  }
  return selected;
}

function sameFrame(a: Rectangle, b: Rectangle) {
  return (
    Math.abs(a.x - b.x) <= 1 &&
    Math.abs(a.y - b.y) <= 1 &&
    Math.abs(a.width - b.width) <= 1 &&
    Math.abs(a.height - b.height) <= 1
  );
}

function screenElements(result: unknown, target: AssistantTarget) {
  const state = isDynamicRecord(result) ? result.structuredContent : null;
  if (
    !isDynamicRecord(state) ||
    state.pid !== target.pid ||
    state.window_id !== target.windowId ||
    state.window_title !== target.title ||
    state.truncated !== false ||
    state.degraded ||
    !isValueArray(state.elements) ||
    !state.elements.length ||
    state.elements.length > 400 ||
    state.returned_element_count !== state.elements.length ||
    state.total_element_count !== state.elements.length ||
    typeof state.snapshot_id !== "string" ||
    !/^s[0-9a-f]{8}$/u.test(state.snapshot_id) ||
    typeof state.ui_tree_revision !== "number" ||
    !Number.isSafeInteger(state.ui_tree_revision) ||
    state.ui_tree_revision < 0
  )
    return null;
  return { state, elements: state.elements, revision: state.ui_tree_revision };
}

export function windowWithoutTextField(result: unknown, target: AssistantTarget) {
  const tree = screenElements(result, target);
  return (
    !!tree &&
    tree.elements.every(
      (item) =>
        isDynamicRecord(item) &&
        typeof item.role === "string" &&
        !["AXTextField", "AXTextArea", "AXComboBox", "AXSecureTextField"].includes(item.role),
    )
  );
}

export function screenButtons(result: unknown, target: AssistantTarget, display: Rectangle): ScreenButton[] {
  const tree = screenElements(result, target);
  if (!tree) return [];
  const { state, elements, revision } = tree;
  const frames = elementFrames(state);
  if (!frames) return [];
  const buttons: ScreenButton[] = [];
  for (const entry of elements) {
    if (!isDynamicRecord(entry) || entry.role !== "AXButton") continue;
    const label = entry.title || entry.label;
    if (typeof label !== "string" || !label.trim() || label.length > 180) continue;
    const index = entry.element_index;
    if (
      typeof index !== "number" ||
      !Number.isSafeInteger(index) ||
      index < 0 ||
      entry.element_token !== `${state.snapshot_id}:${index}`
    )
      return [];
    const location = frames.get(index);
    if (!location || !sameFrame(location.window, target.bounds)) return [];
    const { x, y, width, height } = location.frame;
    const cx = x + width / 2;
    const cy = y + height / 2;
    const center = { x: (1000 * (cx - display.x)) / display.width, y: (1000 * (cy - display.y)) / display.height };
    const name = buttonName(label);
    const enabled =
      entry.enabled === true &&
      !entry.hidden &&
      isValueArray(entry.actions) &&
      entry.actions.includes("AXPress") &&
      (!entry.label || (typeof entry.label === "string" && buttonName(entry.label) === name)) &&
      cx >= target.bounds.x &&
      cx < target.bounds.x + target.bounds.width &&
      cy >= target.bounds.y &&
      cy < target.bounds.y + target.bounds.height;
    buttons.push({
      name,
      center,
      bounds: location.frame,
      token: entry.element_token,
      revision,
      enabled,
    });
  }
  return buttons;
}

export function namedButton(buttons: readonly ScreenButton[], name: string) {
  const matches = buttons.filter((button) => button.name === name);
  const candidate = matches.length === 1 ? matches[0] : null;
  if (!candidate?.enabled) return null;
  const { x, y, width, height } = candidate.bounds;
  return buttonAtPosition(buttons, x + width / 2, y + height / 2) === candidate ? candidate : null;
}

function buttonAtPosition(buttons: readonly ScreenButton[], x: number, y: number) {
  const found = buttons.filter(
    ({ bounds }) => x >= bounds.x && x < bounds.x + bounds.width && y >= bounds.y && y < bounds.y + bounds.height,
  );
  return found.length > 1 ? null : found[0];
}

export function buttonSequence(
  buttons: readonly ScreenButton[],
  request: string,
  count: number,
  labels: string[],
  size: AssistantImageSize,
  visible: (point: Point) => boolean,
): { names: string[]; positions?: ButtonPosition[] } {
  if (count < 2 || buttons.length < count) return { names: labels };
  let names = labels;
  if (!names.length && /\bbuttons in alphabetical order[.!?]?$/iu.test(request)) {
    const available = buttons.filter((button) => button.enabled && visible(button.center));
    if (available.length !== count || !available.every((button) => /^[a-z]+(?: [a-z]+)*$/u.test(button.name)))
      return { names };
    names = available.map((button) => button.name).sort();
  }
  if (names.length !== count || new Set(names).size !== count) return { names };
  const positions = [];
  for (const name of names) {
    const selected = namedButton(buttons, name);
    if (!selected || !visible(selected.center)) return { names };
    const { center } = selected;
    positions.push({ x: Math.round((center.x * size.width) / 1000), y: Math.round((center.y * size.height) / 1000) });
  }
  positions.sort((a, b) => a.y - b.y || a.x - b.x);
  return { names, positions };
}

export function bindButtons(
  buttons: readonly ScreenButton[],
  actions: readonly AssistantAction[],
  labels: readonly string[],
  display: Rectangle,
) {
  const bound: (ScreenButton | undefined)[] = [];
  for (const [index, action] of actions.entries()) {
    if (action.kind !== "click") continue;
    const label = labels[index];
    const at = buttonAtPosition(
      buttons,
      display.x + (action.x * display.width) / 1000,
      display.y + (action.y * display.height) / 1000,
    );
    if (at === null) return null;
    if (label && buttons.some((item) => item.name === label) && at?.name !== label) return null;
    if (!at) continue;
    if (namedButton(buttons, at.name) !== at || (labels.length && bound.includes(at))) return null;
    bound[index] = at;
  }
  return bound;
}

export function matchingButton(buttons: readonly ScreenButton[], previous: ScreenButton) {
  const next = namedButton(buttons, previous.name);
  return previous.enabled && next && sameFrame(previous.bounds, next.bounds) ? next : null;
}

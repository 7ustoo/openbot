import type { Point, Rectangle } from "electron";
import { type AnnotationSurface, visiblePoint } from "./screen-assistant-annotation";
import type { AssistantAction } from "./screen-assistant-plan";

type Scroll = Pick<Extract<AssistantAction, { kind: "scroll" }>, "direction" | "amount">;
export type LocalCommand = AssistantAction[] | Scroll;

const counts = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

export function navigationKey(action: AssistantAction): boolean {
  if (action.kind !== "key") return false;
  if (action.modifiers)
    return action.name === "tab" && action.modifiers.length === 1 && action.modifiers[0] === "shift";
  return ["tab", "left", "right", "up", "down", "pageup", "pagedown", "home", "end"].includes(action.name);
}

function navigationKeys(cue: string, answering: boolean): AssistantAction[] | null {
  const explicit = /^(?:press|hit) /u.test(cue);
  if (answering && !explicit) return null;
  const sequence = cue
    .replace(/[,.!?;:]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/^go /u, "");
  const part =
    /(?:(?:press|hit) (?:the )?)?((?:up|down|left|right)(?: arrow)?|(?:shift[ +-])?tab|page (?:up|down)|home|end)(?: key)?(?: (once|twice)| ([1-9]\d?|[a-z]+) times)?(?: (?:and then |then |and )?|$)/uy;
  const actions: AssistantAction[] = [];
  while (part.lastIndex < sequence.length) {
    const match = part.exec(sequence);
    if (!match?.[1]) return null;
    const key = match[1].replace(/ arrow$/u, "").replace(/^page /u, "page");
    if (!explicit && !["up", "down", "left", "right"].includes(key)) return null;
    const amount = match[3] ?? (match[2] === "twice" ? "two" : "one");
    const times = Number(amount) || counts.indexOf(amount) + 1;
    if (!times || actions.length + times > 24) return null;
    for (let i = 0; i < times; i++)
      actions.push(
        key.startsWith("shift") ? { kind: "key", name: "tab", modifiers: ["shift"] } : { kind: "key", name: key },
      );
  }
  return actions.length ? actions : null;
}

export function localCommand(text: string, answering: boolean): LocalCommand | null {
  const cue = text
    .trim()
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .replace(/^(?:please |could you |can you |would you )/u, "")
    .replace(/[.!?]+$/u, "")
    .replace(/,? please$/u, "");
  const scroll = /^scroll (up|down|left|right)(?: (?:by )?([1-9]\d?|a bit|a little|a lot)(?: lines?)?)?$/u.exec(cue);
  if (scroll) {
    const direction = scroll[1];
    if (direction !== "up" && direction !== "down" && direction !== "left" && direction !== "right") return null;
    const steps = scroll[2];
    const amount = !steps ? 3 : steps === "a lot" ? 9 : steps.startsWith("a ") ? 1 : Number(steps);
    return amount <= 50 ? { direction, amount } : null;
  }
  const tab = /^(?:(?:go|switch) to )?(?:the )?(next|previous|prev) tab$/u.exec(cue);
  if (tab) return [{ kind: "key", name: "tab", modifiers: tab[1] === "next" ? ["ctrl"] : ["ctrl", "shift"] }];
  const modifier = process.platform === "darwin" ? "cmd" : "ctrl";
  switch (cue) {
    case "zoom in":
      return [{ kind: "key", name: "=", modifiers: [modifier] }];
    case "zoom out":
      return [{ kind: "key", name: "-", modifiers: [modifier] }];
    case "reset zoom":
    case "reset the zoom":
      return [{ kind: "key", name: "0", modifiers: [modifier] }];
    case "undo":
    case "undo the last edit":
      return [{ kind: "key", name: "z", modifiers: [modifier] }];
    default:
      return navigationKeys(cue, answering);
  }
}

export function scrollAction(scroll: Scroll, surface: AnnotationSurface, bounds: Rectangle): AssistantAction | null {
  const { display } = surface;
  const left = Math.max(bounds.x, display.x);
  const top = Math.max(bounds.y, display.y);
  const right = Math.min(bounds.x + bounds.width, display.x + display.width);
  const bottom = Math.min(bounds.y + bounds.height, display.y + display.height);
  const point = ({ x, y }: Point) => {
    if (x < left || x >= right || y < top || y >= bottom) return null;
    const spot = { x: (1000 * (x - display.x)) / display.width, y: (1000 * (y - display.y)) / display.height };
    return visiblePoint(surface, spot) ? spot : null;
  };
  const spot = point(surface.cursor()) ?? point({ x: (left + right) / 2, y: (top + bottom) / 2 });
  return spot ? { kind: "scroll", ...scroll, ...spot } : null;
}

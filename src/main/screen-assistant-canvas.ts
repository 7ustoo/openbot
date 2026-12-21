import type { Point } from "electron";
import type { AssistantAction, CanvasEdit, CanvasTools } from "./screen-assistant-plan";

function vertices(edit: Exclude<CanvasEdit, { kind: "label" }>): Point[] {
  if (edit.kind === "path") return edit.points.map(([x, y]) => ({ x, y }));
  const { kind, x, y, x2, y2 } = edit;
  const cx = (x + x2) / 2;
  const cy = (y + y2) / 2;
  if (kind === "ellipse") {
    const points = Array.from({ length: 10 }, (_, i) => ({
      x: cx + (x2 - cx) * Math.cos((Math.PI * i) / 5),
      y: cy + (y2 - cy) * Math.sin((Math.PI * i) / 5),
    }));
    return [...points, { x: x2, y: cy }];
  }
  if (kind === "rectangle")
    return [
      { x, y },
      { x: x2, y },
      { x: x2, y: y2 },
      { x, y: y2 },
      { x, y },
    ];
  if (kind === "diamond")
    return [
      { x: cx, y },
      { x: x2, y: cy },
      { x: cx, y: y2 },
      { x, y: cy },
      { x: cx, y },
    ];
  return [
    { x, y },
    { x: x2, y: y2 },
  ];
}

export function canvasActions(edits: readonly CanvasEdit[], tools: CanvasTools): AssistantAction[] | null {
  const shortcuts = Object.values(tools);
  if (new Set(shortcuts).size !== shortcuts.length) return null;
  const escapeKey = { kind: "key", name: "escape" } as const;
  const actions: AssistantAction[] = [escapeKey];
  for (const edit of edits) {
    const tool = edit.kind === "label" ? tools.text : edit.kind === "arrow" ? tools.arrow : tools.line;
    if (!tool) return null;
    actions.push({ kind: "key", name: tool });
    if (edit.kind === "label") {
      actions.push({ kind: "click", x: edit.x, y: edit.y });
      if (/^[A-Za-z]$/u.test(edit.text)) {
        const name = edit.text.toLowerCase();
        actions.push(name === edit.text ? { kind: "key", name } : { kind: "key", name, modifiers: ["shift"] });
      } else {
        actions.push({ kind: "type", text: edit.text });
      }
      actions.push(escapeKey);
    } else {
      if (
        edit.kind !== "path" &&
        edit.kind !== "line" &&
        edit.kind !== "arrow" &&
        Math.min(Math.abs(edit.x2 - edit.x), Math.abs(edit.y2 - edit.y)) < 6
      )
        return null;
      const points = vertices(edit);
      if (points.length > 12 && (points[0]?.x !== points.at(-1)?.x || points[0]?.y !== points.at(-1)?.y)) return null;
      for (const [index, point] of points.entries()) {
        const last = points[index - 1];
        if (!last) continue;
        if (Math.hypot(point.x - last.x, point.y - last.y) < 3) return null;
        if (index > 1) actions.push({ kind: "key", name: tool });
        actions.push({ kind: "drag", x: last.x, y: last.y, x2: point.x, y2: point.y });
      }
    }
    actions.push(escapeKey);
  }
  return actions.length <= 48 ? actions : null;
}

export function editSamples(edits: readonly CanvasEdit[]): Point[][] {
  const groups: Point[][] = [];
  for (const edit of edits) {
    if (edit.kind === "label") {
      groups.push([{ x: edit.x, y: edit.y }]);
      continue;
    }
    const points = vertices(edit);
    for (const [index, end] of points.entries()) {
      const start = points[index - 1];
      if (!start) continue;
      groups.push(
        Array.from({ length: 9 }, (_, i) => {
          const t = i / 8;
          return { x: start.x + t * (end.x - start.x), y: start.y + t * (end.y - start.y) };
        }),
      );
    }
  }
  return groups;
}

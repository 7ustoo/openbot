const TASK_ITEM = ".message-markdown-task";
const TASK_BOX = ".message-markdown-checkbox input";

export interface TaskMarkers {
  readonly startsSelection: boolean;
  readonly byNode: ReadonlyMap<Node, string>;
}

export function selectedTaskMarkers(ranges: readonly Range[]): TaskMarkers {
  const owners = new Set<Element | null>();
  const byNode = new Map<Node, string>();
  if (ranges.some(holdsTaskItem)) {
    for (const range of ranges) {
      for (const text of selectedTexts(range)) {
        const item = text.parentElement?.closest(TASK_ITEM) ?? null;
        if (owners.has(item)) continue;
        owners.add(item);
        const box = item?.querySelector<HTMLInputElement>(TASK_BOX);
        if (box) byNode.set(markedNode(text), box.checked ? "[x] " : "[ ] ");
      }
    }
  }
  const [first] = owners;
  return owners.size > 1 ? { startsSelection: Boolean(first), byNode } : { startsSelection: false, byNode: new Map() };
}

export function markedSelectionText(selection: Selection, markers: TaskMarkers): string {
  const inside = [...markers.byNode].slice(markers.startsSelection ? 1 : 0);
  const added = inside.map(([node, marker]) => {
    const text = document.createTextNode(marker);
    node.parentNode?.insertBefore(text, node);
    return text;
  });
  try {
    return selection.toString();
  } finally {
    for (const text of added) text.remove();
  }
}

export function withStartMarker(text: string, markers: TaskMarkers): string {
  const [first = ""] = markers.byNode.values();
  return markers.startsSelection ? text.replace(/^\s*/u, (indent) => indent + first) : text;
}

function holdsTaskItem(range: Range): boolean {
  const common = range.commonAncestorContainer;
  return common instanceof Element && (common.closest(TASK_ITEM) ?? common.querySelector(TASK_ITEM)) !== null;
}

function* selectedTexts(range: Range): Generator<Text> {
  const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!(node instanceof Text) || !range.intersectsNode(node)) continue;
    const start = node === range.startContainer ? range.startOffset : 0;
    const end = node === range.endContainer ? range.endOffset : node.data.length;
    if (node.data.slice(start, end).trim() && isSelectable(node)) yield node;
  }
}

function isSelectable(text: Text): boolean {
  const owner = text.parentElement;
  if (!owner) return false;
  const style = getComputedStyle(owner);
  return style.userSelect !== "none" && style.visibility === "visible" && owner.getClientRects().length > 0;
}

function markedNode(text: Text): Node {
  const block = text.parentElement?.closest("pre, .katex");
  let node: Node = block ?? text;
  while (node.parentElement && getComputedStyle(node.parentElement).display.startsWith("inline")) {
    node = node.parentElement;
  }
  return node;
}

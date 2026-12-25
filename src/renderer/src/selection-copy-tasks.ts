const TASK_ITEM = ".message-markdown-task";
const TASK_BOX = ".message-markdown-checkbox input";

export interface TaskMarkers {
  readonly start: string;
  readonly insideTexts: ReadonlyMap<Text, string>;
  readonly byNode: ReadonlyMap<Node, string>;
}

export function selectedTaskMarkers(ranges: readonly Range[]): TaskMarkers {
  const owners = new Set<Element | null>();
  const insideTexts = new Map<Text, string>();
  const byNode = new Map<Node, string>();
  let start = "";
  if (ranges.some(holdsTaskItem)) {
    for (const range of ranges) {
      for (const text of selectedTexts(range)) {
        const item = text.parentElement?.closest(TASK_ITEM) ?? null;
        if (owners.has(item) || !isSelectable(text)) continue;
        const first = owners.size === 0;
        owners.add(item);
        const continued = !first && item?.contains(range.startContainer) === true;
        if (!item || continued || text.parentElement?.closest("li") !== item) continue;
        const box = item.querySelector<HTMLInputElement>(TASK_BOX);
        if (!box) continue;
        const marker = box.checked ? "[x] " : "[ ] ";
        byNode.set(markedNode(text), marker);
        if (first) start = marker;
        else insideTexts.set(text, marker);
      }
    }
  }
  return owners.size > 1 ? { start, insideTexts, byNode } : { start: "", insideTexts: new Map(), byNode: new Map() };
}

export function markedSelectionText(selection: Selection, markers: TaskMarkers): string {
  for (const [text, marker] of markers.insideTexts) text.insertData(0, marker);
  try {
    return selection.toString();
  } finally {
    for (const [text, marker] of markers.insideTexts) text.deleteData(0, marker.length);
  }
}

export function withStartMarker(text: string, markers: TaskMarkers): string {
  return markers.start ? text.replace(/^\s*/u, (indent) => indent + markers.start) : text;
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
    if (node.data.slice(start, end).trim()) yield node;
  }
}

function isSelectable(text: Text): boolean {
  const owner = text.parentElement;
  if (!owner || owner.closest('[aria-hidden="true"]') || owner.getClientRects().length === 0) return false;
  return getComputedStyle(owner).visibility === "visible" && inheritedUserSelect(owner) !== "none";
}

function inheritedUserSelect(owner: Element): string {
  for (let element: Element | null = owner; element; element = element.parentElement) {
    const { userSelect } = getComputedStyle(element);
    if (userSelect !== "auto") return userSelect;
  }
  return "auto";
}

function markedNode(text: Text): Node {
  const block = text.parentElement?.closest("pre, .katex");
  let node: Node = block ?? text;
  while (node.parentElement && getComputedStyle(node.parentElement).display.startsWith("inline")) {
    node = node.parentElement;
  }
  return node;
}

const END_SLACK = 24;
const READER_INPUT_MS = 1000;
const MIDDLE_BUTTON = 1;
const SCROLL_UP_KEYS: ReadonlySet<string> = new Set(["ArrowUp", "PageUp", "Home"]);

export interface StickToBottom {
  follow: () => void;
  stop: () => void;
}

function takesText(target: EventTarget | null): boolean {
  return target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement;
}

function startsAutoscroll(event: PointerEvent): boolean {
  return event.button === MIDDLE_BUTTON && event.target instanceof Element && !event.target.closest("a, button");
}

function watchReaderInput(list: HTMLElement) {
  let inputAt = Number.NEGATIVE_INFINITY;
  let pointerHeld = false;
  const listening = new AbortController();
  const options = { passive: true, signal: listening.signal };
  const note = () => {
    inputAt = performance.now();
  };
  list.addEventListener("wheel", (event) => event.deltaY < 0 && note(), options);
  list.addEventListener("touchmove", note, options);
  list.addEventListener("focusin", note, options);
  window.addEventListener(
    "keydown",
    (event) => {
      if (takesText(event.target)) return;
      if (SCROLL_UP_KEYS.has(event.key) || (event.key === " " && event.shiftKey)) note();
    },
    options,
  );
  window.addEventListener(
    "pointerdown",
    (event) => {
      pointerHeld = event.target instanceof Node && list.contains(event.target);
    },
    options,
  );
  window.addEventListener(
    "pointerup",
    (event) => {
      pointerHeld = pointerHeld && startsAutoscroll(event);
    },
    options,
  );
  window.addEventListener(
    "pointercancel",
    () => {
      pointerHeld = false;
    },
    options,
  );
  return {
    recent: () => pointerHeld || performance.now() - inputAt < READER_INPUT_MS,
    forget: () => {
      inputAt = Number.NEGATIVE_INFINITY;
    },
    stop: () => listening.abort(),
  };
}

export function stickToBottom(list: HTMLElement): StickToBottom {
  let atEnd = true;
  let lastTop = list.scrollTop;
  const reader = watchReaderInput(list);
  const onScroll = () => {
    const top = list.scrollTop;
    if (list.scrollHeight - top - list.clientHeight <= END_SLACK) {
      atEnd = true;
      if (top > lastTop) reader.forget();
    } else if (top < lastTop && reader.recent()) atEnd = false;
    lastTop = top;
  };
  const resize = new ResizeObserver(() => {
    if (atEnd) list.scrollTop = list.scrollHeight;
  });
  const watchRows = () => {
    for (const row of list.children) resize.observe(row);
  };
  const rows = new MutationObserver(watchRows);
  resize.observe(list);
  watchRows();
  rows.observe(list, { childList: true });
  list.addEventListener("scroll", onScroll, { passive: true });
  return {
    follow: () => {
      reader.forget();
      atEnd = true;
      list.scrollTop = list.scrollHeight;
      lastTop = list.scrollTop;
    },
    stop: () => {
      reader.stop();
      list.removeEventListener("scroll", onScroll);
      rows.disconnect();
      resize.disconnect();
    },
  };
}

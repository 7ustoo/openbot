const STILL_RADIUS_PX = 8;
const HOLD_TO_SCROLL_RADIUS_PX = 15;

export interface MiddleButtonScroll {
  direction(): "up" | "down" | null;
  dispose(): void;
}

export function trackMiddleButtonScroll(scroller: HTMLElement): MiddleButtonScroll {
  const view = scroller.ownerDocument.defaultView ?? window;
  const listeners = new AbortController();
  const capture = { capture: true, passive: true, signal: listeners.signal };
  let press: { y: number; pointerY: number; released: boolean } | undefined;

  const startsIn = (event: PointerEvent): boolean =>
    event.button === 1 &&
    event.target instanceof Element &&
    scroller.contains(event.target) &&
    !event.target.closest("a[href]");
  const end = () => {
    press = undefined;
  };
  const movedBy = (): number => (press ? press.pointerY - press.y : 0);

  view.addEventListener(
    "pointerdown",
    (event) => {
      press = startsIn(event) ? { y: event.clientY, pointerY: event.clientY, released: false } : undefined;
    },
    capture,
  );
  view.addEventListener(
    "pointermove",
    (event) => {
      if (press) press.pointerY = event.clientY;
    },
    capture,
  );
  view.addEventListener(
    "pointerup",
    () => {
      if (press?.released || Math.abs(movedBy()) > HOLD_TO_SCROLL_RADIUS_PX) end();
      else if (press) press.released = true;
    },
    capture,
  );
  for (const type of ["pointercancel", "wheel", "keydown", "keyup"]) view.addEventListener(type, end, capture);
  view.addEventListener("blur", end, { signal: listeners.signal });

  return {
    direction() {
      const distance = movedBy();
      if (Math.abs(distance) < STILL_RADIUS_PX) return null;
      return distance < 0 ? "up" : "down";
    },
    dispose: () => listeners.abort(),
  };
}

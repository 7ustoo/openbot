import { createMotion } from "@openbot/ui/liquid";
import { createEffect, createSignal, onCleanup } from "solid-js";

const FOLD_DELAY = 240;
const UNFOLD_DELAY = 120;
const FOLDED_CONTROLS = 91;
const FOLD = { stiffness: 420, damping: 40 };

export function createSettledWork(work: () => boolean) {
  const [settled, setSettled] = createSignal(false);
  createEffect(work, (active) => {
    const timer = setTimeout(() => setSettled(active), active ? FOLD_DELAY : UNFOLD_DELAY);
    return () => clearTimeout(timer);
  });
  return settled;
}

export function createPillWidth(
  state: () => { folded: boolean; title: string | undefined },
  parts: () => { bar: HTMLElement | undefined; title: HTMLElement | undefined },
) {
  let bar: HTMLElement | undefined;
  let folded = false;
  const motion = createMotion(render);
  const width = motion.spring(0, FOLD);

  function render() {
    if (!bar) return;
    bar.style.width = folded || width.value !== width.target ? `${width.value}px` : "";
  }

  createEffect(state, (next) => {
    const { bar: element, title } = parts();
    if (!element || (!next.folded && !folded) || (next.folded && next.title === undefined)) return;
    bar = element;
    if (!bar.style.width) width.jump(bar.offsetWidth);
    folded = next.folded;
    const full = bar.parentElement?.clientWidth ?? bar.offsetWidth;
    const natural = (title?.scrollWidth ?? 0) + FOLDED_CONTROLS;
    bar.toggleAttribute("data-cut", folded && natural > full);
    width.to(folded ? Math.min(natural, full) : full);
    render();
    motion.kick();
  });
  onCleanup(() => motion.stop());
}

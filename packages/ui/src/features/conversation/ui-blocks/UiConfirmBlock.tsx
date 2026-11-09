import { Button, NativeSelect } from "@openbot/ui";
import { createEffect, createSignal, createUniqueId, For, flush, Match, onSettled, Show, Switch } from "solid-js";
/**
 * A long draft stops at a fixed height and fades out. It does not scroll, so the chat is the only
 * part that scrolls. A button under it opens the rest in the card. The button and the fade are there
 * only when the text is cut off. Whether it is is a measurement, made again when the text or the
 * width changes. A draft that is not cut off keeps its sideways scroll and its keyboard focus.
 */
function UiConfirmPreview(props: { children: JSX.Element }) {
  const { t } = useText();
  const previewId = createUniqueId();
  const [expanded, setExpanded] = createSignal(false);
  const [clamped, setClamped] = createSignal(false);
  let preview: HTMLElement | undefined;

  // An open preview shows everything, so it cannot say whether the closed one cuts anything off.
  function measure(): void {
    if (!preview || expanded()) return;
    setClamped(preview.scrollHeight > preview.clientHeight);
  }

  // A text that fits after the card got wider while open keeps the box height on close, so no
  // resize says that nothing is cut off any more.
  function toggle(): void {
    setExpanded((open) => !open);
    flush();
    measure();
  }

  // A link that the box hides can get keyboard focus. The box then opens, so the focus stays in sight.
  function revealFocus(event: FocusEvent): void {
    if (!preview || expanded() || !clamped() || !(event.target instanceof Element)) return;
    if (event.target.getBoundingClientRect().bottom > preview.getBoundingClientRect().bottom) toggle();
  }

  onSettled(() => {
    if (!preview || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(preview);
    // The box stops growing at its limit, so a change in the text shows only on the content.
    for (const child of preview.children) observer.observe(child);
    return () => observer.disconnect();
  });

  return (
    <>
      <section
        ref={(element) => (preview = element)}
        id={previewId}
        class="ui-block-preview"
        data-expanded={expanded() ? "true" : undefined}
        data-clamped={clamped() && !expanded() ? "true" : undefined}
        aria-label={t("uiBlock.confirm.previewLabel")}
        tabindex={clamped() && !expanded() ? undefined : "0"}
        onFocusIn={revealFocus}
      >
        {props.children}
      </section>
      <Show when={clamped() || expanded()}>
        <Button
          type="button"
          variant="link"
          size="xs"
          class="ui-block-preview-toggle"
          aria-expanded={expanded() ? "true" : "false"}
          aria-controls={previewId}
          onClick={toggle}
        >
          {expanded() ? t("uiBlock.confirm.hideFullPreview") : t("uiBlock.confirm.showFullPreview")}
        </Button>
      </Show>
    </>
  );
}

/** A countdown of a minute or more, as m:ss or h:mm:ss. */
function countdownClock(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

  // The host answers the block itself at `autoAnswer.at`. Its button counts down to that time.
  const autoAnswer = () => state().autoAnswer;
  const [now, setNow] = createSignal(Date.now());
  createEffect(
    () => (frozen() ? undefined : autoAnswer()?.at),
    (at) => {
      if (!at) return;
      setNow(Date.now());
      const timer = window.setInterval(() => setNow(Date.now()), 1_000);
      return () => window.clearInterval(timer);
    },
  );
  const secondsLeft = () => {
    const at = autoAnswer()?.at;
    return at ? Math.max(0, Math.ceil((Date.parse(at) - now()) / 1_000)) : 0;
  };
  const actionLabel = (action: UiAction) => {
    const left = secondsLeft();
    if (autoAnswer()?.actionId !== action.id || left <= 0) return action.label;
    // The wait can be minutes or hours long.
    return left < 60
      ? t("uiBlock.confirm.autoActionLabel", { action: action.label, seconds: left })
      : t("uiBlock.confirm.autoActionClock", { action: action.label, time: countdownClock(left) });
  };
  const outcome = () =>
    autoAnswer()?.done && state().outcome
      ? t("uiBlock.outcome.autoAnswered", { outcome: state().outcome ?? "" })
      : state().outcome;
  /**
   * The footer buttons. An agent lists the main action first; the footer shows it last, at the end of
   * the row, as the main button of a question. The step that asks again shows its own buttons, so the
   * footer has none then.
   */
  function actionButtonsOrNone(): JSX.Element | undefined {
    if (confirming()) return undefined;
    return (
      <For each={props.spec.actions.toReversed()}>
        {(action) => (
          <Switch>
            </Match>
            <Match when={true}>
              <Button
                type="button"
                size="sm"
              >
                {actionLabel(action)}
              </Button>
            </Match>
          </Switch>
        )}
      </For>
    );
  }

      outcome={outcome()}
      waiting={props.disabled !== true}
      // The step that asks again has its own Cancel, so it has no Skip.
      onSkip={props.disabled || autoAnswer() || confirming() ? undefined : props.onSkip}
      actions={actionButtonsOrNone()}
          <UiConfirmPreview>
          </UiConfirmPreview>
              <Button type="button" size="sm" variant="secondary" disabled={props.busy === true} onClick={stopAsking}>
                {t("common.cancel")}
              </Button>
                size="sm"
      <Show when={!frozen() && !confirming() && anyHeld()}>
        <p id={hintId} class="ui-block-hint">
          {t("uiBlock.confirm.holdHint")}
        </p>

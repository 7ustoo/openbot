import { createEffect, createSignal, createUniqueId, For, flush, Match, Show, Switch } from "solid-js";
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
  const actionLabel = (action: UiAction) =>
    autoAnswer()?.actionId === action.id && secondsLeft() > 0
      ? t("uiBlock.confirm.autoActionLabel", { action: action.label, seconds: secondsLeft() })
      : action.label;
  const outcome = () =>
    autoAnswer()?.done && state().outcome
      ? t("uiBlock.outcome.autoAnswered", { outcome: state().outcome ?? "" })
      : state().outcome;
      outcome={outcome()}
      onSkip={props.disabled || autoAnswer() ? undefined : props.onSkip}
          <section class="ui-block-preview" aria-label={t("uiBlock.confirm.previewLabel")} tabindex="0">
        <div class={cx("ui-block-actions", autoAnswer() && "ui-block-actions-auto")}>
                    {actionLabel(action)}

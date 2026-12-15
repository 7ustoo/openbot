import {
  UI_BLOCK_LIMITS,
  UI_CONFIRM_EDIT_ACTION_ID,
  type UiAction,
  type UiActionStyle,
  type UiBlockResponse,
  type UiConfirmBlock as UiConfirmSpec,
  uiConfirmPreviewEditable,
} from "@openbot/contracts/ui-blocks";
import { Button, NativeSelect, Textarea } from "@openbot/ui";
import { createEffect, createSignal, createUniqueId, For, flush, Match, onSettled, Show, Switch } from "solid-js";
export interface UiConfirmBlockProps extends Omit<UiBlockProps<UiConfirmSpec>, "onRespond"> {
  onRespond: (response: UiBlockResponse, preview?: string) => void;
  canEditPreview?: boolean | undefined;
  onDraftChange?: ((draft: string | undefined) => void) | undefined;
function UiConfirmPreview(props: { children: JSX.Element }) {
  const { t } = useText();
  const previewId = createUniqueId();
  const [expanded, setExpanded] = createSignal(false);
  const [clamped, setClamped] = createSignal(false);
  let preview: HTMLElement | undefined;

  function measure(): void {
    if (!preview || expanded()) return;
    setClamped(preview.scrollHeight > preview.clientHeight);
  }

  function toggle(): void {
    setExpanded((open) => !open);
    flush();
    measure();
  }

  function revealFocus(event: FocusEvent): void {
    if (!preview || expanded() || !clamped() || !(event.target instanceof Element)) return;
    if (event.target.getBoundingClientRect().bottom > preview.getBoundingClientRect().bottom) toggle();
  }

  onSettled(() => {
    if (!preview || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(preview);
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

function countdownClock(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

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
    return left < 60
      ? t("uiBlock.confirm.autoActionLabel", { action: action.label, seconds: left })
      : t("uiBlock.confirm.autoActionClock", { action: action.label, time: countdownClock(left) });
  };
  const outcome = () => {
    const answered = state().outcome;
    if (!autoAnswer()?.done || !answered) return answered;
    return autoAnswer()?.allowed
      ? t("uiBlock.outcome.autoAllowed", { outcome: answered })
      : t("uiBlock.outcome.autoAnswered", { outcome: answered });
  };
  const [draft, setDraft] = createSignal<string>();
  const [sentDraft, setSentDraft] = createSignal<string>();
  const editing = () => !frozen() && draft() !== undefined;
  const blankDraft = () => editing() && !draft()?.trim();
  let editor: HTMLTextAreaElement | undefined;
  const opensEditor = (action: UiAction) =>
    action.id === UI_CONFIRM_EDIT_ACTION_ID && props.canEditPreview === true && uiConfirmPreviewEditable(props.spec);
  function changeDraft(value: string | undefined): void {
    setDraft(value);
    props.onDraftChange?.(value);
  }

  function startEditing(): void {
    changeDraft(props.spec.preview);
    flush();
    editor?.focus();
  }

    if (locked() || blankDraft()) return;
    if (opensEditor(action)) {
      startEditing();
      return;
    }
    const edited = draft();
      (response) => {
        setSentDraft(edited);
        props.onRespond(response, edited);
      },
  function actionButtonsOrNone(): JSX.Element | undefined {
    if (confirming()) return undefined;
    return (
      <For each={props.spec.actions.filter((action) => !(editing() && opensEditor(action))).toReversed()}>
        {(action) => (
          <Switch>
                disabled={locked() || blankDraft()}
            </Match>
            <Match when={true}>
              <Button
                type="button"
                size="sm"
                disabled={locked() || blankDraft()}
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
      onSkip={props.disabled || autoAnswer() || confirming() ? undefined : props.onSkip}
      actions={actionButtonsOrNone()}
      <Show
        when={editing()}
        fallback={
          <Show when={(state().status === "answered" ? sentDraft() : undefined) ?? props.spec.preview}>
            {(preview) => (
              <UiConfirmPreview>
                <Show when={props.renderPreview} fallback={<p class="ui-block-preview-text">{preview()}</p>}>
                  {(render) => render()(preview())}
                </Show>
              </UiConfirmPreview>
            )}
          </Show>
        }
      >
        <Textarea
          ref={(element: HTMLTextAreaElement) => {
            editor = element;
          }}
          rows={8}
          value={draft() ?? ""}
          maxlength={UI_BLOCK_LIMITS.preview}
          aria-label={t("uiBlock.confirm.previewLabel")}
          disabled={locked()}
          onValueChange={changeDraft}
        />
              <Button type="button" size="sm" variant="secondary" disabled={props.busy === true} onClick={stopAsking}>
                {t("common.cancel")}
              </Button>
                size="sm"
      <Show when={!frozen() && !confirming() && anyHeld()}>
        <p id={hintId} class="ui-block-hint">
          {t("uiBlock.confirm.holdHint")}
        </p>

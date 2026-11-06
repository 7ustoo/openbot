import { Bubble, BubbleContent, Button, CircleCheck, Clock3, Spinner, X } from "@openbot/ui";
import { cx } from "../../../utils";
  /** A logo before the title, such as the key of a form that asks for a secret. */
  icon?: JSX.Element | undefined;
  /** The buttons that answer the open block. The footer shows them at its end, after Skip. */
  actions?: JSX.Element | undefined;
  /** A small control at the start of the footer, such as a choice that goes with the answer. */
  footerStart?: JSX.Element | undefined;
    // A blank outcome, such as a form of secret fields, still says that the block was answered.
    (props.outcome?.trim() ? props.outcome : undefined) ??
    (props.status === "answered"
      ? t("uiBlock.status.answered")
      : props.status === "expired"
        ? t("uiBlock.outcome.expired")
        : props.status === "closed"
          ? t("uiBlock.outcome.closed")
          : "");
            <CircleCheck class="ui-block-outcome-check" aria-hidden="true" />
 * The frame of a blocking block, in the style of an agent question: a bubble with the title, the
 * body, and, while the block is open, a footer with Skip and the block's own buttons. Once the
 * block is answered, expired or closed, the outcome line takes the place of the footer.
  const pending = () => props.status === "pending";
    <Bubble
      variant="muted"
      class={cx("ui-block-card", props.class)}
      ref={(element: HTMLDivElement) => props.elementRef?.(element)}
      <BubbleContent
        as="article"
        class="ui-block-content"
        aria-labelledby={props.title ? titleId : undefined}
        aria-busy={props.busy ? "true" : undefined}
      >
        <Show when={props.title || props.subtitle || props.icon}>
          <header class="ui-block-header">
            {props.icon}
              </Show>
            </div>
          </header>
        </Show>
        <div class="ui-block-body">{props.children}</div>
        <Show when={pending() && props.error}>
          <p class="ui-block-error" role="alert">
            {props.error}
          </p>
        </Show>
        <Show when={pending() && (props.actions || props.onSkip)}>
          <footer class="ui-block-card-footer">
            {props.footerStart}
              </span>
            </Show>
            <span class="ui-block-actions">
              <Show when={props.onSkip}>
                {(skip) => (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    class="ui-block-skip"
                    disabled={props.busy === true}
                    onClick={() => skip()()}
                  >
                    {t("uiBlock.skip")}
                  </Button>
                )}
              </Show>
              {props.actions}
            </span>
          </footer>
        </Show>
        <UiBlockOutcome status={props.status} outcome={props.outcome} />
      </BubbleContent>
    </Bubble>

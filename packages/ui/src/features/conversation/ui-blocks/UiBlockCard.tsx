import {
  Badge,
  Bubble,
  BubbleContent,
  Button,
  Check,
  CircleCheck,
  Clock3,
  LoaderCircle,
  Spinner,
  X,
} from "@openbot/ui";
import { children, createUniqueId, Match, Show, Switch, untrack } from "solid-js";
import { cx } from "../../../utils";
  title?: JSX.Element | undefined;
  subtitle?: JSX.Element | undefined;
  icon?: JSX.Element | undefined;
  waiting?: boolean | undefined;
  waitingLabel?: string | undefined;
  outcomeBadge?: boolean | undefined;
  outcomeIcon?: JSX.Element | undefined;
  answerInBody?: boolean | undefined;
  actions?: JSX.Element | undefined;
  inlineActions?: boolean | undefined;
  footerStart?: JSX.Element | undefined;
function outcomeText(status: UiBlockStatus, outcome: string | undefined, t: ReturnType<typeof useText>["t"]) {
  if (outcome?.trim()) return outcome;
  if (status === "answered") return t("uiBlock.status.answered");
  if (status === "expired") return t("uiBlock.outcome.expired");
  if (status === "closed") return t("uiBlock.outcome.closed");
  return "";
}

function UiBlockOutcome(props: { status: UiBlockStatus; outcome?: string | undefined }) {
  const text = () => outcomeText(props.status, props.outcome, t);
            <CircleCheck class="ui-block-outcome-check" aria-hidden="true" />
function filled(nodes: unknown[]): boolean {
  return nodes.some((node) => node !== undefined && node !== null && node !== false && node !== "");
  const title = children(() => props.title);
  const subtitle = children(() => props.subtitle);
  const icon = children(() => props.icon);
  const outcomeIcon = children(() => props.outcomeIcon);
  const actions = children(() => props.actions);
  const hasTitle = () => filled(title.toArray());
  const pending = () => props.status === "pending";
  const waiting = () => props.waiting === true && pending() && props.busy !== true;
  const headerOutcome = () => props.outcomeBadge === true && !pending();
  const openedPending = untrack(() => props.status === "pending");
  const settled = () => openedPending && !pending();
    <Bubble
      variant="muted"
      class={cx("ui-block-card", props.class)}
      data-inline-actions={props.inlineActions ? "" : undefined}
      data-settled={settled() ? "" : undefined}
      ref={(element: HTMLDivElement) => props.elementRef?.(element)}
      <BubbleContent
        as="article"
        class="ui-block-content"
        aria-labelledby={hasTitle() ? titleId : undefined}
        aria-busy={props.busy ? "true" : undefined}
      >
        <Show when={hasTitle() || filled(subtitle.toArray()) || filled(icon.toArray()) || waiting() || headerOutcome()}>
          <header class="ui-block-header">
            {icon()}
              <Show when={hasTitle()}>
                  {title()}
              <Show when={filled(subtitle.toArray())}>
                <p class="ui-block-subtitle">{subtitle()}</p>
              </Show>
            </div>
            <Show when={waiting()}>
              <Badge variant="warning-light" class="ui-block-status conversation-interaction-status" role="status">
                <LoaderCircle class="conversation-interaction-spinner" data-icon="inline-start" aria-hidden="true" />
                {props.waitingLabel ?? t("uiBlock.status.waiting")}
              </Badge>
            </Show>
            <Show when={headerOutcome()}>
              <Badge
                variant={props.status === "answered" ? "success-light" : "outline"}
                class="ui-block-status conversation-interaction-status"
                role="status"
              >
                <Switch fallback={<X data-icon="inline-start" aria-hidden="true" />}>
                  <Match when={filled(outcomeIcon.toArray())}>{outcomeIcon()}</Match>
                  <Match when={props.status === "answered"}>
                    <Check data-icon="inline-start" aria-hidden="true" />
                  </Match>
                  <Match when={props.status === "expired"}>
                    <Clock3 data-icon="inline-start" aria-hidden="true" />
                  </Match>
                </Switch>
                {outcomeText(props.status, props.outcome, t)}
              </Badge>
            </Show>
          </header>
        </Show>
        <div class="ui-block-body">{props.children}</div>
        <Show when={pending() && props.error}>
          <p class="ui-block-error" role="alert">
            {props.error}
          </p>
        </Show>
        <Show when={pending() && (filled(actions.toArray()) || props.onSkip)}>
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
                    aria-describedby={hasTitle() ? titleId : undefined}
                    disabled={props.busy === true}
                    onClick={() => skip()()}
                  >
                    {t("uiBlock.skip")}
                  </Button>
                )}
              </Show>
              {actions()}
            </span>
          </footer>
        </Show>
        <Show when={!headerOutcome() && !(props.answerInBody === true && props.status === "answered")}>
          <UiBlockOutcome status={props.status} outcome={props.outcome} />
        </Show>
      </BubbleContent>
    </Bubble>

import { Badge, Button, CircleCheck, Clock3, LoaderCircle, X } from "@openbot/ui";
  /** A logo before the title, such as the key of a form that asks for a secret. */
  icon?: JSX.Element | undefined;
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
 * The frame of a blocking block: title, subtitle, a badge while it waits, the body, and, once the
 * block is answered, expired or closed, the outcome line. A closed block says its state once, in
 * the outcome line, so it has no badge.
        {props.icon}
        <Show when={props.status === "pending"}>
          <Badge variant="warning-light" class="conversation-interaction-status ui-block-status">
            <LoaderCircle class="conversation-interaction-spinner" data-icon="inline-start" aria-hidden="true" />
            {t("uiBlock.status.pending")}
          </Badge>
        </Show>

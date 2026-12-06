import { Button, Field, Input, KeyRound, Lock, NativeSelect, Textarea } from "@openbot/ui";
import { createEffect, createSignal, createUniqueId, For, Match, Show, Switch } from "solid-js";
import { bindSecretFieldFocus } from "./secret-field-focus";
interface AnswerRow {
  field: UiFormField;
  value?: string;
}

function HiddenValue() {
  const { t } = useText();
  return (
    <span class="ui-block-answer-hidden">
      <Lock aria-hidden="true" />
      <span aria-hidden="true">••••••••</span>
      <span class="sr-only">{t("uiBlock.form.hiddenValue")}</span>
    </span>
  );
}

function FormAnswerRows(props: { rows: AnswerRow[] }) {
  return (
    <dl class="ui-block-answer-rows">
      <For each={props.rows}>
        {(row) => (
          <div class="ui-block-answer-row">
            <dt>{fieldLabel(row.field)}</dt>
            <dd>
              <Show when={row.value} fallback={<HiddenValue />}>
                {(value) => <span class="ui-block-answer-value">{value()}</span>}
              </Show>
            </dd>
          </div>
        )}
      </For>
    </dl>
  );
}

function SecretFormIcon(props: { shown: boolean }) {
  return (
    <Show when={props.shown}>
      <span class="ui-block-icon integration-logo-tile" aria-hidden="true">
        <KeyRound />
      </span>
    </Show>
  );
}

export function UiFormBlock(props: UiBlockProps<UiFormSpec>) {
  const { t } = useText();
  const formId = createUniqueId();
  const [cardElement, setCardElement] = createSignal<HTMLElement>();
  const asksSecret = () => props.spec.fields.some(isSecretFormField);

  createEffect(
    () => (asksSecret() && !frozen() && props.disabled !== true ? cardElement() : undefined),
    (card) => {
      if (!card) return;
      return bindSecretFieldFocus(card, () =>
        document.getElementById(formId)?.querySelector<HTMLInputElement>("input[type=password]"),
      );
    },
  );
  const summarized = () => state().status === "answered" && props.spec.fields.some(isSecretFormField);
  const shownFields = () =>
    frozen() && state().status !== "answered"
      ? props.spec.fields.filter((field) => !isSecretFormField(field))
      : props.spec.fields;
  const answerRows = (): AnswerRow[] =>
    props.spec.fields.flatMap((field): AnswerRow[] => {
      if (isSecretFormField(field)) return [{ field }];
      const value = state().response?.values?.[field.id];
      return typeof value === "string" && value.trim() !== "" ? [{ field, value }] : [];
    });
  const outcome = () => (summarized() ? undefined : state().outcome);
  const cardError = (): string | undefined => (rejected() ? t("uiBlock.form.invalid") : props.error);
      icon={<SecretFormIcon shown={asksSecret()} />}
      outcome={outcome()}
      waiting={props.disabled !== true}
      error={cardError()}
      actions={
        <Button type="submit" size="sm" form={formId} disabled={locked()}>
          {props.spec.submit ?? t("uiBlock.form.submit")}
        </Button>
      }
      elementRef={(element) => {
        setCardElement(element);
        props.elementRef?.(element);
      }}
      <Show
        when={!summarized() && shownFields().length > 0}
        fallback={summarized() ? <FormAnswerRows rows={answerRows()} /> : undefined}
      >
        <form
          id={formId}
          class="ui-block-form-fields"
          novalidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <For each={shownFields()}>
                        </Show>
                      </legend>
                      <div class="ui-block-segmented">
                        <For each={segmented().options}>
                          {(option) => (
                            <Button
                              type="button"
                      </div>
                          </p>
                        )}
                            onChange={(event) => setValue(field, event.currentTarget.value)}
                      </Match>
                      <Match when={field.kind === "date"}>
                        <Input
                          type="date"
                          onValueChange={(value) => setValue(field, value)}
                        />
                      </Match>
                    </Switch>
                  </Field>
                </Match>
              </Switch>
            )}
        </form>
      </Show>

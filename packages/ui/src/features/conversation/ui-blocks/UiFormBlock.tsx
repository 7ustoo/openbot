import { Button, Field, Input, KeyRound, Lock, NativeSelect, Textarea } from "@openbot/ui";
import { createSignal, createUniqueId, For, Match, Show, Switch } from "solid-js";
interface AnswerRow {
  field: UiFormField;
  /** Absent for a secret field: the host never keeps its value. */
  value?: string;
}

/** A secret in an answered form. Always eight dots, so the card does not tell the length of the secret. */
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

/**
 * The answer of a form that asked for a secret: one row for each field with a value, and one for
 * each secret field, which shows as hidden.
 */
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

/** The key before the title of a form that asks for a secret, as the Vault request card has its kind. */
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
  // An answered form that asked for a secret shows its answer as rows, not as disabled inputs.
  const summarized = () => state().status === "answered" && props.spec.fields.some(isSecretFormField);
  // One that closed or expired without an answer leaves out its secret fields: an empty, disabled key
  // field looks like a field that does not work (#7678). The other fields still show what was asked.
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
  // The rows already show each answer, so the line under them would repeat it.
  const outcome = () => (summarized() ? undefined : state().outcome);
  const cardError = (): string | undefined => (rejected() ? t("uiBlock.form.invalid") : props.error);
      icon={<SecretFormIcon shown={props.spec.fields.some(isSecretFormField)} />}
      outcome={outcome()}
      waiting={props.disabled !== true}
      error={cardError()}
      actions={
        // The button is outside the form, in the footer of the card, so it names the form it sends.
        <Button type="submit" size="sm" form={formId} disabled={locked()}>
          {props.spec.submit ?? t("uiBlock.form.submit")}
        </Button>
      }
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

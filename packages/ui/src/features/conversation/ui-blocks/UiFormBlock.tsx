  UI_API_KEY_SCOPE_FIELD_ID,
import { sourceText } from "@openbot/i18n";
import { Button, Field, Input, KeyRound, Lock, NativeSelect, Textarea } from "@openbot/ui";
import { createEffect, createSignal, createUniqueId, For, Match, Show, Switch } from "solid-js";
import { bindSecretFieldFocus } from "./secret-field-focus";
const API_KEY_SCOPE_TEXTS: ReadonlySet<string> = new Set([
  sourceText("status.agent.apiKeyScope.label"),
  sourceText("status.agent.apiKeyScope.vault"),
  sourceText("status.agent.apiKeyScope.agent"),
]);

function isApiKeyScopeField(spec: UiFormSpec, field: UiFormField): boolean {
  return (
    field.id === UI_API_KEY_SCOPE_FIELD_ID &&
    (field.kind === "segmented" || field.kind === "select") &&
    field.options.every((option) => API_KEY_SCOPE_TEXTS.has(option)) &&
    spec.fields.some(isSecretFormField)
  );
}

interface AnswerRow {
  label: string;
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
            <dt>{row.label}</dt>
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
  const { t, sourceText: localize } = useText();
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
  const shownText = (field: UiFormField, text: string): string =>
    API_KEY_SCOPE_TEXTS.has(text) && isApiKeyScopeField(props.spec, field) ? localize(text) : text;
  const shownLabel = (field: UiFormField): string => shownText(field, fieldLabel(field));
  const answerRows = (): AnswerRow[] =>
    props.spec.fields.flatMap((field): AnswerRow[] => {
      if (isSecretFormField(field)) return [{ label: shownLabel(field) }];
      const value = state().response?.values?.[field.id];
      return typeof value === "string" && value.trim() !== ""
        ? [{ label: shownLabel(field), value: shownText(field, value) }]
        : [];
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
                        {shownLabel(field)}
                        </Show>
                      </legend>
                      <div class="ui-block-segmented">
                        <For each={segmented().options}>
                          {(option) => (
                            <Button
                              type="button"
                              {shownText(field, option)}
                      </div>
                          </p>
                        )}
                  <Field label={shownLabel(field)} required={field.required === true} error={errorOf(field)}>
                            onChange={(event) => setValue(field, event.currentTarget.value)}
                            <For each={select().options}>
                              {(option) => <option value={option}>{shownText(field, option)}</option>}
                            </For>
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

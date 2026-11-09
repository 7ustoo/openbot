  type UiFormOptionsField,
import {
  Button,
  Field,
  Input,
  KeyRound,
  Lock,
  NativeSelect,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@openbot/ui";
import type { JSX } from "@solidjs/web";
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

/** The key before the title of an answered form that asked for a secret. */
function SecretFormIcon(props: { shown: boolean }) {
  return (
    <Show when={props.shown}>
      <span class="ui-block-icon integration-logo-tile" aria-hidden="true">
        <KeyRound />
      </span>
    </Show>
  );
}

/**
 * A choice field as a small select at the start of the footer, next to the submit button. A required
 * field cannot go back to no value.
 */
function FooterSelect(props: {
  field: UiFormOptionsField;
  value: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Select<string>
      class="ui-block-footer-select"
      options={props.field.options}
      value={props.value === "" ? null : props.value}
      disabled={props.disabled}
      disallowEmptySelection={props.field.required === true}
      placeholder={props.field.required ? t("uiBlock.form.choose") : t("uiBlock.form.notSet")}
      validationState={props.invalid ? "invalid" : "valid"}
      sameWidth={false}
      placement="bottom-start"
      onChange={(value) => props.onChange(value ?? "")}
      itemComponent={(itemProps) => <SelectItem item={itemProps.item}>{itemProps.item.rawValue}</SelectItem>}
    >
      <SelectTrigger aria-label={fieldLabel(props.field)} size="sm">
        <SelectValue<string>>{(selection) => selection.selectedOption()}</SelectValue>
      </SelectTrigger>
      <SelectContent />
    </Select>
  );
}

export interface UiFormBlockProps extends UiBlockProps<UiFormSpec> {
  /** The id of a select or segmented field that the footer shows as a small select, not the form. */
  footerFieldId?: string | undefined;
}

export function UiFormBlock(props: UiFormBlockProps) {
  const { t } = useText();
  const formId = createUniqueId();
  // An answered form that asked for a secret shows its answer as rows, not as disabled inputs.
  const summarized = () => state().status === "answered" && props.spec.fields.some(isSecretFormField);
  const answerRows = (): AnswerRow[] =>
    props.spec.fields.flatMap((field): AnswerRow[] => {
      if (isSecretFormField(field)) return [{ field }];
      const value = state().response?.values?.[field.id];
      return typeof value === "string" && value.trim() !== "" ? [{ field, value }] : [];
    });
  // The rows already show each answer, so the line under them would repeat it.
  const outcome = () => (summarized() ? undefined : state().outcome);
  const footerField = (): UiFormOptionsField | undefined =>
    props.spec.fields.find(
      (field): field is UiFormOptionsField =>
        field.id === props.footerFieldId && (field.kind === "select" || field.kind === "segmented"),
    );
  const bodyFields = () => props.spec.fields.filter((field) => field !== footerField());
  /** The error of the field in the footer goes to the error line of the card: the select has no room for it. */
  const cardError = (): string | undefined => {
    if (rejected()) return t("uiBlock.form.invalid");
    const field = footerField();
    return (field && errorOf(field)) ?? props.error;
  };
  function footerSelectOrNone(): JSX.Element | undefined {
    const field = footerField();
    if (!field) return undefined;
    return (
      <FooterSelect
        field={field}
        value={currentValue(field)}
        disabled={locked()}
        invalid={errorOf(field) !== undefined}
        onChange={(value) => setValue(field, value)}
      />
    );
  }

      icon={<SecretFormIcon shown={summarized()} />}
      outcome={outcome()}
      waiting={props.disabled !== true}
      error={cardError()}
      footerStart={footerSelectOrNone()}
      actions={
        // The button is outside the form, in the footer of the card, so it names the form it sends.
        <Button type="submit" size="sm" form={formId} disabled={locked()}>
          {props.spec.submit ?? t("uiBlock.form.submit")}
        </Button>
      }
      <Show when={!summarized()} fallback={<FormAnswerRows rows={answerRows()} />}>
        <form
          id={formId}
          class="ui-block-form-fields"
          novalidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <For each={bodyFields()}>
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

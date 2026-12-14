import { type VaultItemKind, type VaultSaveInput, vaultExpiryText } from "@openbot/contracts/ipc";
  isSecretFormField,
  UI_API_KEY_SCOPE_FIELD_ID,
  UI_BLOCK_SUBMIT_ACTION_ID,
  UI_VAULT_SECRET_FIELDS,
  uiConfirmAnswersWithPreview,
import { localizeGmailSendCard } from "@openbot/i18n/source";
import { HealthRequestCard } from "@openbot/ui/features/conversation/HealthRequestCard";
import type { VaultRequestScope } from "@openbot/ui/features/vault/VaultPanel";
import { VaultRequestCard } from "@openbot/ui/features/vault/VaultRequestCard";
import { createMemo, createSignal, onCleanup, Show } from "solid-js";
  agentId?: string | undefined;
  canEditPreview?: boolean | undefined;
  onUnsentPreviewChange?: ((text: string | undefined) => void) | undefined;
  onUnsavedKeyChange?: ((save: (() => Promise<boolean>) | undefined) => void) | undefined;
function vaultFormValues(input: VaultSaveInput): Record<string, string> {
  switch (input.kind) {
    case "login":
      return { website: input.website, username: input.username, password: input.password ?? "" };
    case "card":
      return {
        label: input.label,
        nameOnCard: input.nameOnCard,
        number: input.number ?? "",
        expiry: vaultExpiryText(input.expMonth, input.expYear),
        securityCode: input.securityCode ?? "",
      };
    case "contact": {
      const { kind: _kind, id: _id, agents: _agents, ...fields } = input;
      return fields;
    }
    case "apiKey":
      return {};
  }
}

interface ApiKeyRequest {
  keyFieldId: string;
  name: string;
  placeholder: string | undefined;
  submit: string | undefined;
  scope: VaultRequestScope;
}

function apiKeyRequestOf(block: ConversationUiBlock): ApiKeyRequest | undefined {
  const spec = block.spec;
  if (!block.apiKey || spec.type !== "form") return undefined;
  const key = spec.fields.find(isSecretFormField);
  const scope = spec.fields.find((field) => field.id === UI_API_KEY_SCOPE_FIELD_ID);
  if (!key || (scope?.kind !== "segmented" && scope?.kind !== "select")) return undefined;
  const [first] = scope.options;
  if (first === undefined) return undefined;
  return {
    keyFieldId: key.id,
    name: key.label ?? key.id,
    placeholder: "placeholder" in key ? key.placeholder : undefined,
    submit: spec.submit,
    scope: { label: scope.label ?? scope.id, options: scope.options, value: scope.value ?? first },
  };
}

  const { t, format, errorMessage, sourceText, locale } = useText();
  const shownSpec = createMemo(() =>
    props.block.spec.type === "confirm" ? localizeGmailSendCard(props.block.spec, locale()) : props.block.spec,
  );
    if (current.status === "closed" && current.outcome) return { ...current, outcome: sourceText(current.outcome) };
    const outcome = uiBlockOutcomeText(shownSpec(), current.response, format.list);
  let previewDraft: string | undefined;
  const unsentPreview = () => {
    const spec = props.block.spec;
    return spec.type === "confirm" && previewDraft?.trim() && previewDraft !== spec.preview ? previewDraft : undefined;
  };

  function changePreviewDraft(draft: string | undefined): void {
    previewDraft = draft;
    props.onUnsentPreviewChange?.(unsentPreview());
  }

  function respond(response: UiBlockResponse, preview?: string): void {
    props.onUnsentPreviewChange?.(undefined);
    void send(uiConfirmAnswersWithPreview(spec, response, preview), {
    }).then(() => {
      if (state().status === "pending") props.onUnsentPreviewChange?.(unsentPreview());
  const apiKeyRequest = createMemo(() => apiKeyRequestOf(props.block));

  const prefill = () => {
    const apiKey = apiKeyRequest();
    if (apiKey) return { name: apiKey.name };
    const spec = props.block.spec;
    if (spec.type !== "form") return {};
    return Object.fromEntries(
      spec.fields.flatMap((field) => (field.kind === "text" && field.value ? [[field.id, field.value]] : [])),
    );
  };

  function itemAnswer(input: VaultSaveInput, scope: string | undefined): [Record<string, string>, readonly string[]] {
    const apiKey = apiKeyRequest();
    if (apiKey && input.kind === "apiKey")
      return [
        { [apiKey.keyFieldId]: input.key ?? "", [UI_API_KEY_SCOPE_FIELD_ID]: scope ?? apiKey.scope.value },
        [apiKey.keyFieldId],
      ];
    return [vaultFormValues(input), UI_VAULT_SECRET_FIELDS];
  }

  async function saveVaultItem(input: VaultSaveInput, scope?: string): Promise<void> {
    const answer = props.onAnswer;
    if (!answer || state().status !== "pending") return;
    const [answerValues, secrets] = itemAnswer(input, scope);
    const values = Object.fromEntries(Object.entries(answerValues).filter(([, value]) => value !== ""));
    const response: UiBlockResponse = { actionId: UI_BLOCK_SUBMIT_ACTION_ID, values };
    const kept = Object.fromEntries(Object.entries(values).filter(([id]) => !secrets.includes(id)));
    let failure: unknown;
    setBusy(true);
    setError(undefined);
    const completed = await answer(uiBlockAnswersFromResponse(props.block.spec, response), {
      onError: (cause) => {
        failure = cause;
      },
    }).catch((cause: unknown) => {
      failure = cause;
      return false;
    });
    setBusy(false);
    if (!completed) throw failure ?? new Error(t("uiBlock.error.answerFailed"));
    setSent({ status: "answered", response: { actionId: UI_BLOCK_SUBMIT_ACTION_ID, values: kept } });
    props.onAnswered?.();
  }

  const vaultRequest = (): VaultItemKind | undefined =>
    props.block.vault?.kind ?? (apiKeyRequest() ? "apiKey" : undefined);

    <Show when={props.block.health} fallback={vaultOrBlockCard()}>
      {(health) => (
        <HealthRequestCard
          title={props.block.spec.title ?? ""}
          request={health()}
          status={state().status}
          outcome={state().outcome}
          busy={busy()}
          error={error()}
          onDecline={props.onAnswer ? skip : undefined}
          elementRef={(element) => props.elementRef?.(element)}
        />
    </Show>

  function vaultOrBlockCard() {
    return (
      <Show when={vaultRequest()} fallback={uiBlockCard()}>
        {(kind) => (
          <VaultRequestCard
            kind={kind()}
            title={props.block.spec.title ?? ""}
            agentName={props.agents.find((agent) => agent.id === props.agentId)?.name}
            prefill={prefill()}
            scope={apiKeyRequest()?.scope}
            keyPlaceholder={apiKeyRequest()?.placeholder}
            submitLabel={apiKeyRequest()?.submit}
            status={state().status}
            closedOutcome={state().outcome}
            saved={props.block.vault?.saved}
            values={state().response?.values}
            error={error()}
            busy={busy()}
            onSave={props.onAnswer ? saveVaultItem : undefined}
            onSkip={props.onAnswer ? skip : undefined}
            onUnsavedKeyChange={props.onUnsavedKeyChange}
            elementRef={(element) => props.elementRef?.(element)}
          />
        )}
      </Show>
    );
  }

  function uiBlockCard() {
    return (
      <UiBlockingBlock
        spec={shownSpec()}
        state={state()}
        busy={busy()}
        canEditPreview={props.canEditPreview}
        onPreviewDraftChange={changePreviewDraft}
              imagesAsLinks
            />
          </div>
        )}
      />
    );
  }

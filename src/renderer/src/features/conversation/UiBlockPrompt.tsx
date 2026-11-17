import { type VaultItemKind, type VaultSaveInput, vaultExpiryText } from "@openbot/contracts/ipc";
  isSecretFormField,
  UI_API_KEY_SCOPE_FIELD_ID,
  UI_BLOCK_SUBMIT_ACTION_ID,
  UI_VAULT_SECRET_FIELDS,
  uiConfirmAnswersWithPreview,
import type { VaultRequestScope } from "@openbot/ui/features/vault/VaultPanel";
import { VaultRequestCard } from "@openbot/ui/features/vault/VaultRequestCard";
import { createMemo, createSignal, onCleanup, Show } from "solid-js";
  /** The agent that asks, which a Vault request names. */
  agentId?: string | undefined;
  /** The host reads an edited confirm preview (`ui-block-preview-edit-v1`), so the card can edit it. */
  canEditPreview?: boolean | undefined;
/** The form values of a Vault item, keyed by the field ids of `UI_VAULT_REQUEST_FIELDS`. */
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

/** The `request_api_key` form with the choice of who can use the key, which the Vault card shows. */
interface ApiKeyRequest {
  /** The secret field, whose label is the name of the key. */
  keyFieldId: string;
  name: string;
  placeholder: string | undefined;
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
    scope: { label: scope.label ?? scope.id, options: scope.options, value: scope.value ?? first },
  };
}

  const { t, format, errorMessage, sourceText } = useText();
    // Only the host gives a closed block an outcome, as English source text, such as "Closed by a new message".
    if (current.status === "closed" && current.outcome) return { ...current, outcome: sourceText(current.outcome) };
  function respond(response: UiBlockResponse, preview?: string): void {
    void send(uiConfirmAnswersWithPreview(spec, response, preview), {
  const apiKeyRequest = createMemo(() => apiKeyRequestOf(props.block));

  /** The fields that the agent filled in, or the name of a requested API key. */
  const prefill = () => {
    const apiKey = apiKeyRequest();
    if (apiKey) return { name: apiKey.name };
    const spec = props.block.spec;
    if (spec.type !== "form") return {};
    return Object.fromEntries(
      spec.fields.flatMap((field) => (field.kind === "text" && field.value ? [[field.id, field.value]] : [])),
    );
  };

  /** The answer of the form for the item, and the secret field ids, which the frozen state does not keep. */
  function itemAnswer(input: VaultSaveInput, scope: string | undefined): [Record<string, string>, readonly string[]] {
    const apiKey = apiKeyRequest();
    if (apiKey && input.kind === "apiKey")
      return [
        { [apiKey.keyFieldId]: input.key ?? "", [UI_API_KEY_SCOPE_FIELD_ID]: scope ?? apiKey.scope.value },
        [apiKey.keyFieldId],
      ];
    return [vaultFormValues(input), UI_VAULT_SECRET_FIELDS];
  }

  /**
   * Sends the item as the form's answer. The host saves it to the Vault and gives the agent only its
   * name. The frozen state keeps no secret value. A failure goes to the dialog.
   */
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

  // An API key request opens the Vault dialog when the host offers the Vault, which the scope field shows.
  const vaultRequest = (): VaultItemKind | undefined =>
    props.block.vault?.kind ?? (apiKeyRequest() ? "apiKey" : undefined);

    <Show when={vaultRequest()} fallback={uiBlockCard()}>
      {(kind) => (
        <VaultRequestCard
          kind={kind()}
          title={props.block.spec.title ?? ""}
          agentName={props.agents.find((agent) => agent.id === props.agentId)?.name}
          prefill={prefill()}
          scope={apiKeyRequest()?.scope}
          keyPlaceholder={apiKeyRequest()?.placeholder}
          status={state().status}
          closedOutcome={state().outcome}
          saved={props.block.vault?.saved}
          values={state().response?.values}
          error={error()}
          busy={busy()}
          onSave={props.onAnswer ? saveVaultItem : undefined}
          onSkip={props.onAnswer ? skip : undefined}
          elementRef={(element) => props.elementRef?.(element)}
        />
    </Show>

  function uiBlockCard() {
    return (
      <UiBlockingBlock
        spec={props.block.spec}
        state={state()}
        busy={busy()}
        canEditPreview={props.canEditPreview}
              imagesAsLinks
            />
          </div>
        )}
      />
    );
  }

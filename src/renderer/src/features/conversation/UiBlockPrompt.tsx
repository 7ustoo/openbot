import { type VaultSaveInput, vaultExpiryText } from "@openbot/contracts/ipc";
  UI_API_KEY_SCOPE_FIELD_ID,
  UI_BLOCK_SUBMIT_ACTION_ID,
  UI_VAULT_SECRET_FIELDS,
  type UiVaultRequestKind,
import { VaultRequestCard } from "@openbot/ui/features/vault/VaultRequestCard";
import { createSignal, onCleanup, Show } from "solid-js";
  /** The agent that asks, which a Vault request names. */
  agentId?: string | undefined;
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

  /** The fields that the agent filled in. */
  const prefill = () => {
    const spec = props.block.spec;
    if (spec.type !== "form") return {};
    return Object.fromEntries(
      spec.fields.flatMap((field) => (field.kind === "text" && field.value ? [[field.id, field.value]] : [])),
    );
  };

  /**
   * Sends the item as the form's answer. The host saves it to the Vault and gives the agent only its
   * name. The frozen state keeps no secret value. A failure goes to the dialog.
   */
  async function saveVaultItem(input: VaultSaveInput): Promise<void> {
    const answer = props.onAnswer;
    if (!answer || state().status !== "pending") return;
    const values = Object.fromEntries(Object.entries(vaultFormValues(input)).filter(([, value]) => value !== ""));
    const response: UiBlockResponse = { actionId: UI_BLOCK_SUBMIT_ACTION_ID, values };
    const kept = Object.fromEntries(
      Object.entries(values).filter(([id]) => !UI_VAULT_SECRET_FIELDS.some((secret) => secret === id)),
    );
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

  const vaultRequest = (): UiVaultRequestKind | undefined => props.block.vault?.kind;

    <Show when={vaultRequest()} fallback={uiBlockCard()}>
      {(kind) => (
        <VaultRequestCard
          kind={kind()}
          title={props.block.spec.title ?? ""}
          agentName={props.agents.find((agent) => agent.id === props.agentId)?.name}
          prefill={prefill()}
          status={state().status}
          saved={props.block.vault?.saved}
          values={state().response?.values}
          error={error()}
          busy={busy()}
          onSave={props.onAnswer ? saveVaultItem : undefined}
          onSkip={props.onAnswer ? skip : undefined}
          elementRef={(element) => props.elementRef?.(element)}
        />
    </Show>

  /** The `request_api_key` form shows its choice of who can use the key small, next to the submit button. */
  function footerFieldId() {
    if (props.block.apiKey) return UI_API_KEY_SCOPE_FIELD_ID;
    return undefined;
  }

  function uiBlockCard() {
    return (
      <UiBlockingBlock
        spec={props.block.spec}
        footerFieldId={footerFieldId()}
        state={state()}
        busy={busy()}
              imagesAsLinks
            />
          </div>
        )}
      />
    );
  }

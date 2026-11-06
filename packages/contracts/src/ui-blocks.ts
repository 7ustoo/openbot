import { VAULT_CARD_BRANDS, VAULT_TEXT_LIMIT, type VaultCardBrand } from "./ipc-vault";
/**
 * The answer the host gives itself when nobody answers first, such as the Start button of the plan
 * card that `acknowledge_request` shows. Only the host sets it; an agent cannot.
 */
export interface UiBlockAutoAnswer {
  /** One of the block's actions. */
  actionId: string;
  /** ISO time. The host answers at this time. */
  at: string;
  /** The host gave the answer: nobody answered before `at`. */
  done?: boolean;
}

  /** Not on the `ui-blocks-v1` wire: a remote client shows the block without the countdown. */
  autoAnswer?: UiBlockAutoAnswer;
/** The Vault items that `request_vault_item` asks the user for. */
export type UiVaultRequestKind = "login" | "card" | "contact";
export const UI_VAULT_REQUEST_KINDS = ["login", "card", "contact"] as const satisfies readonly UiVaultRequestKind[];

/**
 * The form field ids of a Vault request, for each kind. The host builds the form with these ids, and
 * the app gives the values of its Vault dialog under them. `expiry` is MM/YY. `country` is an ISO
 * 3166-1 alpha-2 code.
 */
export const UI_VAULT_REQUEST_FIELDS = {
  login: ["website", "username", "password"],
  card: ["label", "nameOnCard", "number", "expiry", "securityCode"],
  contact: ["label", "fullName", "address", "address2", "city", "region", "postalCode", "country", "phone", "email"],
} as const satisfies Record<UiVaultRequestKind, readonly string[]>;

export type UiVaultRequestField<Kind extends UiVaultRequestKind = UiVaultRequestKind> =
  (typeof UI_VAULT_REQUEST_FIELDS)[Kind][number];

/** The fields that only the user types: an agent cannot fill them in, and the stored block drops them. */
export const UI_VAULT_SECRET_FIELDS: readonly UiVaultRequestField[] = ["password", "number", "securityCode"];

/** The item that the user saved from a Vault request. It holds no secret: a card gives its last four digits only. */
export interface UiVaultSavedItem {
  id: string;
  /** The name that the user knows the item by, as the Vault gives it. */
  name: string;
  brand?: VaultCardBrand;
  last4?: string;
}

/**
 * The block is the form of `request_vault_item`: the app draws a Vault card in its place, which opens
 * the Vault dialog. The form fields stay the fallback of a client that does not know this key.
 */
export interface UiBlockVaultRequest {
  kind: UiVaultRequestKind;
  /** Set when the user saved the item. */
  saved?: UiVaultSavedItem;
}

  /**
   * Only the host sets it. Not on the `ui-blocks-v1` wire: a remote client shows the form of the
   * block.
   */
  vault?: UiBlockVaultRequest;
  /**
   * The block is the form of `request_api_key` with the choice of who can use the key: the app draws
   * the field `UI_API_KEY_SCOPE_FIELD_ID` small, next to the submit button. Only the host sets it. Not
   * on the `ui-blocks-v1` wire: a remote client shows the field in the form.
   */
  apiKey?: true;
/** The field of the `request_api_key` form that selects who can use the key: all agents or the asking agent. */
export const UI_API_KEY_SCOPE_FIELD_ID = "scope";

function readAutoAnswer(spec: UiBlockSpec, value: unknown): UiBlockAutoAnswer {
  const record = readRecord(value);
  const actionId = readId(record.actionId);
  check(actionsOf(spec).some((action) => action.id === actionId));
  const at = readString(record.at, UI_BLOCK_LIMITS.timestamp);
  check(Number.isFinite(Date.parse(at)));
  const autoAnswer: UiBlockAutoAnswer = { actionId, at };
  const done = readOptionalBoolean(record.done);
  if (done !== undefined) autoAnswer.done = done;
  return autoAnswer;
}

  if (record.autoAnswer !== undefined) state.autoAnswer = readAutoAnswer(spec, record.autoAnswer);
function readVaultRequest(spec: UiBlockSpec, value: unknown): UiBlockVaultRequest {
  const record = readRecord(value);
  check(spec.type === "form");
  const request: UiBlockVaultRequest = { kind: readOneOf(UI_VAULT_REQUEST_KINDS, record.kind) };
  if (record.saved === undefined) return request;
  const saved = readRecord(record.saved);
  check(isIdentifier(saved.id));
  const item: UiVaultSavedItem = { id: saved.id, name: readString(saved.name, VAULT_TEXT_LIMIT, false) };
  if (saved.brand !== undefined) item.brand = readOneOf(VAULT_CARD_BRANDS, saved.brand);
  if (saved.last4 !== undefined) {
    check(isString(saved.last4) && /^\d{4}$/u.test(saved.last4));
    item.last4 = saved.last4;
  }
  request.saved = item;
  return request;
}

  const block: ConversationUiBlock = {
    version: UI_BLOCK_VERSION,
    blockId: readId(record.blockId),
    spec,
    state: readState(spec, record.state),
  };
  if (record.vault !== undefined) block.vault = readVaultRequest(spec, record.vault);
  // Only a look: a wrong value drops the key, not the block.
  if (record.apiKey === true && spec.type === "form") block.apiKey = true;
  return block;

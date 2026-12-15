import { parseHealthRequest, type UiBlockHealthRequest } from "./health";
import { VAULT_CARD_BRANDS, VAULT_TEXT_LIMIT, type VaultCardBrand } from "./ipc-vault";
export const UI_CONFIRM_EDIT_ACTION_ID = "edit_preview";
export const UI_CONFIRM_PREVIEW_ANSWER_ID = "_preview";
export interface UiBlockAutoAnswer {
  actionId: string;
  at: string;
  done?: boolean;
  allowed?: boolean;
}

  autoAnswer?: UiBlockAutoAnswer;
export type UiVaultRequestKind = "login" | "card" | "contact";
export const UI_VAULT_REQUEST_KINDS = ["login", "card", "contact"] as const satisfies readonly UiVaultRequestKind[];

export const UI_VAULT_REQUEST_FIELDS = {
  login: ["website", "username", "password"],
  card: ["label", "nameOnCard", "number", "expiry", "securityCode"],
  contact: ["label", "fullName", "address", "address2", "city", "region", "postalCode", "country", "phone", "email"],
} as const satisfies Record<UiVaultRequestKind, readonly string[]>;

export type UiVaultRequestField<Kind extends UiVaultRequestKind = UiVaultRequestKind> =
  (typeof UI_VAULT_REQUEST_FIELDS)[Kind][number];

export const UI_VAULT_SECRET_FIELDS: readonly UiVaultRequestField[] = ["password", "number", "securityCode"];

export interface UiVaultSavedItem {
  id: string;
  name: string;
  brand?: VaultCardBrand;
  last4?: string;
}

export interface UiBlockVaultRequest {
  kind: UiVaultRequestKind;
  saved?: UiVaultSavedItem;
}

  vault?: UiBlockVaultRequest;
  apiKey?: true;
  location?: true;
  health?: UiBlockHealthRequest;
export const UI_API_KEY_SCOPE_FIELD_ID = "scope";

export const UI_LOCATION_FIELD_ID = "location";

export const UI_HEALTH_FIELD_ID = "health";

function readAutoAnswer(spec: UiBlockSpec, value: unknown): UiBlockAutoAnswer {
  const record = readRecord(value);
  const actionId = readId(record.actionId);
  check(actionsOf(spec).some((action) => action.id === actionId));
  const at = readString(record.at, UI_BLOCK_LIMITS.timestamp);
  check(Number.isFinite(Date.parse(at)));
  const autoAnswer: UiBlockAutoAnswer = { actionId, at };
  const done = readOptionalBoolean(record.done);
  if (done !== undefined) autoAnswer.done = done;
  const allowed = readOptionalBoolean(record.allowed);
  if (allowed !== undefined) autoAnswer.allowed = allowed;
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
  if (record.apiKey === true && spec.type === "form") block.apiKey = true;
  if (record.location === true && spec.type === "form") block.location = true;
  const health = spec.type === "form" ? parseHealthRequest(record.health) : null;
  if (health) block.health = health;
  return block;
export function uiConfirmPreviewEditable(spec: UiBlockSpec): boolean {
  return (
    spec.type === "confirm" &&
    spec.preview !== undefined &&
    spec.actions.some((action) => action.id === UI_CONFIRM_EDIT_ACTION_ID)
  );
}

export function uiConfirmPreviewEdit<Answer extends readonly string[]>(
  spec: UiBlockSpec,
  answers: Readonly<Record<string, Answer>>,
): { answers: Record<string, Answer>; preview?: string } | null {
  const { [UI_CONFIRM_PREVIEW_ANSWER_ID]: edit, ...rest } = answers;
  if (edit === undefined) return { answers: rest };
  const [text, ...more] = edit;
  if (spec.type !== "confirm" || !uiConfirmPreviewEditable(spec) || more.length > 0) return null;
  if (!isBoundedString(text, UI_BLOCK_LIMITS.preview) || !text.trim()) return null;
  return text === spec.preview ? { answers: rest } : { answers: rest, preview: text };
}

export function uiConfirmAnswersWithPreview(
  spec: UiBlockSpec,
  response: UiBlockResponse,
  preview: string | undefined,
): Record<string, string[]> {
  const answers = uiBlockAnswersFromResponse(spec, response);
  const changed = preview !== undefined && spec.type === "confirm" && preview !== spec.preview;
  return changed ? { ...answers, [UI_CONFIRM_PREVIEW_ANSWER_ID]: [preview] } : answers;
}


import { isDynamicRecord, isString } from "../runtime-values";
import { normalizeConversationUiBlock, type UiBlockState } from "../ui-blocks";
import type { TeamProtocolV7BaseJsonObject, TeamProtocolV7BaseJsonValue } from "./v7-base";

/**
 * Frozen optional ui-blocks-v1 contract: the interactive block of an `ask_ui` question prompt. It adds
 * `uiBlock` (a `ConversationUiBlock`, see `ui-blocks.ts`) beside the frozen keys of a message in:
 *
 * - `messages` and `references` of `GET /v1/agents/:agentId/conversation` and
 *   `GET /v1/agents/:agentId/conversation-page`;
 * - the `snapshot` of a `conversation` event and the `page` of a `conversation-page` event.
 *
 * The host adds it only for a client that advertises the capability, on protocol 7, so the wire of
 * every released client stays as it was. Such a client reads the message as its fallback: a question
 * prompt that it answers through the released prompt route. A host without the capability never
 * sends `uiBlock`, so a client accepts it whenever it is present. A present block that
 * `normalizeConversationUiBlock` refuses fails closed; the host stores only blocks it accepts. The
 * block goes out normalized, with only known keys. Widening any of it needs a second capability string.
 */
export const TEAM_UI_BLOCKS_CAPABILITY = "ui-blocks-v1";


/**
 * The state as this capability sends it. `autoAnswer` came later, so it stays off this wire: the client
 * shows the block without the countdown, and the host still answers at its time.
 */
function v1State({ autoAnswer: _autoAnswer, ...state }: UiBlockState): UiBlockState {
  return state;
}

/** `projected` with the block of each message of `source` that has one, within the wire budget. */
export function withConversationUiBlocks(
  projected: TeamProtocolV7BaseJsonValue,
  source: unknown,
): TeamProtocolV7BaseJsonValue {
  if (!isDynamicRecord(projected) || !isDynamicRecord(source)) return projected;
    // `vault` and `apiKey` came later, so they stay off this wire: a remote client shows the form of the block.
    const { vault: _vault, apiKey: _apiKey, ...v1Block } = normalized;
    const json = JSON.stringify({ ...v1Block, state: v1State(v1Block.state) });
  const withBlock = (message: TeamProtocolV7BaseJsonValue): TeamProtocolV7BaseJsonValue => {
    if (!isDynamicRecord(message) || !isString(message.id)) return message;
    const uiBlock = blocks.get(message.id);
    return uiBlock === undefined ? message : { ...message, uiBlock };
  };
  const result: TeamProtocolV7BaseJsonObject = { ...projected };
  if (Array.isArray(result.messages)) result.messages = result.messages.map(withBlock);
  if (isDynamicRecord(result.references)) {
    result.references = Object.fromEntries(
      Object.entries(result.references).map(([id, value]) => [id, withBlock(value)]),
    );
  }
  return result;
}

import { parseJsonValue } from "../json-value";
import { isDynamicRecord, isString, isValueArray } from "../runtime-values";
import { normalizeConversationUiBlock, type UiBlockState } from "../ui-blocks";
import type { TeamProtocolV7BaseJsonObject, TeamProtocolV7BaseJsonValue } from "./v7-base";

export const TEAM_UI_BLOCKS_CAPABILITY = "ui-blocks-v1";


function v1State({ autoAnswer: _autoAnswer, ...state }: UiBlockState): UiBlockState {
  return state;
}

export function withConversationUiBlocks(
  projected: TeamProtocolV7BaseJsonValue,
  source: unknown,
): TeamProtocolV7BaseJsonValue {
  if (!isDynamicRecord(projected) || !isDynamicRecord(source)) return projected;
  const fromMessages = isValueArray(source.messages) ? source.messages : [];
    const { vault: _vault, apiKey: _apiKey, location: _location, health: _health, ...v1Block } = normalized;
    const json = JSON.stringify({ ...v1Block, state: v1State(v1Block.state) });
    if (isString(message.id)) candidates.push({ id: message.id, block: parseJsonValue(json), size: json.length });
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

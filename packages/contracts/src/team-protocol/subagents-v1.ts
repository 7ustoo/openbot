import { clampConversationSubagents, isConversationSubagents } from "../ipc-conversation-subagents";
import { parseJsonValue } from "../json-value";
import { isDynamicRecord, isString, isValueArray } from "../runtime-values";
import type { TeamProtocolV7BaseJsonObject, TeamProtocolV7BaseJsonValue } from "./v7-base";

export const TEAM_SUBAGENTS_CAPABILITY = "subagents-v1";

const CONVERSATION_SUBAGENTS_WIRE_BUDGET = 1_000_000;

export function withConversationSubagents(
  projected: TeamProtocolV7BaseJsonValue,
  source: unknown,
): TeamProtocolV7BaseJsonValue {
  if (!isDynamicRecord(projected) || !isDynamicRecord(source)) return projected;
  const fromMessages = isValueArray(source.messages) ? source.messages : [];
    if (!isDynamicRecord(message) || message.subagents === undefined) continue;
    if (!isConversationSubagents(message.subagents)) throw new Error("Invalid conversation subagents.");
    const json = JSON.stringify(clampConversationSubagents(message.subagents) ?? []);
    if (isString(message.id)) candidates.push({ id: message.id, subagents: parseJsonValue(json), size: json.length });
  const withSubagents = (message: TeamProtocolV7BaseJsonValue): TeamProtocolV7BaseJsonValue => {
    if (!isDynamicRecord(message) || !isString(message.id)) return message;
    const subagents = lists.get(message.id);
    return subagents === undefined ? message : { ...message, subagents };
  };
  const result: TeamProtocolV7BaseJsonObject = { ...projected };
  if (Array.isArray(result.messages)) result.messages = result.messages.map(withSubagents);
  if (isDynamicRecord(result.references)) {
    result.references = Object.fromEntries(
      Object.entries(result.references).map(([id, value]) => [id, withSubagents(value)]),
    );
  }
  return result;
}

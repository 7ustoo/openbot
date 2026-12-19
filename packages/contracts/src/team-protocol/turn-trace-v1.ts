import { isConversationTurnTrace } from "../ipc-conversation-trace";
import { parseJsonValue } from "../json-value";
import { isDynamicRecord, isString, isValueArray } from "../runtime-values";
import type { TeamProtocolV8BaseJsonValue } from "./v8-base";

export const TEAM_TURN_TRACE_CAPABILITY = "turn-trace-v1";

const TRACE_WIRE_BUDGET = 1_000_000;
const TRACE_FIELDS = [
  "startedAt",
  "endedAt",
  "steps",
  "modelRequests",
  "tokens",
  "cachedInput",
  "costUsd",
  "id",
  "kind",
  "text",
  "command",
  "recipientAgentIds",
  "durationMs",
  "failed",
  "error",
];

export function withConversationTraces(
  projected: TeamProtocolV8BaseJsonValue,
  source: unknown,
): TeamProtocolV8BaseJsonValue {
  if (!isDynamicRecord(projected) || !isDynamicRecord(source)) return projected;
  const messages = isValueArray(source.messages) ? source.messages : [];
  const references = isDynamicRecord(source.references) ? Object.values(source.references) : [];
  const traces = new Map<string, TeamProtocolV8BaseJsonValue>();
  let remaining = TRACE_WIRE_BUDGET;
  for (const message of [...messages.toReversed(), ...references]) {
    if (!isDynamicRecord(message) || !isString(message.id) || message.trace === undefined) continue;
    if (!isConversationTurnTrace(message.trace)) throw new Error("Invalid conversation trace.");
    if (traces.has(message.id)) continue;
    const json = JSON.stringify(message.trace, TRACE_FIELDS);
    if (json.length > remaining) continue;
    remaining -= json.length;
    traces.set(message.id, parseJsonValue(json));
  }
  if (traces.size === 0) return projected;
  const attach = (message: TeamProtocolV8BaseJsonValue): TeamProtocolV8BaseJsonValue => {
    if (!isDynamicRecord(message) || !isString(message.id)) return message;
    const trace = traces.get(message.id);
    return trace === undefined ? message : { ...message, trace };
  };
  return {
    ...projected,
    ...(Array.isArray(projected.messages) ? { messages: projected.messages.map(attach) } : {}),
    ...(isDynamicRecord(projected.references)
      ? {
          references: Object.fromEntries(
            Object.entries(projected.references).map(([id, message]) => [id, attach(message)]),
          ),
        }
      : {}),
  };
}

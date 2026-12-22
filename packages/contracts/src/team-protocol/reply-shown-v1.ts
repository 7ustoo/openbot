import { type AgentEvent, isAgentEvent } from "../ipc-agent-events";
import { isDynamicRecord } from "../runtime-values";

export const REPLY_SHOWN_CAPABILITY = "reply-shown-v1";

export type ReplyShownEvent = Extract<AgentEvent, { type: "reply-shown" }>;

export function replyShownEvent(input: unknown): ReplyShownEvent | null {
  if (!isDynamicRecord(input) || input.type !== "reply-shown") return null;
  if (!isAgentEvent(input) || input.type !== "reply-shown") throw new Error("Invalid shown reply event.");
  const { agentId, threadId, turnId } = input;
  return { type: "reply-shown", agentId, threadId, turnId };
}

import { type AgentEvent, isAgentEvent } from "../ipc-agent-events";
import { isDynamicRecord } from "../runtime-values";

export const ROUTINE_PAUSED_EVENT_CAPABILITY = "routine-paused-event-v1";

export type RoutinePausedEvent = Extract<AgentEvent, { type: "routine-paused" }>;

export function routinePausedEvent(input: unknown): RoutinePausedEvent | null {
  if (!isDynamicRecord(input) || input.type !== "routine-paused") return null;
  if (!isAgentEvent(input) || input.type !== "routine-paused") throw new Error("Invalid routine paused event.");
  const { agentId, routineId, name, reason } = input;
  return { type: "routine-paused", agentId, routineId, name, reason };
}

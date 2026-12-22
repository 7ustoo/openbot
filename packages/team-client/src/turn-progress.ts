import type { AgentEvent } from "@openbot/contracts/ipc";
import { sourceText } from "@openbot/i18n/source";

type TurnProgressEvent = Extract<AgentEvent, { type: "turn-progress" }>;

export function shownTurnProgress(event: TurnProgressEvent): { detail: string; activity?: string; openCount?: number } {
  const { detail, activity, openCalls } = event;
  if (!openCalls) return { detail, ...(activity ? { activity } : {}) };
  return {
    detail:
      openCalls.count > 1 ? sourceText("status.agent.stepsRunning", { count: openCalls.count }) : openCalls.detail,
    activity: openCalls.activity,
    openCount: openCalls.count,
  };
}

export function withCallLine<Line extends { text: string; callId?: string | undefined }>(
  turn: readonly Line[],
  callId: string,
  text: string,
): readonly Line[] | null {
  const known = turn.find((line) => line.callId === callId);
  if (!known) return null;
  return known.text === text ? turn : turn.map((line) => (line === known ? { ...line, text } : line));
}

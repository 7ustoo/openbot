import { isMissionControlState, type MissionControlState } from "@openbot/contracts/mission-control";

export function decodeMissionControlState(value: unknown): MissionControlState {
  if (!isMissionControlState(value)) throw new Error("Invalid Mission Control state.");
  return value;
}

import { INPUT_LIMITS } from "@openbot/contracts/input-limits";
import {
  isMissionControlBounds,
  isMissionControlShowInput,
  type MissionControlBounds,
  type MissionControlShowInput,
  parseMissionControlUrl,
} from "@openbot/contracts/mission-control";
import type { MissionControlEmbed } from "../mission-control-embed";
import { eventHandler, eventPayloadHandler, type IpcGroupHandlers } from "./define-ipc-group";
import { stringPayload } from "./validation";

export function missionControlIpcHandlers({
  embed,
}: {
  embed: MissionControlEmbed;
}): Pick<IpcGroupHandlers, "missionControl"> {
  return {
    missionControl: {
      show: eventPayloadHandler(parseShow, (event, input) => {
        embed.show(event.sender, input.url, input.bounds);
      }),
      hide: eventHandler((event) => {
        embed.hide(event.sender);
      }),
      setBounds: eventPayloadHandler(parseBounds, (event, bounds) => {
        embed.setBounds(event.sender, bounds);
      }),
      navigate: eventPayloadHandler(parseUrl, (event, url) => {
        embed.navigate(event.sender, url);
      }),
      reload: eventHandler((event) => {
        embed.reload(event.sender);
      }),
    },
  };
}

function parseShow(value: unknown): MissionControlShowInput {
  if (!isMissionControlShowInput(value)) throw new Error("Invalid Mission Control view.");
  const url = parseMissionControlUrl(value.url);
  if (url === null) throw new Error("Invalid Mission Control URL.");
  return { url, bounds: value.bounds };
}

function parseBounds(value: unknown): MissionControlBounds {
  if (!isMissionControlBounds(value)) throw new Error("Invalid Mission Control bounds.");
  return value;
}

function parseUrl(value: unknown): string {
  const url = parseMissionControlUrl(stringPayload("URL", INPUT_LIMITS.browserUrl)(value));
  if (url === null) throw new Error("Invalid Mission Control URL.");
  return url;
}

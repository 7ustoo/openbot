import { agentAccessRank, canAdministerServer } from "@openbot/contracts/ipc";
import {
  GLIDE_CAPABILITY,
  parseScreenAssistantInk,
  parseScreenAssistantPreparation,
  parseScreenAssistantStep,
  SCREEN_ASSISTANT_CAPABILITY,
  SCREEN_ASSISTANT_INK_CAPABILITY,
  SCREEN_ASSISTANT_INK_ROUTE,
  SCREEN_ASSISTANT_PREPARE_CAPABILITY,
  SCREEN_ASSISTANT_PREPARE_ROUTE,
  SCREEN_ASSISTANT_REPLY_CAPABILITY,
  SCREEN_ASSISTANT_REPLY_LIMIT,
  SCREEN_ASSISTANT_ROUTE,
  type ScreenAssistantPreparation,
  type ScreenAssistantPreviewEvent,
  type ScreenAssistantStep,
  screenAssistantEditsText,
} from "@openbot/contracts/team-protocol/screen-assistant-v1";
import { isFixedSourceText, sourceText } from "@openbot/i18n/source";
import { runCauseEffect } from "../../backend/effect-boundary";
import { observeInk } from "../screen-assistant-ink-stream";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAgentLevel } from "./request-helpers";

function inkObserver(
  context: TeamApiRequestContext,
  { requestId, width, height }: ReturnType<typeof parseScreenAssistantInk>,
  permitted: () => boolean,
  send: (event: ScreenAssistantPreviewEvent) => void,
) {
  let sequence = 0;
  const active = () => !context.response.destroyed && !context.response.writableEnded && permitted();
  const sendInk = (text: string) => {
    if (!active()) return;
    sequence++;
    send({
      type: "screen-assistant-ink",
      requestId,
      sequence,
      text: text.length <= SCREEN_ASSISTANT_REPLY_LIMIT ? text : "",
    });
  };
  return observeInk({
    size: { width, height },
    reply: context.capabilities.has(SCREEN_ASSISTANT_REPLY_CAPABILITY)
      ? (preview) => {
          if (!active()) return;
          sequence++;
          send({ type: "screen-assistant-reply", requestId, sequence, preview });
        }
      : undefined,
    show: (marks) => sendInk(marks.length ? JSON.stringify({ mode: "done", marks }) : ""),
    edits: (_plan, answer) => sendInk(answer && screenAssistantEditsText(answer)),
  });
}

export async function routeScreenAssistant(
  context: TeamApiRequestContext,
  agents: Pick<TeamApiAgents, "prepareScreenAssistant" | "screenAssistantStep" | "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
  sendInk: (event: ScreenAssistantPreviewEvent) => void,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json } = context;
  const prepare = url.pathname === SCREEN_ASSISTANT_PREPARE_ROUTE;
  const ink = url.pathname === SCREEN_ASSISTANT_INK_ROUTE;
  if (method !== "POST" || (!prepare && !ink && url.pathname !== SCREEN_ASSISTANT_ROUTE)) return "unmatched";
  if (
    !capabilities.has(SCREEN_ASSISTANT_CAPABILITY) ||
    (prepare && !capabilities.has(SCREEN_ASSISTANT_PREPARE_CAPABILITY)) ||
    (ink && !capabilities.has(SCREEN_ASSISTANT_INK_CAPABILITY))
  )
    throw new HttpError(400, sourceText("error.team.requestFailed"));
  const body = await readJson(request);
  let input: ScreenAssistantStep | (ScreenAssistantPreparation & { prompt?: never });
  let drawing: ReturnType<typeof parseScreenAssistantInk> | undefined;
  try {
    if (ink) {
      drawing = parseScreenAssistantInk(body);
      input = drawing.step;
    } else input = prepare ? parseScreenAssistantPreparation(body) : parseScreenAssistantStep(body);
  } catch {
    throw new HttpError(400, sourceText("error.team.requestFailed"));
  }
  const canChat = (id: string) => agentAccessRank(context.agentLevel(id)) >= agentAccessRank("chat");
  const permitted = () =>
    "glide" in input
      ? canAdministerServer(context.member.role) ||
        agents.listAgents().some(({ id }) => !hiddenAgentIds.has(id) && canChat(id))
      : canChat(input.agentId);
  if ("glide" in input) {
    if (!capabilities.has(GLIDE_CAPABILITY)) throw new HttpError(400, sourceText("error.team.requestFailed"));
    if (!permitted()) throw new HttpError(403, sourceText("error.kind.permission"));
  } else {
    if (hiddenAgentIds.has(input.agentId) || !agents.listAgents().some((agent) => agent.id === input.agentId))
      throw new HttpError(404, sourceText("error.team.agentNotFound"));
    requireAgentLevel(context, input.agentId, "chat");
  }
  try {
    if (input.prompt === undefined) {
      await runCauseEffect(agents.prepareScreenAssistant(input));
      return json(200, {});
    }
    const observe = drawing ? inkObserver(context, drawing, permitted, sendInk) : undefined;
    return json(200, await runCauseEffect(agents.screenAssistantStep(input, observe)));
  } catch (error) {
    if (error instanceof Error && isFixedSourceText(error.message)) throw new HttpError(409, error.message);
    throw error;
  }
}

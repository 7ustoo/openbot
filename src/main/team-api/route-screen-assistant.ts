import { agentAccessRank, canAdministerServer } from "@openbot/contracts/ipc";
import {
  GLIDE_CAPABILITY,
  parseScreenAssistantCancel,
  parseScreenAssistantInk,
  parseScreenAssistantPreparation,
  parseScreenAssistantRequest,
  SCREEN_ASSISTANT_CANCEL_ROUTE,
  SCREEN_ASSISTANT_CODECS,
  SCREEN_ASSISTANT_INK_ROUTE,
  SCREEN_ASSISTANT_PREPARE_ROUTE,
  SCREEN_ASSISTANT_REPLY_LIMIT,
  type ScreenAssistantPreviewEvent,
  screenAssistantEditsText,
} from "@openbot/contracts/team-protocol/screen-assistant-v1";
import { isFixedSourceText, sourceText } from "@openbot/i18n/source";
import { runCauseEffect } from "../../backend/effect-boundary";
import { observeInk } from "../screen-assistant-ink-stream";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson } from "./request-helpers";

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
    reply: (preview) => {
      if (!active()) return;
      sequence++;
      send({ type: "screen-assistant-reply", requestId, sequence, preview });
    },
    show: (marks) => sendInk(marks.length ? JSON.stringify({ mode: "done", marks }) : ""),
    edits: (_plan, answer) => sendInk(answer && screenAssistantEditsText(answer)),
  });
}

const EARLY_CANCEL_MS = 30_000;

export class ScreenAssistantSteps {
  readonly #steps = new Map<string, AbortController>();

  start(sessionId: string, requestId: string): AbortController {
    const key = JSON.stringify([sessionId, requestId]);
    const earlier = this.#steps.get(key);
    if (earlier?.signal.aborted) return earlier;
    earlier?.abort();
    const step = new AbortController();
    this.#steps.set(key, step);
    return step;
  }

  end(sessionId: string, requestId: string, step: AbortController): void {
    const key = JSON.stringify([sessionId, requestId]);
    if (this.#steps.get(key) === step) this.#steps.delete(key);
  }

  cancel(sessionId: string, requestId: string): void {
    const running = this.#steps.get(JSON.stringify([sessionId, requestId]));
    if (running) {
      running.abort();
      return;
    }
    const early = this.start(sessionId, requestId);
    early.abort();
    setTimeout(() => this.end(sessionId, requestId, early), EARLY_CANCEL_MS).unref();
  }
}

function parseInput<T>(parse: (value: unknown) => T, body: unknown): T {
  try {
    return parse(body);
  } catch {
    throw new HttpError(400, sourceText("error.team.requestFailed"));
  }
}

export async function routeScreenAssistant(
  context: TeamApiRequestContext,
  agents: Pick<TeamApiAgents, "prepareScreenAssistant" | "screenAssistantStep" | "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
  steps: ScreenAssistantSteps,
  sendInk: (event: ScreenAssistantPreviewEvent) => void,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, response, sessionId, json } = context;
  if (method !== "POST" || !SCREEN_ASSISTANT_CODECS.has(url.pathname)) return "unmatched";
  if (!capabilities.has(GLIDE_CAPABILITY)) throw new HttpError(400, sourceText("error.team.requestFailed"));
  const body = await readJson(request);
  if (url.pathname === SCREEN_ASSISTANT_CANCEL_ROUTE) {
    steps.cancel(sessionId, parseInput(parseScreenAssistantCancel, body).requestId);
    return json(200, {});
  }
  const permitted = () =>
    canAdministerServer(context.member.role) ||
    agents
      .listAgents()
      .some(({ id }) => !hiddenAgentIds.has(id) && agentAccessRank(context.agentLevel(id)) >= agentAccessRank("chat"));
  const requirePermission = () => {
    if (!permitted()) throw new HttpError(403, sourceText("error.kind.permission"));
  };
  try {
    if (url.pathname === SCREEN_ASSISTANT_PREPARE_ROUTE) {
      const preparation = parseInput(parseScreenAssistantPreparation, body);
      requirePermission();
      await runCauseEffect(agents.prepareScreenAssistant(preparation));
      return json(200, {});
    }
    const drawing = url.pathname === SCREEN_ASSISTANT_INK_ROUTE ? parseInput(parseScreenAssistantInk, body) : undefined;
    const { requestId, step } = drawing ?? parseInput(parseScreenAssistantRequest, body);
    requirePermission();
    const observe = drawing ? inkObserver(context, drawing, permitted, sendInk) : undefined;
    const running = steps.start(sessionId, requestId);
    const { signal } = running;
    const closed = () => running.abort();
    response.once("close", closed);
    try {
      if (signal.aborted) throw new HttpError(409, sourceText("error.team.requestFailed"));
      const answer = await runCauseEffect(agents.screenAssistantStep(step, observe), { signal });
      return json(200, answer);
    } catch (error) {
      if (signal.aborted) throw new HttpError(409, sourceText("error.team.requestFailed"));
      throw error;
    } finally {
      response.off("close", closed);
      steps.end(sessionId, requestId, running);
    }
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError) && isFixedSourceText(error.message))
      throw new HttpError(409, error.message);
    throw error;
  }
}

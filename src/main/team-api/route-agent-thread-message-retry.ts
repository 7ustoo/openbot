import {
  AGENT_THREAD_MESSAGE_RETRY_CAPABILITY,
  AGENT_THREAD_MESSAGE_RETRY_ROUTE,
} from "@openbot/contracts/team-protocol/agent-thread-message-retry-v1";
import { sourceText } from "@openbot/i18n/source";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { TeamApiAgents, TeamApiAgentTasks } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAgentLevel, requireListedAgent, stringField } from "./request-helpers";

export async function routeAgentThreadMessageRetry(
  context: TeamApiRequestContext,
  tasks: TeamApiAgentTasks | undefined,
  agents: Pick<TeamApiAgents, "retryThreadMessage">,
  hiddenAgentIds: ReadonlySet<string>,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json } = context;
  if (method !== "POST" || url.pathname !== AGENT_THREAD_MESSAGE_RETRY_ROUTE) return "unmatched";
  if (!tasks || !capabilities.has(AGENT_THREAD_MESSAGE_RETRY_CAPABILITY))
    throw new HttpError(400, sourceText("error.team.turnRetryUnsupported"));
  const body = await readJson(request);
  const agentId = stringField(body, "agentId");
  if (hiddenAgentIds.has(agentId)) throw new HttpError(404, sourceText("error.team.agentNotFound"));
  requireListedAgent(tasks, agentId);
  requireAgentLevel(context, agentId, "chat");
  const input = { agentId, taskId: stringField(body, "taskId"), messageId: stringField(body, "messageId") };
  try {
    await runCauseEffect(agents.retryThreadMessage(input));
  } catch (error) {
    if (error instanceof Error && REFUSALS().includes(error.message)) throw new HttpError(409, error.message);
    throw error;
  }
  return json(200, {});
}

const REFUSALS = () => [
  sourceText("error.agent.retryUnavailable"),
  sourceText("error.backend.threadNotFound"),
  sourceText("error.backend.threadArchived"),
];

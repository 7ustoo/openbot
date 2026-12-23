import type { ServerChecks } from "@/features/workspace/model/workspace-types";

export function agentDeleteBodyKey(checks: Pick<ServerChecks, "agentDeleteStopsWork">, serverId: string) {
  return checks.agentDeleteStopsWork(serverId)
    ? "mobile.agent.menu.deleteBodyStopsWork"
    : "mobile.agent.menu.deleteBody";
}

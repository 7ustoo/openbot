import { adminRoute, empty, fields, identifier, type OptionalRouteCodec } from "./admin-wire";

export const AGENT_THREAD_MESSAGE_RETRY_CAPABILITY = "agent-thread-message-retry-v1";

export const AGENT_THREAD_MESSAGE_RETRY_ROUTE = "/v1/agent-thread-messages/retry";

export const AGENT_THREAD_MESSAGE_RETRY_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [
    AGENT_THREAD_MESSAGE_RETRY_ROUTE,
    adminRoute(fields({ agentId: identifier, taskId: identifier, messageId: identifier }), empty),
  ],
]);

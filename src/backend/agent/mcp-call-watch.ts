import { getString } from "../protocol";
import { mcpCall } from "./thread-items";

const IN_USE =
  /\b(?:browser|profile|address|port|database|file|directory|folder|device|socket)\b[^\n\\]{0,80}?\b(?:already (?:in use|running|open)|(?:is|are) in use|is locked)\b|\b(?:conflicting|could not (?:set|get|acquire|obtain)|failed to (?:acquire|obtain)|unable to (?:acquire|obtain))\b[^\n\\]{0,30}?\block\b|\bused by another process\b|\b(?:EADDRINUSE|EBUSY|ProcessSingleton)\b|\bresource (?:busy|temporarily unavailable)\b|\bonly one usage of each socket address\b/iu;

const ENDED_BY_PERSON =
  /\buser (?:doesn't|does not|didn't|did not) (?:want|allow|approve)\b|\bby (?:the )?user\b(?! (?:data|profile))|\buser (?:cancell?ed|rejected|declined|denied|interrupted|stopped)\b|\b(?:tool|call|turn|request|operation)\b[^\n\\]{0,30}?\b(?:interrupted|aborted|cancell?ed)\b|\bAbortError\b/iu;

interface ThreadCalls {
  turnId: string | null;
  answered: Set<string>;
  failedTools: Set<string>;
}

interface BlockedMcpServer {
  server: string | null;
  threadId: string | null;
}

export class McpCallWatch {
  readonly #serverOf: (reported: string) => string | null;
  readonly #threads = new Map<string, ThreadCalls>();

  constructor(serverOf: (reported: string) => string | null) {
    this.#serverOf = serverOf;
  }

  blockedServer(params: unknown): BlockedMcpServer | null {
    const call = mcpCall(params);
    if (!call) return null;
    const threadId = getString(params, "threadId");
    const answer = call.failed ? call.answer() : "";
    const inUse = IN_USE.test(answer);
    if (!inUse && ENDED_BY_PERSON.test(answer)) return null;
    if (call.reported === null) return inUse ? { server: null, threadId } : null;
    const server = this.#serverOf(call.reported);
    if (server === null || threadId === null) return null;
    const calls = this.#callsOf(threadId, getString(params, "turnId"));
    if (!call.failed) {
      calls.answered.add(server);
      calls.failedTools.delete(call.tool);
      return null;
    }
    const failedBefore = calls.failedTools.has(call.tool);
    calls.failedTools.add(call.tool);
    return inUse || failedBefore || !calls.answered.has(server) ? { server, threadId } : null;
  }

  endTurn(threadId: string | null): void {
    const calls = threadId === null ? undefined : this.#threads.get(threadId);
    if (!threadId || !calls) return;
    calls.answered.clear();
    if (calls.failedTools.size === 0) this.#threads.delete(threadId);
  }

  #callsOf(threadId: string, turnId: string | null): ThreadCalls {
    const known = this.#threads.get(threadId);
    if (known && (turnId === null || known.turnId === turnId)) return known;
    const calls = { turnId, answered: new Set<string>(), failedTools: known?.failedTools ?? new Set<string>() };
    this.#threads.set(threadId, calls);
    return calls;
  }
}

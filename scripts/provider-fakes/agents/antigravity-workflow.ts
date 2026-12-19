import { existsSync } from "node:fs";
import { join } from "node:path";
import { logEntry, serveFakeAcpAgent } from "../acp-agent";

if (process.argv.includes("--version")) {
  process.stdout.write("1.5.4\n");
  process.exit(0);
}
if (process.argv.includes("-p")) process.exit(0);

const models = { availableModels: [{ modelId: "gemini-flash", name: "Gemini Flash" }], currentModelId: "gemini-flash" };
const sessions = new Map<string, string>();
const finish = (task: string) => existsSync(join(process.env.FAKE_FINISH_DIR ?? "", task));

serveFakeAcpAgent({
  initialize: (request, peer) =>
    peer.reply(request, {
      protocolVersion: 1,
      agentInfo: { name: "Antigravity ACP Server", version: "1.5.4" },
      agentCapabilities: { loadSession: true, sessionCapabilities: { resume: {}, list: {} } },
      authMethods: [],
    }),
  "session/new": (request, peer) => peer.reply(request, { sessionId: crypto.randomUUID(), models }),
  "session/resume": (request, peer) => peer.reply(request, { sessionId: request.params.sessionId, models }),
  "session/list": (request, peer) => {
    const listed = Array.from(sessions, ([sessionId, task]) => {
      const ready = finish(task);
      logEntry({ event: "list", task, ready });
      if (task === "direct" && ready) {
        peer.say(sessionId, "Image ready");
        peer.update(sessionId, { sessionUpdate: "usage_update", used: 100, size: 1000 });
      }
      return { sessionId, cwd: request.params.cwd, updatedAt: new Date(ready ? 2000 : 1000).toISOString() };
    });
    peer.reply(request, { sessions: listed });
  },
  "session/prompt": (request, peer) => {
    const sessionId = request.params.sessionId ?? "";
    const text = (request.params.prompt ?? []).map((part) => part.text ?? "").join("");
    const task = /check-workflow-(\w+)/u.exec(text)?.[1];
    if (task) {
      sessions.set(sessionId, task);
      logEntry({ event: "start", task });
      if (task !== "empty") {
        peer.update(sessionId, {
          sessionUpdate: "tool_call",
          toolCallId: "child",
          title: task === "timer" ? "schedule" : "invoke_subagent",
          kind: "other",
          status: "completed",
          rawOutput: null,
        });
      }
      peer.say(sessionId, task === "quiet" ? "[[no-update]]" : task === "answered" ? "Immediate" : "\n");
    } else if (text.includes("<openbot_background_wake>")) {
      const origin = sessions.get(sessionId);
      logEntry({ event: "wake", task: origin });
      if (origin === "echo") {
        peer.say(sessionId, "Repeated result");
        peer.update(sessionId, { sessionUpdate: "user_message_chunk", content: { type: "text", text } });
      }
      peer.say(sessionId, origin === "silent" ? "\n" : "Image ready");
    } else peer.say(sessionId, "Ready");
    peer.reply(request, { stopReason: "end_turn" });
  },
});

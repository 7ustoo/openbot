import { type AcpPeer, serveFakeAcpAgent } from "../acp-agent";

const MODELS = {
  availableModels: [{ modelId: "opencode/fake-free", name: "Fake Free" }],
  currentModelId: "opencode/fake-free",
};
const SHELL_CALLS = ["call-1", "call-2", "call-3"];
const STEP_MS = Number(process.env.FAKE_STEP_MS ?? "50");
let count = 0;

const pause = () => new Promise((done) => setTimeout(done, STEP_MS));

async function work(peer: AcpPeer, sessionId: string): Promise<void> {
  for (const toolCallId of SHELL_CALLS)
    peer.update(sessionId, {
      sessionUpdate: "tool_call",
      toolCallId,
      title: "shell",
      kind: "execute",
      status: "pending",
      rawInput: { cwd: process.cwd() },
    });
  for (const repeat of [1, 2])
    for (const [index, toolCallId] of SHELL_CALLS.entries())
      peer.update(sessionId, {
        sessionUpdate: "tool_call_update",
        toolCallId,
        status: "in_progress",
        rawInput: { command: `sleep 2; echo ${index}`, repeat },
      });
  peer.update(sessionId, {
    sessionUpdate: "tool_call",
    toolCallId: "call-4",
    title: "search_memories",
    kind: "other",
    status: "in_progress",
    rawInput: { ServerName: "openbot", ToolName: "search_memories", Arguments: { query: "sleep" } },
  });
  for (const toolCallId of ["call-4", "call-1", "call-2", "call-3"]) {
    await pause();
    peer.update(sessionId, { sessionUpdate: "tool_call_update", toolCallId, status: "completed" });
  }
  await pause();
}

serveFakeAcpAgent({
  initialize: (request, peer) =>
    peer.reply(request, {
      protocolVersion: 1,
      agentInfo: { name: "OpenCode", version: "2.6.6" },
      agentCapabilities: { loadSession: true, promptCapabilities: { image: true } },
      authMethods: [],
    }),
  "session/new": (request, peer) => {
    count += 1;
    peer.reply(request, { sessionId: `ses-${process.pid}-${count}`, models: MODELS });
  },
  "session/prompt": (request, peer) => {
    const sessionId = request.params.sessionId ?? "";
    const prompt = (request.params.prompt ?? []).map((block) => block.text ?? "").join("");
    const parallel = /(^|>|\n)run in parallel$/u.test(prompt.trim());
    void (parallel ? work(peer, sessionId) : Promise.resolve()).then(() => {
      peer.say(sessionId, prompt.includes('"verdict"') ? '{"verdict":"done"}' : "Done.");
      peer.reply(request, { stopReason: "end_turn" });
    });
  },
});

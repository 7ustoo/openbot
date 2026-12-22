import { type AcpPeer, serveFakeAcpAgent } from "../acp-agent";

const antigravity = process.env.FAKE_AGENT === "antigravity";
const MODEL = antigravity ? "gemini-fake" : "opencode/fake-free";
const MODELS = { availableModels: [{ modelId: MODEL, name: "Fake Free" }], currentModelId: MODEL };
const MODEL_REPLY_MS = 1_200;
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

async function workBesideBackgroundCommand(peer: AcpPeer, sessionId: string): Promise<void> {
  const start = (toolCallId: string, command: string) =>
    peer.update(sessionId, {
      sessionUpdate: "tool_call",
      toolCallId,
      title: "run_command",
      kind: "execute",
      status: "in_progress",
      rawInput: { command },
    });
  const end = (toolCallId: string) =>
    peer.update(sessionId, { sessionUpdate: "tool_call_update", toolCallId, status: "completed" });
  start("background", "npm run dev");
  for (const program of ["git", "python3"]) {
    await new Promise((done) => setTimeout(done, MODEL_REPLY_MS));
    start(program, `${program} --version`);
    await pause();
    end(program);
  }
  await pause();
  end("background");
}

serveFakeAcpAgent({
  initialize: (request, peer) =>
    peer.reply(request, {
      protocolVersion: 1,
      agentInfo: antigravity
        ? { name: "Antigravity ACP Server", version: "1.6.0" }
        : { name: "OpenCode", version: "2.6.6" },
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
    const task = /(?:^|>|\n)(run in parallel|run beside a server)$/u.exec(prompt.trim())?.[1];
    const steps =
      task === "run in parallel"
        ? work(peer, sessionId)
        : task
          ? workBesideBackgroundCommand(peer, sessionId)
          : Promise.resolve();
    void steps.then(() => {
      peer.say(sessionId, prompt.includes('"verdict"') ? '{"verdict":"done"}' : "Done.");
      peer.reply(request, { stopReason: "end_turn" });
    });
  },
});

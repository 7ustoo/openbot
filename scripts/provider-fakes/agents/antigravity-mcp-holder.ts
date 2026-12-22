import { existsSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { type AcpParams, logEntry, serveFakeAcpAgent } from "../acp-agent";
import { asTransport } from "../mcp-transport";

const MODELS = { availableModels: [{ modelId: "gemini-fake", name: "Gemini Fake" }], currentModelId: "gemini-fake" };
const connected: Client[] = [];

async function connectServers(params: AcpParams): Promise<void> {
  for (const server of params.mcpServers ?? []) {
    if (server.name === "openbot" || !server.url) continue;
    const client = new Client({ name: "fake-gemini", version: "1" });
    const headers = Object.fromEntries((server.headers ?? []).map(({ name, value }) => [name, value]));
    await client.connect(
      asTransport(new StreamableHTTPClientTransport(new URL(server.url), { requestInit: { headers } })),
    );
    connected.push(client);
  }
}

serveFakeAcpAgent({
  initialize: (request, peer) =>
    peer.reply(request, {
      protocolVersion: 1,
      agentInfo: { name: "Antigravity ACP Server", version: "1.5.10" },
      agentCapabilities: { loadSession: true, sessionCapabilities: { resume: {}, close: {} } },
      authMethods: [],
    }),
  "session/new": async (request, peer) => {
    await connectServers(request.params);
    logEntry({ event: "new", pid: process.pid });
    peer.reply(request, { sessionId: `agy-${process.pid}`, models: MODELS });
  },
  "session/resume": async (request, peer) => {
    await connectServers(request.params);
    logEntry({ event: "reopened", pid: process.pid });
    peer.reply(request, { models: MODELS });
  },
  "session/load": async (request, peer) => {
    await connectServers(request.params);
    logEntry({ event: "reopened", pid: process.pid });
    peer.reply(request, { models: MODELS });
  },
  "session/close": (request) => logEntry({ event: "close asked", pid: process.pid, session: request.params.sessionId }),
  "session/prompt": async (request, peer) => {
    const text = request.params.prompt?.map((part) => part.text ?? "").join("") ?? "";
    const release = process.env.FAKE_RELEASE;
    if (text.includes("HOLD") && release)
      while (!existsSync(release)) await new Promise((wait) => setTimeout(wait, 25));
    const result = await connected[0]?.callTool({ name: "status", arguments: {} });
    peer.say(request.params.sessionId, JSON.stringify(result?.content ?? "no server"));
    peer.reply(request, { stopReason: "end_turn" });
  },
});

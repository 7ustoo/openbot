import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createServer as createTcpServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type { McpServerConfig } from "@openbot/contracts/ipc";
import type { AgentClient } from "../../src/backend/agent-client";
import { resolveOpencodeCli } from "../../src/backend/cli";
import { runCauseEffect } from "../../src/backend/effect-boundary";
import type { OpenCodeHost } from "../../src/backend/opencode-host";
import { getArray, getRecord, getString, isRecord } from "../../src/backend/protocol";
import { requireProviderDriver } from "../../src/backend/provider-drivers";
import { stopClients } from "./host";

const run = promisify(execFile);
const ENDPOINT = "spark";
const MODEL = "agent-model";

export interface ModelStep {
  toolAnswers: string[];
  prompt: string;
}

export type ModelAnswer = { code: string } | { text: string };

async function readStep(request: IncomingMessage): Promise<{ step: ModelStep; offersCode: boolean }> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const text = Buffer.concat(chunks).toString("utf8");
  const body = text ? JSON.parse(text) : null;
  const messages = getArray(body, "messages");
  const contentOf = (message: unknown) => {
    const content = isRecord(message) ? message.content : undefined;
    return typeof content === "string" ? content : JSON.stringify(content ?? "");
  };
  const lastPrompt = messages.findLastIndex((message) => getString(message, "role") === "user");
  return {
    step: {
      prompt: contentOf(messages[lastPrompt]),
      toolAnswers: messages
        .slice(lastPrompt + 1)
        .filter((message) => getString(message, "role") === "tool")
        .map(contentOf),
    },
    offersCode: getArray(body, "tools").some((tool) => getString(getRecord(tool, "function"), "name") === "execute"),
  };
}

let calls = 0;
function sendAnswer(response: ServerResponse, answer: ModelAnswer): void {
  const chunk = (delta: unknown, reason: string | null) =>
    `data: ${JSON.stringify({ id: "e2e", object: "chat.completion.chunk", created: 0, model: MODEL, choices: [{ index: 0, delta, finish_reason: reason }] })}\n\n`;
  const call = "code" in answer;
  if (call) calls += 1;
  const delta = call
    ? {
        role: "assistant",
        tool_calls: [
          {
            index: 0,
            id: `call_${calls}`,
            type: "function",
            function: { name: "execute", arguments: JSON.stringify({ code: answer.code }) },
          },
        ],
      }
    : { role: "assistant", content: answer.text };
  response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
  response.write(chunk(delta, null));
  response.write(chunk({}, call ? "tool_calls" : "stop"));
  response.end("data: [DONE]\n\n");
}

async function freePort(): Promise<number> {
  const probe = createTcpServer();
  await new Promise<void>((listening) => probe.listen(0, "127.0.0.1", listening));
  const address = probe.address();
  await new Promise<void>((closed) => probe.close(() => closed()));
  if (!address || typeof address === "string") throw new Error("The port probe has no port.");
  return address.port;
}

export async function openCodeLab(name: string, answer: (step: ModelStep) => ModelAnswer | Promise<ModelAnswer>) {
  const root = await mkdtemp(join(tmpdir(), `openbot-${name}-`));
  const clients: AgentClient[] = [];
  const model = createServer((request, response) => {
    void readStep(request)
      .then(async ({ step, offersCode }) => sendAnswer(response, offersCode ? await answer(step) : { text: "Title" }))
      .catch((error: unknown) => response.writeHead(500).end(String(error)));
  });
  await new Promise<void>((listening) => model.listen(0, "127.0.0.1", listening));
  const address = model.address();
  if (!address || typeof address === "string") throw new Error("The fake endpoint has no port.");
  for (const [variable, folder] of [
    ["HOME", "home"],
    ["XDG_CONFIG_HOME", "config"],
    ["XDG_DATA_HOME", "data"],
    ["XDG_STATE_HOME", "state"],
    ["XDG_CACHE_HOME", "cache"],
  ] as const) {
    process.env[variable] = join(root, folder);
    await mkdir(join(root, folder), { recursive: true });
  }
  const cli = await runCauseEffect(resolveOpencodeCli({ bundledExecutable: process.env.OPENCODE_CLI }));
  await run(cli.executable, ["service", "set", "port", String(await freePort())], { env: process.env });

  const open = (host: OpenCodeHost, servers: readonly McpServerConfig[] = []): AgentClient => {
    const client = requireProviderDriver("opencode").createClient(cli, 120_000, {
      apiKey: () => null,
      customProviders: () => [
        {
          id: ENDPOINT,
          name: "Spark",
          baseUrl: `http://127.0.0.1:${address.port}/v1`,
          apiKey: null,
          headers: [],
          models: [{ id: MODEL, name: "Agent model" }],
        },
      ],
      mcpServers: () => [...servers],
      openCodeHost: host,
      providerStateDirectory: join(root, "provider-state"),
    });
    clients.push(client);
    client.on("request", (request) => {
      if (request.method !== "item/tool/call") return;
      const threadId = getString(request.params, "threadId") ?? "";
      client.respond(request.id, { success: true, contentItems: [{ type: "inputText", text: `thread=${threadId}` }] });
    });
    client.start();
    return client;
  };

  const chat = async (client: AgentClient, folder: string, resumedThread?: string): Promise<string> => {
    const cwd = join(root, "workspace", folder);
    await mkdir(cwd, { recursive: true });
    const response = await runCauseEffect(
      client.request(
        resumedThread ? "thread/resume" : "thread/start",
        {
          cwd,
          ...(resumedThread ? { threadId: resumedThread } : {}),
          model: `${ENDPOINT}/${MODEL}`,
          dynamicTools: [
            {
              type: "namespace",
              name: "openbot",
              tools: [
                {
                  type: "function",
                  name: "whoami",
                  description: "Return the thread id.",
                  inputSchema: { type: "object", properties: {} },
                },
              ],
            },
          ],
        },
        (value) => value,
      ),
    );
    const id = getString(getRecord(response, "thread"), "id");
    if (!id) throw new Error("The thread request answers no thread id.");
    return id;
  };

  return {
    root,
    version: cli.version,
    open,
    chat,
    stop: (client: AgentClient) => stopClients(clients.splice(clients.indexOf(client), 1)),
    database: async (): Promise<string> => {
      const found = (await readdir(join(root, "data"), { recursive: true })).find((entry) =>
        entry.endsWith("opencode.db"),
      );
      if (!found) throw new Error("OpenCode made no opencode.db.");
      return join(root, "data", found);
    },
    close: async () => {
      await stopClients(clients);
      await run(cli.executable, ["service", "stop"], { env: process.env }).catch(() => undefined);
      model.close();
      await rm(root, { recursive: true, force: true });
    },
  };
}

import {
  type AgentModelOption,
  DEFAULT_AGENT_DEFAULTS,
  type QueueDelivery,
  type QueuedMessageReceipt,
  type UpdateAgentInput,
} from "@openbot/contracts/ipc";
import { registerSecretValue } from "@openbot/logging";
import { AgentSettingsRefused } from "../src/backend/agent/agent-settings-refused";
type Outcome = "completed" | "failed" | "person" | "forever" | "behind" | "restart";
  {
    id: "agent-ada",
    name: "Ada",
    allowAutomation: true,
    provider: "claude",
    model: "claude-sonnet-5-5",
    reasoningEffort: "high",
  },
  {
    id: "agent-bo",
    name: "Bo",
    allowAutomation: false,
    provider: "claude",
    model: "claude-sonnet-5-5",
    reasoningEffort: "high",
  },
  {
    id: "agent-cy",
    name: "Cy",
    allowAutomation: true,
    provider: "codex",
    model: "gpt-6.2-astra",
    reasoningEffort: "high",
    providerAccountId: "a1111111111111111",
  },
] as const;
function model(
  provider: AgentModelOption["provider"],
  id: string,
  defaultReasoningEffort: AgentModelOption["defaultReasoningEffort"],
  supportedReasoningEfforts: AgentModelOption["supportedReasoningEfforts"],
): AgentModelOption {
  return { provider, id, name: id, description: "", defaultReasoningEffort, supportedReasoningEfforts };
}
const models = [
  model("claude", "claude-sonnet-5-5", "high", ["low", "medium", "high"]),
  model("claude", "claude-opus-5-5", "high", ["low", "medium", "high", "max"]),
  model("codex", "gpt-5.5", "medium", ["low", "medium"]),
  model("opencode", "opencode/big-pickle", "medium", ["low", "medium"]),
const secondAccountModels = [model("codex", "gpt-6.2-astra", "medium", ["low", "medium", "high", "max"])];
let approvalCommand: string | null = null;
let automationRunsPerHour = DEFAULT_AGENT_DEFAULTS.automationRunsPerHour;
  if (delivery.reads === 1 || delivery.outcome === "behind") return { ...base, status: "queued", error: null };
  if (delivery.reads === 2 && delivery.outcome === "restart") restarted = restart();
const options: ConstructorParameters<typeof AutomationServer>[0] = {
  agentDefaults: () => ({ ...DEFAULT_AGENT_DEFAULTS, automationRunsPerHour }),
  agentModels: (choice) =>
    choice.provider === "codex" && choice.providerAccountId === "a1111111111111111"
      ? [...models, ...secondAccountModels]
      : models,
  poolModel: (provider, id) =>
    provider === "codex" && id === "gpt-pool-1" ? model("codex", "gpt-pool-1", "medium", ["low", "medium"]) : undefined,
  providerStatuses: () => [{ id: "opencode", state: "not-installed", message: null }],
            : input.text === "behind a question"
              ? "behind"
              : input.text === "restart"
                ? "restart"
                : "completed";
    const waiting = newest?.agentId === agentId && (newest.outcome === "person" || newest.outcome === "behind");
      approvals:
        waiting && approvalCommand
          ? [
              {
                requestId: "approval-1",
                agentId,
                threadId: "thread-ada",
                turnId: "turn-ada",
                kind: "command" as const,
                command: approvalCommand,
                cwd: null,
                reason: null,
                grantRoot: null,
                permissions: null,
              },
            ]
          : [],
    if (busy) return Effect.fail({ cause: new AgentSettingsRefused("Wait until the agent is idle.") });
    if (input.providerAccountId === "a0000000000000000") return Effect.fail({ cause: new Error("disk full") });
};
let server = new AutomationServer(options);
let restarted: Promise<void> | null = null;
function restart(): Promise<void> {
  const old = server;
  server = new AutomationServer(options);
  return Effect.runPromise(Effect.andThen(old.stop(), server.sync()));
}
async function postSettings(agentId: string, body: Pick<UpdateAgentInput, "reasoningEffort">): Promise<number> {
  const url = readFileSync(join(root, "url"), "utf8").trim();
  const bearer = readFileSync(join(root, "token"), "utf8").trim();
  const response = await fetch(`${url}/v1/agents/${agentId}/settings`, {
    method: "POST",
    headers: { authorization: `Bearer ${bearer}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  outputs.push(await response.text());
  return response.status;
}
    return value.ok === true && value.agents.map((agent: { name: string }) => agent.name).join(",") === "Ada,Cy";
  await check(
    "a task queued behind a question exits 3",
    ["run", "Ada", "behind a question", "--wait", "--json"],
    3,
    (run) => parsed(run).state === "needs-person",
  );
  await check("status of an unknown delivery exits 1", ["status", "Ada", "delivery-404"], 1, (run) => {
    return run.stderr.length > 0;
  });
  const sent = deliveries.size;
  await check(
    "a wrong --timeout exits 2 and sends nothing",
    ["run", "Ada", "hello", "--wait", "--timeout", "soon"],
    2,
    (run) => {
      return run.stderr.length > 0 && deliveries.size === sent;
    },
  );
  const oldUrl = readFileSync(join(root, "url"), "utf8");
  await check(
    "run --wait continues after OpenBot restarts",
    ["run", "Ada", "restart", "--wait", "--json"],
    0,
    (run) => {
      return parsed(run).status === "completed" && readFileSync(join(root, "url"), "utf8") !== oldUrl;
    },
  );
  await restarted;
  const newToken = readFileSync(join(root, "token"), "utf8").trim();
  await check("set-model takes the provider from the model", ["agent", "set-model", "Ada", "gpt-5.5"], 0, () => {
    const update = updates.at(-1);
    return update?.provider === "codex" && update.model === "gpt-5.5" && update.reasoningEffort === "medium";
  });
  await check(
    "set-model accepts a model of a pooled account",
    ["agent", "set-model", "Ada", "gpt-pool-1", "--provider", "codex"],
    0,
    () => updates.at(-1)?.provider === "codex" && updates.at(-1)?.model === "gpt-pool-1",
  );
  const effortStatus = await postSettings("agent-cy", { reasoningEffort: "max" });
  checks.push({
    name: "an effort change checks the models of the agent's own account",
    passed: effortStatus === 200 && updates.at(-1)?.agentId === "agent-cy" && updates.at(-1)?.reasoningEffort === "max",
    detail: { effortStatus, update: updates.at(-1) },
  });
  const updateCount = updates.length;
  await check(
    "a model of another account is not available to an agent on the default account",
    ["agent", "set-model", "Ada", "gpt-6.2-astra"],
    1,
    (run) => run.stderr.includes("gpt-6.2-astra") && updates.length === updateCount,
  );
  await check(
    "an effort that the model does not support exits 1",
    ["agent", "set-model", "Ada", "claude-sonnet-5-5", "--effort", "max"],
    1,
    (run) => run.stderr.includes("max") && updates.length === updateCount,
  );
  await check(
    "a model of a provider that is not installed exits 1 with the reason",
    ["agent", "set-model", "Ada", "opencode/big-pickle"],
    1,
    (run) => run.stderr.includes("OpenCode is not installed.") && updates.length === updateCount,
  );
  await check(
    "an unexpected update failure exits 1 without its detail",
    ["agent", "set-account", "Ada", "a0000000000000000"],
    1,
    (run) => run.stderr.includes("internal error") && !run.stderr.includes("disk full"),
  );
  automationRunsPerHour = 2;
  await check("a message under the limit is accepted", ["run", "Ada", "hello"], 0, () => true);
  await check("a message at the limit is accepted", ["run", "Ada", "hello"], 0, () => true);
  const beforeLimit = deliveries.size;
  await check("a message over the account limit exits 1 with the limit", ["run", "Ada", "hello"], 1, (run) => {
    return run.stderr.includes("2 message or routine requests") && deliveries.size === beforeLimit;
  });
  automationRunsPerHour = 3;
  await check("a raised limit accepts the next message at once", ["run", "Ada", "hello"], 0, () => {
    return deliveries.size === beforeLimit + 1;
  });
  automationRunsPerHour = 10;
  const shortVaultPassword = "nt-ad";
  registerSecretValue(shortVaultPassword, { allowShort: true });
  registerSecretValue("gentI", { allowShort: true });
  approvalCommand = `echo ${shortVaultPassword}`;
  await check("a short saved secret inside an agent ID keeps the ID in the list", ["list", "--json"], 0, (run) => {
    return parsed(run).agents[0]?.id === "agent-ada";
  });
  await check(
    "a short saved secret inside an agent ID still finds the agent by ID and redacts the approval",
    ["run", "agent-ada", "ask me", "--wait", "--json"],
    3,
    (run) => {
      const approval = parsed(run).pending.approvals[0];
      return approval?.agentId === "agent-ada" && approval.command === "echo [redacted]";
    },
  );
  approvalCommand = null;
  await check("a wrong command line exits 2 also when the app is stopped", ["agent", "foo", "Ada"], 2, (run) =>
    run.stderr.includes("Usage:"),
  );
    passed: outputs.every((text) => !text.includes(token) && !text.includes(newToken)),

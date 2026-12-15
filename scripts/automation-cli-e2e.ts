import {
  type AgentModelOption,
  DEFAULT_AGENT_DEFAULTS,
  type QueueDelivery,
  type QueuedMessageReceipt,
  type Routine,
  type UpdateAgentInput,
} from "@openbot/contracts/ipc";
import { registerSecretValue } from "@openbot/logging";
import { RoutineInputError } from "@openbot/team-client/routine-schedule";
import { AgentSettingsRefused } from "../src/backend/agent/agent-settings-refused";
import { AgentInstructionsRefusedError } from "../src/main/agent-instructions-files";
import { AutomationServer, type AutomationTeammateInput, type UpdatedAgent } from "../src/main/automation-server";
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
const teammates: AutomationTeammateInput[] = [];
const routines = new Map<string, Routine>();
const instructions = new Map<string, string>([["agent-ada", "# Ada\nBe brief."]]);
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
  listRoutines: (agentId) => [...routines.values()].filter((routine) => routine.agentId === agentId),
  createRoutine: (input) => {
    const id = `routine-${routines.size + 1}`;
    const routine: Routine = {
      id,
      agentId: input.agentId,
      name: input.name,
      instruction: input.instruction,
      active: input.active,
      timezone: input.timezone,
      trigger: {
        id: `trigger-${id}`,
        routineId: id,
        schedule: input.schedule,
        nextRunAt: "2026-12-16T09:00:00.000Z",
        createdAt: "2026-12-15T09:00:00.000Z",
        updatedAt: "2026-12-15T09:00:00.000Z",
      },
      createdAt: "2026-12-15T09:00:00.000Z",
      updatedAt: "2026-12-15T09:00:00.000Z",
    };
    routines.set(id, routine);
    return routine;
  },
  updateRoutine: (input) => {
    const current = routines.get(input.routineId);
    if (!current || current.agentId !== input.agentId) throw new RoutineInputError("This routine no longer exists.");
    const routine: Routine = {
      ...current,
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.instruction === undefined ? {} : { instruction: input.instruction }),
      ...(input.active === undefined ? {} : { active: input.active }),
      ...(input.schedule === undefined ? {} : { trigger: { ...current.trigger, schedule: input.schedule } }),
    };
    routines.set(routine.id, routine);
    return routine;
  },
  deleteRoutine: (input) => {
    const current = routines.get(input.routineId);
    if (!current || current.agentId !== input.agentId)
      return Effect.fail({ cause: new RoutineInputError("This routine no longer exists.") });
    routines.delete(input.routineId);
    return Effect.void;
  },
  readInstructions: async (agentId) => {
    const text = instructions.get(agentId);
    return { fileName: "AGENTS.md", exists: text !== undefined, text: text ?? "" };
  },
  saveInstructions: async (input) => {
    if ((instructions.get(input.agentId) ?? "") !== input.expected)
      throw new AgentInstructionsRefusedError("The instructions changed. Read them again.");
    instructions.set(input.agentId, input.text);
    return { fileName: "AGENTS.md", exists: true, text: input.text };
  },
  createTeammate: (input) => {
    teammates.push(input);
    const agent: UpdatedAgent = {
      id: `agent-new-${teammates.length}`,
      name: input.name,
      title: input.title ?? "",
      description: input.description,
      provider: input.runtime.provider ?? "claude",
      model: input.runtime.model ?? "claude-sonnet-5-5",
      reasoningEffort: input.runtime.reasoningEffort ?? "high",
    };
    return Effect.succeed(agent);
  },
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
      name: input.name ?? "Ada",
      title: input.title ?? "",
      description: input.description ?? "",
};
let server = new AutomationServer(options);
let restarted: Promise<void> | null = null;
function restart(): Promise<void> {
  const old = server;
  server = new AutomationServer(options);
  return Effect.runPromise(Effect.andThen(old.stop(), server.sync()));
}
async function postSettings(agentId: string, body: Pick<UpdateAgentInput, "reasoningEffort">): Promise<number> {
  return post(`/v1/agents/${agentId}/settings`, body);
}
interface RawRequest {
  name?: string;
  description?: string;
  initialMessage?: string;
  access?: string;
  text?: string;
  expected?: string;
  reasoningEffort?: UpdateAgentInput["reasoningEffort"];
}
async function post(path: string, body: RawRequest): Promise<number> {
  const url = readFileSync(join(root, "url"), "utf8").trim();
  const bearer = readFileSync(join(root, "token"), "utf8").trim();
  const response = await fetch(`${url}${path}`, {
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
  await check(
    "agent create makes a teammate with the parent's setup and a retry key",
    ["agent", "create", "Ada", "Helper", "--description", "Reviews PRs", "--task", "Say hi", "--title", "QA", "--json"],
    0,
    (run) => {
      const value = parsed(run);
      const input = teammates.at(-1);
      return (
        value.agent.id === "agent-new-1" &&
        value.agent.localScripts === false &&
        input?.parentId === "agent-ada" &&
        input.title === "QA" &&
        input.initialMessage === "Say hi" &&
        Object.keys(input.runtime).length === 0 &&
        input.operationId?.startsWith("automation:cli-") === true
      );
    },
  );
  await check(
    "agent create with a model sends the checked model",
    ["agent", "create", "Ada", "Opus", "--description", "Plans", "--task", "-", "--model", "claude-opus-5-5"],
    0,
    (run) => {
      const runtime = teammates.at(-1)?.runtime;
      return (
        run.stdout.includes("claude-opus-5-5") &&
        teammates.at(-1)?.initialMessage === "Plan the release" &&
        runtime?.provider === "claude" &&
        runtime.model === "claude-opus-5-5" &&
        runtime.reasoningEffort === "high"
      );
    },
    "Plan the release",
  );
  await check(
    "agent create with only an effort checks it on the parent's own account",
    ["agent", "create", "Cy", "Fast", "--description", "Runs", "--task", "go", "--effort", "max"],
    0,
    () => {
      const input = teammates.at(-1);
      return input?.parentId === "agent-cy" && input.runtime.reasoningEffort === "max" && !input.runtime.provider;
    },
  );
  const teammateCount = teammates.length;
  await check(
    "agent create refuses a model that the providers do not list",
    ["agent", "create", "Ada", "X", "--description", "d", "--task", "go", "--model", "gpt-6.2-astra"],
    1,
    (run) => run.stderr.includes("gpt-6.2-astra") && teammates.length === teammateCount,
  );
  const widened = await post("/v1/agents/agent-ada/agents", {
    name: "Root",
    description: "d",
    initialMessage: "go",
    access: "full",
  });
  checks.push({
    name: "agent create refuses fields such as access",
    passed: widened === 400 && teammates.length === teammateCount,
    detail: { widened },
  });
  await check("agent create needs a task", ["agent", "create", "Ada", "X", "--description", "d"], 2, (run) => {
    return run.stderr.includes("Usage:") && teammates.length === teammateCount;
  });
  await check(
    "agent create from an agent without Local scripts is refused",
    ["agent", "create", "Bo", "X", "--description", "d", "--task", "go"],
    5,
    () => teammates.length === teammateCount,
  );
  await check(
    "agent profile changes only the given fields",
    ["agent", "profile", "Ada", "--title", "Lead", "--description", "Leads the team", "--json"],
    0,
    (run) => {
      const update = updates.at(-1);
      return (
        parsed(run).agent.title === "Lead" &&
        update?.title === "Lead" &&
        update.description === "Leads the team" &&
        update.name === undefined &&
        update.provider === undefined
      );
    },
  );
  await check("agent profile needs a field", ["agent", "profile", "Ada"], 2, (run) => run.stderr.includes("Usage:"));
  await check("agent instructions prints the file", ["agent", "instructions", "Ada"], 0, (run) => {
    return run.stdout === "# Ada\nBe brief.\n";
  });
  const instructionsFile = join(OUT, "instructions.md");
  writeFileSync(instructionsFile, "# Ada\nBe thorough.\n");
  await check(
    "agent instructions --set replaces the file",
    ["agent", "instructions", "Ada", "--set", instructionsFile],
    0,
    () => {
      return instructions.get("agent-ada") === "# Ada\nBe thorough.\n";
    },
  );
  await check(
    "agent instructions --set - reads standard input",
    ["agent", "instructions", "Ada", "--set", "-", "--json"],
    0,
    (run) => parsed(run).instructions.text === "From stdin" && instructions.get("agent-ada") === "From stdin",
    "From stdin",
  );
  const stale = await post("/v1/agents/agent-ada/instructions", { text: "late", expected: "old text" });
  checks.push({
    name: "an instructions save with an old expected text is refused",
    passed: stale === 409 && instructions.get("agent-ada") === "From stdin",
    detail: { stale },
  });
  const instructionsSecret = "obk-e2e-7f3a9c2d4b6e8f1a";
  registerSecretValue(instructionsSecret);
  instructions.set("agent-ada", `# Ada\nKey: ${instructionsSecret}\n`);
  const shown = await cli(["agent", "instructions", "Ada", "--json"]);
  outputs.push(shown.stdout, shown.stderr);
  const shownText: string = JSON.parse(shown.stdout).instructions.text;
  const overwrite = await post("/v1/agents/agent-ada/instructions", { text: shownText.replace("Key", "Token") });
  checks.push({
    name: "a save that writes a mask over a hidden secret is refused",
    passed:
      !shownText.includes(instructionsSecret) &&
      shownText.includes("[redacted]") &&
      overwrite === 409 &&
      instructions.get("agent-ada")?.includes(instructionsSecret) === true,
    detail: { overwrite },
  });
  const replaced = await post("/v1/agents/agent-ada/instructions", { text: "# Ada\nNo key.\n", expected: shownText });
  checks.push({
    name: "a save with the masked text as expected replaces the file",
    passed: replaced === 200 && instructions.get("agent-ada") === "# Ada\nNo key.\n",
    detail: { replaced },
  });
  await check(
    "routine create saves an active routine in the server timezone",
    [
      "routine",
      "create",
      "Ada",
      "Standup",
      "--instruction",
      "Post the plan",
      "--schedule",
      '{"kind":"daily","time":"09:00"}',
      "--json",
    ],
    0,
    (run) => {
      const routine = parsed(run).routine;
      return (
        routine.id === "routine-1" &&
        routine.active === true &&
        routine.timezone === Intl.DateTimeFormat().resolvedOptions().timeZone &&
        routine.trigger.schedule.time === "09:00"
      );
    },
  );
  await check(
    "routine create with a schedule that is not JSON exits 2",
    ["routine", "create", "Ada", "Bad", "--instruction", "x", "--schedule", "daily"],
    2,
    () => routines.size === 1,
  );
  await check(
    "routine create with an invalid schedule exits 1",
    ["routine", "create", "Ada", "Bad", "--instruction", "x", "--schedule", '{"kind":"daily","time":"25:99"}'],
    1,
    (run) => run.stderr.length > 0 && routines.size === 1,
  );
  await check(
    "routine update pauses a routine",
    ["routine", "update", "Ada", "routine-1", "--pause", "--name", "Plan"],
    0,
    () => {
      const routine = routines.get("routine-1");
      return routine?.active === false && routine.name === "Plan";
    },
  );
  await check("routine list shows the routine", ["routine", "list", "Ada"], 0, (run) => {
    return run.stdout.trim() === "routine-1\tpaused\tPlan";
  });
  await check(
    "routine update of another agent's routine exits 1",
    ["routine", "update", "Cy", "routine-1", "--resume"],
    1,
    () => {
      return routines.get("routine-1")?.active === false;
    },
  );
  await check(
    "routine delete removes the routine",
    ["routine", "delete", "Ada", "routine-1"],
    0,
    () => routines.size === 0,
  );
  await check("routine delete of an unknown routine exits 1", ["routine", "delete", "Ada", "routine-1"], 1, (run) => {
    return run.stderr.includes("no longer exists");
  });
  await check("a wrong command line exits 2 also when the app is stopped", ["agent", "foo", "Ada"], 2, (run) =>
    run.stderr.includes("Usage:"),
  );
    passed: outputs.every((text) => !text.includes(token) && !text.includes(newToken)),

  openbot-cli agent create <agent> <name> --description <text> --task <text|-> [--title <text>]
                           [--model <model>] [--provider <provider>] [--effort <effort>] [--id <key>] [--json]
  openbot-cli agent profile <agent> [--name <name>] [--title <text>] [--description <text>] [--json]
  openbot-cli agent instructions <agent> [--set <file|->] [--json]
  openbot-cli routine list <agent> [--json]
  openbot-cli routine create <agent> <name> --instruction <text|-> --schedule <json> [--timezone <zone>] [--paused] [--json]
  openbot-cli routine update <agent> <routineId> [--name <name>] [--instruction <text|->] [--schedule <json>]
                             [--pause | --resume] [--json]
  openbot-cli routine delete <agent> <routineId> [--json]
A task or an instruction of "-" is read from standard input.
"agent create" makes a teammate of <agent>: it gets the agent's model, account and access limits.
A schedule is JSON, for example '{"kind":"daily","time":"09:00"}' or '{"kind":"custom","expression":"0 9 * * 1-5"}'.
or the agent was not found.

When OpenBot restarts during a wait, the CLI reads the new URL and token and continues.`;
const CREATE_TIMEOUT_MS = 120_000;
  /** @param {string} message @param {number} exitCode @param {boolean} [stale] */
  constructor(message, exitCode, stale = false) {
    this.stale = stale;
 * One request. When the URL or the token is old, it reads the automation folder again and tries one
 * more time. Each POST that the CLI sends can be repeated: a message has its retry key.
 * @param {number} [timeoutMs]
async function request(target, method, path, body, timeoutMs = 30_000) {
  try {
    return await requestOnce(target, method, path, body, timeoutMs);
  } catch (error) {
    if (!(error instanceof CliError) || !error.stale) throw error;
    const fresh = await connection().catch(() => null);
    if (!fresh || (fresh.url === target.url && fresh.token === target.token)) throw error;
    Object.assign(target, fresh);
    return requestOnce(target, method, path, body, timeoutMs);
  }
}

/**
 * @param {{ url: string, token: string }} target
 * @param {"GET" | "POST"} method
 * @param {string} path
 * @param {unknown} [body]
 * @param {number} [timeoutMs]
 * @returns {Promise<any>}
 */
async function requestOnce(target, method, path, body, timeoutMs = 30_000) {
      signal: AbortSignal.timeout(timeoutMs),
    throw new CliError(`OpenBot does not answer at ${target.url}.`, EXIT.unreachable, true);
  } catch {}
  if (response.status === 401) throw new CliError(reason, EXIT.unreachable, true);
  throw new CliError(reason, response.status === 403 ? EXIT.unreachable : EXIT.failed);
  const valued = new Set([
    "--timeout",
    "--id",
    "--effort",
    "--provider",
    "--model",
    "--name",
    "--title",
    "--description",
    "--task",
    "--set",
    "--instruction",
    "--schedule",
    "--timezone",
  ]);
  const known = new Set([...valued, "--json", "--wait", "--help", "--paused", "--pause", "--resume"]);
    let delivery;
    try {
      delivery = await request(target, "GET", `${base}/deliveries/${encodeURIComponent(deliveryId)}`);
      if (delivery.status === "running" || delivery.status === "queued") {
    } catch (error) {
      if (!(error instanceof CliError) || !error.stale || Date.now() >= deadline) throw error;
  const timeout = flags.get("--timeout");
  const timeoutMs = duration(typeof timeout === "string" ? timeout : "30m");
    const target = await connection();
    const target = await connection();
    const waited = await waitForDelivery(target, agent, delivery.id, timeoutMs);
    const target = await connection();
  if (command === "routine") return routineCommand(rest, flags);
    if (action === "create" || action === "profile" || action === "instructions") return agentSetupCommand(rest, flags);
      const target = await connection();
    const target = await connection();
/**
 * @param {Map<string, string | true>} flags
 * @param {string} name
 * @returns {string | undefined}
 */
function flagText(flags, name) {
  const value = flags.get(name);
  return typeof value === "string" ? value : undefined;
}

/** @param {string} value */
async function textOrStdin(value) {
  return value === "-" ? readStdin() : value;
}

/** @param {string} value */
function schedule(value) {
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch {}
  throw new CliError(`--schedule must be a JSON object such as '{"kind":"daily","time":"09:00"}'.`, EXIT.usage);
}

/** @param {{ id: string, name: string }} agent */
const agentPath = (agent) => `/v1/agents/${encodeURIComponent(agent.id)}`;

/**
 * @param {string[]} rest
 * @param {Map<string, string | true>} flags
 * @returns {Promise<{ result: any, exitCode: number, text: string }>}
 */
async function agentSetupCommand(rest, flags) {
  const [action, reference, name] = rest;
  if (!reference) throw new CliError(USAGE, EXIT.usage);
  if (action === "create") {
    const description = flagText(flags, "--description");
    const task = flagText(flags, "--task");
    if (!name || rest.length > 3 || !description || task === undefined) throw new CliError(USAGE, EXIT.usage);
    const initialMessage = await textOrStdin(task);
    if (!initialMessage.trim()) throw new CliError("The task is empty.", EXIT.usage);
    const title = flagText(flags, "--title");
    const model = flagText(flags, "--model");
    const provider = flagText(flags, "--provider");
    const effort = flagText(flags, "--effort");
    const target = await connection();
    const parent = await findAgent(target, reference);
    const operationId = flagText(flags, "--id") ?? `cli-${randomUUID()}`;
    const body = {
      name,
      description,
      initialMessage,
      operationId,
      ...(title === undefined ? {} : { title }),
      ...(model === undefined ? {} : { model }),
      ...(provider === undefined ? {} : { provider }),
      ...(effort === undefined ? {} : { reasoningEffort: effort }),
    };
    const created = await request(target, "POST", `${agentPath(parent)}/agents`, body, CREATE_TIMEOUT_MS).catch(
      (error) => {
        if (!(error instanceof CliError) || !error.stale) throw error;
        throw new CliError(
          `${error.message} To try again without a second agent, add --id ${operationId}.`,
          error.exitCode,
        );
      },
    );
    const access = created.localScripts
      ? "Local scripts are on."
      : "Local scripts are off: turn them on in its settings to use it here.";
    return {
      result: { agent: created },
      exitCode: EXIT.done,
      text: `Created ${created.name} (${created.id}): ${created.provider} ${created.model}. ${access}`,
    };
  }
  if (rest.length > 2) throw new CliError(USAGE, EXIT.usage);
  const target = await connection();
  const agent = await findAgent(target, reference);
  if (action === "profile") {
    const body = Object.fromEntries(
      ["name", "title", "description"].flatMap((key) => {
        const value = flagText(flags, `--${key}`);
        return value === undefined ? [] : [[key, value]];
      }),
    );
    if (Object.keys(body).length === 0) throw new CliError(USAGE, EXIT.usage);
    const updated = await request(target, "POST", `${agentPath(agent)}/profile`, body);
    return {
      result: { agent: updated },
      exitCode: EXIT.done,
      text: `${updated.name}: ${updated.title || "no title"}. ${updated.description}`,
    };
  }
  const source = flagText(flags, "--set");
  if (source === undefined) {
    const file = await request(target, "GET", `${agentPath(agent)}/instructions`);
    return { result: { agent, instructions: file }, exitCode: EXIT.done, text: file.text };
  }
  const text = source === "-" ? await readStdin() : await readFile(source, "utf8").catch(() => null);
  if (text === null) throw new CliError(`Cannot read ${source}.`, EXIT.usage);
  const file = await request(target, "POST", `${agentPath(agent)}/instructions`, { text });
  return {
    result: { agent, instructions: file },
    exitCode: EXIT.done,
    text: `${agent.name}: ${file.fileName} saved (${file.text.length} characters).`,
  };
}

/**
 * @param {string[]} rest
 * @param {Map<string, string | true>} flags
 * @returns {Promise<{ result: any, exitCode: number, text: string }>}
 */
async function routineCommand(rest, flags) {
  const [action, reference, second] = rest;
  if (!reference) throw new CliError(USAGE, EXIT.usage);
  if (action === "list") {
    if (rest.length > 2) throw new CliError(USAGE, EXIT.usage);
    const target = await connection();
    const agent = await findAgent(target, reference);
    /** @type {Array<{ id: string, name: string, active: boolean }>} */
    const routines = await request(target, "GET", `${agentPath(agent)}/routines`);
    return {
      result: { agent, routines },
      exitCode: EXIT.done,
      text: routines.map((routine) => `${routine.id}\t${routine.active ? "on" : "paused"}\t${routine.name}`).join("\n"),
    };
  }
  if (!second || rest.length > 3) throw new CliError(USAGE, EXIT.usage);
  if (action === "delete") {
    const target = await connection();
    const agent = await findAgent(target, reference);
    await request(target, "POST", `${agentPath(agent)}/routines/${encodeURIComponent(second)}/delete`);
    return {
      result: { agent, deleted: second },
      exitCode: EXIT.done,
      text: `${agent.name}: routine ${second} deleted.`,
    };
  }
  const instruction = flagText(flags, "--instruction");
  const scheduleText = flagText(flags, "--schedule");
  if (action !== "create" && action !== "update") throw new CliError(USAGE, EXIT.usage);
  if (action === "create" && (instruction === undefined || scheduleText === undefined))
    throw new CliError(USAGE, EXIT.usage);
  if (flags.has("--pause") && flags.has("--resume")) throw new CliError(USAGE, EXIT.usage);
  /** @type {Record<string, unknown>} */
  const body = {
    ...(instruction === undefined ? {} : { instruction: await textOrStdin(instruction) }),
    ...(scheduleText === undefined ? {} : { schedule: schedule(scheduleText) }),
  };
  let path;
  if (action === "create") {
    const timezone = flagText(flags, "--timezone");
    Object.assign(body, {
      name: second,
      active: !flags.has("--paused"),
      ...(timezone === undefined ? {} : { timezone }),
    });
    path = "routines";
  } else {
    const name = flagText(flags, "--name");
    Object.assign(body, {
      ...(name === undefined ? {} : { name }),
      ...(flags.has("--pause") ? { active: false } : flags.has("--resume") ? { active: true } : {}),
    });
    if (Object.keys(body).length === 0) throw new CliError(USAGE, EXIT.usage);
    path = `routines/${encodeURIComponent(second)}`;
  }
  const target = await connection();
  const agent = await findAgent(target, reference);
  const routine = await request(target, "POST", `${agentPath(agent)}/${path}`, body);
  return {
    result: { agent, routine },
    exitCode: EXIT.done,
    text: `${agent.name}: routine ${routine.name} (${routine.id}) ${routine.active ? "on" : "paused"}.`,
  };
}

 * @param {{ id: string, name: string }} agent
    return `${agent.name} waits for a person: answer in OpenBot, then run "openbot-cli status ${agent.id} ${delivery.id}".`;

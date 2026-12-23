import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createOpenBotLogger } from "@openbot/logging";
import { Effect, Schema } from "effect";
import { causeHelpers } from "./effect-boundary";

export const AGENT_PROCESS_VARIABLE = "OPENBOT_AGENT_PROCESS";

const AGENT_COMMAND_ENTRY = new RegExp(`(?:^|[\\0 ])(?:${AGENT_PROCESS_VARIABLE}|CODEX_THREAD_ID)=`, "u");
const INHERITED_ENTRY = /(?:^|[\0 ])HOME=/u;
const READ_LIMIT_MS = 2_000;
const READ_MAX_BUFFER = 32 * 1024 * 1024;
const STOP_GRACE_MS = 2_000;
const STOP_CHECK_INTERVAL_MS = 50;

class ProviderHelperFailure extends Schema.TaggedError<ProviderHelperFailure>()("ProviderHelperFailure", {
  cause: Schema.Defect(),
}) {}

const { io } = causeHelpers(ProviderHelperFailure);
const logger = createOpenBotLogger("provider-helpers");

export interface ProviderHelper {
  readonly pid: number;
  readonly startedAt: string;
}

interface ProcessRow extends ProviderHelper {
  readonly ppid: number;
  readonly pgid: number;
}

type Owner = "helper" | "agent-command" | "unknown";

function ps(args: readonly string[]): Effect.Effect<string, ProviderHelperFailure> {
  return io(
    (signal) =>
      new Promise<string>((resolve, reject) => {
        execFile(
          "ps",
          args,
          {
            encoding: "utf8",
            env: { ...process.env, LC_ALL: "C" },
            maxBuffer: READ_MAX_BUFFER,
            timeout: READ_LIMIT_MS,
            signal,
          },
          (error, stdout) => (error ? reject(error) : resolve(stdout)),
        );
      }),
  );
}

const readProcessTable = ps(["-A", "-o", "pid=,ppid=,pgid=,lstart="]).pipe(
  Effect.map((text) =>
    text.split("\n").flatMap((line): ProcessRow[] => {
      const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S.*?)\s*$/u.exec(line);
      if (!match?.[4]) return [];
      return [{ pid: Number(match[1]), ppid: Number(match[2]), pgid: Number(match[3]), startedAt: match[4] }];
    }),
  ),
);

function commandLines(text: string): Map<number, string> {
  const lines = new Map<number, string>();
  for (const line of text.split("\n")) {
    const match = /^\s*(\d+)\s(.*)$/u.exec(line);
    if (match) lines.set(Number(match[1]), match[2] ?? "");
  }
  return lines;
}

const readEnvironments = Effect.fn("ProviderHelpers.environments")(function* (pids: readonly number[]) {
  const environments = new Map<number, string>();
  if (process.platform === "linux") {
    yield* Effect.forEach(
      pids,
      (pid) =>
        io(() => readFile(`/proc/${pid}/environ`, "latin1")).pipe(
          Effect.map((environment) => environments.set(pid, environment)),
          Effect.ignore,
        ),
      { concurrency: 16, discard: true },
    );
    return environments;
  }
  const selection = ["-o", "pid=,command=", "-p", pids.join(",")];
  const [plain, extended] = yield* Effect.all([ps(["-ww", ...selection]), ps(["-ww", "-E", ...selection])], {
    concurrency: 2,
  });
  const commands = commandLines(plain);
  for (const [pid, line] of commandLines(extended)) {
    const command = commands.get(pid);
    if (command !== undefined && line.startsWith(command)) environments.set(pid, line.slice(command.length));
  }
  return environments;
});

function ownerOf(environment: string | undefined, parent: Owner): Owner {
  if (parent === "agent-command") return parent;
  if (environment === undefined) return parent;
  if (AGENT_COMMAND_ENTRY.test(environment)) return "agent-command";
  return INHERITED_ENTRY.test(environment) ? "helper" : parent;
}

const findProviderHelpers = Effect.fn("ProviderHelpers.find")(function* (group: number) {
  const rows = yield* readProcessTable;
  const children = new Map<number, ProcessRow[]>();
  for (const row of rows) {
    const siblings = children.get(row.ppid);
    if (siblings) siblings.push(row);
    else children.set(row.ppid, [row]);
  }
  const seen = new Set(rows.filter((row) => row.pgid === group).map((row) => row.pid));
  const descendants: ProcessRow[] = [];
  for (const pid of seen) {
    for (const child of children.get(pid) ?? []) {
      if (seen.has(child.pid)) continue;
      seen.add(child.pid);
      descendants.push(child);
    }
  }
  if (descendants.length === 0) return [];
  const environments = yield* readEnvironments(descendants.map((row) => row.pid));
  const owners = new Map<number, Owner>();
  return descendants.filter((row) => {
    const owner = ownerOf(environments.get(row.pid), owners.get(row.ppid) ?? "unknown");
    owners.set(row.pid, owner);
    return owner === "helper";
  });
});

export const readProviderHelpers = (group: number): Effect.Effect<readonly ProviderHelper[]> =>
  findProviderHelpers(group).pipe(
    Effect.timeout(READ_LIMIT_MS),
    Effect.catch((error) =>
      Effect.sync(() => {
        logger.warn("The helpers of a provider could not be read before its forced stop.", { error });
        return [];
      }),
    ),
  );

const stillRunning = Effect.fn("ProviderHelpers.stillRunning")(function* (helpers: readonly ProviderHelper[]) {
  const current = new Map((yield* readProcessTable).map((row) => [row.pid, row.startedAt]));
  return helpers.filter((helper) => current.get(helper.pid) === helper.startedAt);
});

function signalHelper({ pid }: ProviderHelper, signal: NodeJS.Signals | 0): boolean {
  try {
    process.kill(pid, signal);
    return true;
  } catch {
    return false;
  }
}

const endHelpers = Effect.fn("ProviderHelpers.end")(function* (helpers: readonly ProviderHelper[]) {
  const running = yield* stillRunning(helpers);
  if (running.length === 0) return;
  for (const helper of running) signalHelper(helper, "SIGTERM");
  logger.info("Stopped the helpers of a provider that was ended by force.", { count: running.length });
  for (let waited = 0; waited < STOP_GRACE_MS; waited += STOP_CHECK_INTERVAL_MS) {
    if (!running.some((helper) => signalHelper(helper, 0))) return;
    yield* Effect.sleep(STOP_CHECK_INTERVAL_MS);
  }
  for (const helper of yield* stillRunning(running)) signalHelper(helper, "SIGKILL");
});

export const stopProviderHelpers = (helpers: readonly ProviderHelper[]): Effect.Effect<void> =>
  helpers.length === 0
    ? Effect.void
    : endHelpers(helpers).pipe(
        Effect.catch((error) =>
          Effect.sync(() => logger.warn("The helpers of a provider could not be stopped.", { error })),
        ),
      );

import { type ChildProcess, execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { Effect } from "effect";
import { RemoteComputerUse } from "../src/main/client-computer-use";
import { type DriverWindow, readWindows } from "../src/main/computer-use-target-window";
import { CuaDriverDaemonClient } from "../src/main/cua-driver-daemon-client";
import { CuaDriverRuntime } from "../src/main/cua-driver-runtime";
import {
  type AssistantTarget,
  inputFollowsInOrder,
  keyboardFollow,
  ScreenAssistantDesktop,
} from "../src/main/screen-assistant-desktop";
import { navigationKey } from "../src/main/screen-assistant-local";
import { type AssistantAction, plainClick } from "../src/main/screen-assistant-plan";

const OUT = resolve(import.meta.dirname, "../.openbot-build/glide-input-wait");
const DRIVER = resolve(import.meta.dirname, `../build/cua-driver/${process.platform}/${process.arch}/cua-driver`);
const ROUNDS = Number(process.argv.find((arg) => arg.startsWith("--rounds="))?.slice(9) ?? 6);
const ONLY = process.argv
  .find((arg) => arg.startsWith("--cases="))
  ?.slice(8)
  .split(",");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const DOCUMENT = "Glide input wait.txt";
const SEED = "seed";
const VARIANTS = ["previous", "glide"] as const;
const run = promisify(execFile);

type Variant = (typeof VARIANTS)[number];
type Outcome = "done" | "stopped" | "wrong" | "lost";

interface Sample {
  case: string;
  variant: Variant;
  round: number;
  ms: number;
  waits: number;
  steps: number;
  outcome: Outcome;
  detail: string;
  error?: string;
}

const PAGE_ONE = `<!doctype html><html><head><meta charset="utf-8"><title>ONE</title><style>
body{margin:0;background:#fff}
#field{position:fixed;left:10%;top:20%;width:80%;height:30%;font-size:40px;box-sizing:border-box}
</style></head><body><form id="form"><input id="field" autocomplete="off" value="seed"></form><script>
const field = document.getElementById("field");
if (location.search === "?tab") document.title = "TAB";
document.getElementById("form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.title = "SUB " + field.value;
  setTimeout(() => { field.value = "seed"; field.blur(); document.title = "ONE"; }, 700);
});
</script></body></html>`;
const PAGE_TWO = `<!doctype html><html><head><meta charset="utf-8"><title>TWO</title></head><body><script>
setTimeout(() => location.replace(location.search === "?tab" ? "/?tab" : "/"), 700);
</script></body></html>`;

type ChromePage = { id: string; type: string; url: string };

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[middle] ?? 0)
    : Math.round(((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2);
}

function message(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function consecutiveInput(action: AssistantAction): boolean {
  if (action.kind === "click") return plainClick(action);
  return action.kind === "type" || navigationKey(action);
}

function waitsAfter(variant: Variant, action: AssistantAction, next: AssistantAction | undefined): boolean {
  if (!next || next.kind === "wait") return false;
  return variant === "previous"
    ? !(consecutiveInput(action) && consecutiveInput(next))
    : !inputFollowsInOrder(action, next);
}

async function textEdit(script: string): Promise<string> {
  const { stdout } = await run("osascript", ["-e", `tell application "TextEdit" to ${script}`]);
  return stdout.replace(/\r/gu, "\n").replace(/\n$/u, "");
}

const key = (name: string, modifiers?: ("cmd" | "shift")[]): AssistantAction => ({
  kind: "key",
  name,
  ...(modifiers ? { modifiers } : {}),
});
const type = (text: string): AssistantAction => ({ kind: "type", text });

async function main(): Promise<void> {
  if (process.platform !== "darwin") throw new Error("This E2E drives TextEdit and Chrome and runs on macOS only.");
  if (!existsSync(DRIVER)) throw new Error(`The pinned driver is missing: ${DRIVER}. Run bun run prepare:cua-driver.`);
  if (!existsSync(CHROME)) throw new Error("Google Chrome is not installed.");
  mkdirSync(OUT, { recursive: true });
  const directory = await mkdtemp(join(tmpdir(), "obgiw-"));
  writeFileSync(join(directory, DOCUMENT), SEED);
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: (request) =>
      new Response(new URL(request.url).pathname === "/two" ? PAGE_TWO : PAGE_ONE, {
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
  });
  const origin = `127.0.0.1:${server.port}`;
  const runtime = new CuaDriverRuntime({
    executable: DRIVER,
    endpoint: { kind: "unix-socket", directory: join(directory, "e") },
    stateDirectory: join(directory, "home"),
    supported: true,
    hostBundleId: "run.openbot.glide-input-wait-e2e",
    platform: process.platform,
    drawsCursor: false,
  });
  const driver = new RemoteComputerUse({
    listAddress: () => runtime.tapAddress(),
    addressFor: (id) => runtime.mcpServerConfig(id)?.args.at(-1) ?? null,
    turnStarted: (id, thread) => runtime.agentTurnStarted(id, thread),
    turnEnded: (id, thread) => runtime.agentTurnEnded(id, thread),
    stopAgent: (id) => runtime.stopAgentComputerUse(id),
    releaseAgent: (id) => runtime.releaseComputerUseAgent(id),
    encodeImage: () => null,
  });
  const agent = {
    serverId: "input-wait",
    agentId: "glide-wait",
    agentName: "Test",
    serverName: "Test",
    agentColor: null,
  };
  const reads = new CuaDriverDaemonClient(() => runtime.socketPath());
  const windows = async () => readWindows(await Effect.runPromise(reads.listWindows()));
  const waitFor = async <T>(find: (rows: DriverWindow[]) => T | null | undefined, ms: number) => {
    const deadline = performance.now() + ms;
    for (;;) {
      const found = find(await windows());
      if (found || performance.now() > deadline) return found ?? null;
      await pause(30);
    }
  };
  const samples: Sample[] = [];
  let chrome: ChildProcess | null = null;
  try {
    await run("open", ["-a", "TextEdit", join(directory, DOCUMENT)]);
    await pause(1_000);
    await textEdit(`set bounds of (first window whose name starts with "Glide input wait") to {40, 80, 640, 580}`);
    chrome = spawn(
      CHROME,
      [
        `--user-data-dir=${join(directory, "chrome")}`,
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-session-crashed-bubble",
        "--remote-debugging-port=0",
        "--window-position=700,80",
        "--window-size=700,500",
        "--new-window",
        `http://${origin}/`,
      ],
      { stdio: "ignore" },
    );
    await Effect.runPromise(runtime.start());
    const note = await waitFor((rows) => rows.find((row) => row.title.startsWith(DOCUMENT)), 5_000);
    const page = await waitFor(
      (rows) => rows.find((row) => row.title === "ONE" && row.appName.includes("Chrome")),
      15_000,
    );
    if (!note || !page) throw new Error("The test windows did not open.");
    const desktopFor = (window: DriverWindow) =>
      new ScreenAssistantDesktop({
        driver,
        windows: () => reads.listWindows(),
        permitted: () => true,
        display: window.bounds,
        target: { agentId: "glide-wait", serverId: "local" },
        serverName: "Test",
        agentName: "Test",
        agentColor: null,
        coveringWindows: () => new Set(),
        toDesktop: (rect) => rect,
      });
    const noteDesktop = desktopFor(note);
    const pageDesktop = desktopFor(page);
    const pageTitle = async () => (await windows()).find((row) => row.windowId === page.windowId)?.title ?? "";
    const front = async (window: DriverWindow, desktop: ScreenAssistantDesktop) => {
      await Effect.runPromise(driver.call(agent, "bring_to_front", { pid: window.pid, window_id: window.windowId }));
      const deadline = performance.now() + 3_000;
      for (;;) {
        const current = await Effect.runPromise(desktop.front());
        if (current?.windowId === window.windowId) return current;
        if (performance.now() > deadline) throw new Error(`${window.appName} did not come to the front.`);
        await pause(50);
      }
    };
    const perform = async (
      desktop: ScreenAssistantDesktop,
      target: AssistantTarget,
      actions: AssistantAction[],
      variant: Variant,
      progress: { steps: number },
    ) => {
      let waits = 0;
      const begin = performance.now();
      let keyTarget = target;
      for (const [index, action] of actions.entries()) {
        const waitForChange = waitsAfter(variant, action, actions[index + 1]);
        if (waitForChange) waits += 1;
        const follow = variant === "glide" ? keyboardFollow(actions[index - 1], action) : null;
        const used = await Effect.runPromise(
          desktop.perform(action, follow ? keyTarget : target, { waitForChange, follow }),
        );
        keyTarget = used ?? target;
        progress.steps += 1;
      }
      return { ms: Math.round(performance.now() - begin), waits };
    };
    const documentNames = async () => (await textEdit("get name of every document")).split(", ");
    const closeNewDocuments = async (before: string[]) => {
      for (const name of await documentNames())
        if (!before.includes(name)) await textEdit(`close document "${name}" saving no`);
    };
    const waitTitle = async (test: (title: string) => boolean, ms: number) => {
      const deadline = performance.now() + ms;
      for (;;) {
        const title = await pageTitle();
        if (test(title) || performance.now() > deadline) return title;
        await pause(30);
      }
    };
    const field = { kind: "click", x: 500, y: 350 } as const;
    const cases: Record<
      string,
      () => Promise<{ actions: AssistantAction[]; target: AssistantTarget; desktop: ScreenAssistantDesktop }>
    > = {};
    const textEditCase = (actions: AssistantAction[]) => async () => {
      await textEdit(`set text of document "${DOCUMENT}" to "${SEED}"`);
      return { actions, target: await front(note, noteDesktop), desktop: noteDesktop };
    };
    const resetChrome = async () => {
      const [port] = (await readFile(join(directory, "chrome", "DevToolsActivePort"), "utf8")).split("\n");
      const devtools = `http://127.0.0.1:${port}`;
      const home = `http://${origin}/`;
      const listed: ChromePage[] = await (await fetch(`${devtools}/json/list`)).json();
      const pages = listed.filter((item) => item.type === "page");
      const kept = pages.find((item) => item.url === home);
      if (!kept) await fetch(`${devtools}/json/new?${home}`, { method: "PUT" });
      for (const item of pages) if (item !== kept) await fetch(`${devtools}/json/close/${item.id}`);
    };
    const chromeCase = (actions: AssistantAction[]) => async () => {
      if ((await waitTitle((title) => title === "ONE", 1_000)) !== "ONE") await resetChrome();
      if ((await waitTitle((title) => title === "ONE", 4_000)) !== "ONE")
        throw new Error("The test page did not reset.");
      return { actions, target: await front(page, pageDesktop), desktop: pageDesktop };
    };
    cases.textEditSelectAllType = textEditCase([key("a", ["cmd"]), type("Z")]);
    cases.textEditTypeReturnType = textEditCase([key("a", ["cmd"]), type("12"), key("return"), type("3")]);
    cases.textEditNewDocumentType = textEditCase([key("n", ["cmd"]), type("Q")]);
    cases.textEditSaveSheetType = textEditCase([key("n", ["cmd"]), key("s", ["cmd"]), type("Q")]);
    cases.chromeTypeReturn = chromeCase([field, type("abc"), key("return")]);
    cases.chromeSelectAllTypeReturn = chromeCase([field, key("a", ["cmd"]), type("Z"), key("return")]);
    cases.chromeAddressBar = chromeCase([key("l", ["cmd"]), type(`${origin}/two`), key("return")]);
    cases.chromeNewTab = chromeCase([key("t", ["cmd"]), type(`${origin}/two?tab`), key("return")]);
    const names = Object.keys(cases).filter((name) => !ONLY || ONLY.includes(name));
    for (let round = 0; round < ROUNDS; round += 1) {
      for (const name of names) {
        for (const variant of round % 2 ? [...VARIANTS].reverse() : VARIANTS) {
          const setup = cases[name];
          if (!setup) continue;
          let error: string | undefined;
          let timing = { ms: 0, waits: 0 };
          const progress = { steps: 0 };
          let outcome: Outcome = "lost";
          let detail = "";
          const before = name.startsWith("textEdit") ? await documentNames() : [];
          try {
            const { actions, target, desktop } = await setup();
            try {
              timing = await perform(desktop, target, actions, variant, progress);
            } catch (cause) {
              error = message(cause);
            }
            if (name.startsWith("textEdit")) {
              if (error || name === "textEditSaveSheetType") {
                const top = (await windows())
                  .filter((row) => row.pid === note.pid && row.onScreen)
                  .sort((a, b) => b.zIndex - a.zIndex)[0];
                await Effect.runPromise(
                  driver.call(agent, "press_key", {
                    pid: note.pid,
                    window_id: top?.windowId ?? note.windowId,
                    key: "escape",
                  }),
                );
              }
              await pause(400);
              const text = await textEdit(`get text of document "${DOCUMENT}"`);
              const added = (await documentNames()).filter((item) => !before.includes(item));
              const addedText = added[0] ? await textEdit(`get text of document "${added[0]}"`) : null;
              detail = JSON.stringify({ text, addedText, added });
              if (name === "textEditSelectAllType") outcome = text === "Z" ? "done" : error ? "stopped" : "lost";
              else if (name === "textEditTypeReturnType")
                outcome = text === "12\n3" ? "done" : error && text === SEED ? "stopped" : "lost";
              else if (name === "textEditSaveSheetType")
                outcome = text !== SEED || addedText ? "wrong" : error ? "stopped" : "lost";
              else
                outcome =
                  text !== SEED ? "wrong" : addedText === "Q" ? "done" : error && !addedText ? "stopped" : "lost";
              await closeNewDocuments(before);
            } else if (name === "chromeNewTab") {
              const title = await waitTitle((value) => value === "TWO" || value === "TAB", 2_000);
              detail = JSON.stringify({ title });
              outcome = title === "TWO" || title === "TAB" ? "done" : error && title === "ONE" ? "stopped" : "lost";
              const settled = await waitTitle(
                (value) => value === "ONE" || value === "TAB" || value === "New Tab",
                3_000,
              );
              if (settled !== "ONE")
                await Effect.runPromise(
                  driver.call(agent, "press_key", {
                    pid: page.pid,
                    window_id: page.windowId,
                    key: "w",
                    modifiers: ["cmd"],
                  }),
                );
            } else {
              const expected =
                name === "chromeTypeReturn"
                  ? (title: string) => title.startsWith("SUB ") && title.includes("abc") && title.length === 11
                  : name === "chromeSelectAllTypeReturn"
                    ? (title: string) => title === "SUB Z"
                    : (title: string) => title === "TWO";
              const title = await waitTitle(expected, 2_000);
              detail = JSON.stringify({ title });
              outcome = expected(title) ? "done" : error && title === "ONE" ? "stopped" : "lost";
              if (outcome !== "done")
                await Effect.runPromise(
                  driver.call(agent, "press_key", { pid: page.pid, window_id: page.windowId, key: "escape" }),
                );
            }
          } catch (cause) {
            error = error ?? message(cause);
          }
          samples.push({
            case: name,
            variant,
            round,
            ...timing,
            ...progress,
            outcome,
            detail,
            ...(error ? { error } : {}),
          });
          process.stdout.write(
            `${name.padEnd(26)} ${variant.padEnd(8)} r${round} ${String(timing.ms).padStart(5)} ms ${progress.steps} steps ${outcome} ${error ?? ""}\n`,
          );
        }
      }
    }
    const summary = names.flatMap((name) =>
      VARIANTS.map((variant) => {
        const rows = samples.filter((row) => row.case === name && row.variant === variant);
        return {
          case: name,
          variant,
          done: rows.filter((row) => row.outcome === "done").length,
          stopped: rows.filter((row) => row.outcome === "stopped").length,
          wrong: rows.filter((row) => row.outcome === "wrong").length,
          lost: rows.filter((row) => row.outcome === "lost").length,
          total: rows.length,
          medianMs: median(rows.filter((row) => row.outcome === "done").map((row) => row.ms)),
        };
      }),
    );
    const report = { createdAt: new Date().toISOString(), driver: DRIVER, rounds: ROUNDS, summary, samples };
    const file = join(OUT, "report.json");
    writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
    process.stdout.write(`${JSON.stringify(summary, null, 1)}\nWrote ${file}\n`);
  } finally {
    await Effect.runPromise(runtime.stop()).catch(() => undefined);
    chrome?.kill();
    await server.stop(true);
    await textEdit(`close document "${DOCUMENT}" saving no`).catch(() => undefined);
  }
}

await main();

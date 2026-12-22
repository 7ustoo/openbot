import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Interface } from "node:readline";
import type { Writable } from "node:stream";
import { imageSizeFromBytes } from "@openbot/contracts/image-size";
import type { AgentModelOption, ScreenInkMark } from "@openbot/contracts/ipc";
import { isDynamicRecord, isValueArray } from "@openbot/contracts/runtime-values";
import { translateFor } from "@openbot/i18n";
import { redactSecrets } from "@openbot/logging";
import { type CauseCode, classifyFailure } from "@openbot/telemetry";
import { Effect } from "effect";
import type { Point, Rectangle } from "electron";
import { ModelCatalog } from "../src/backend/agent/model-catalog";
import { ProfileClients } from "../src/backend/agent/profile-clients";
import { startToolless, stopToolless } from "../src/backend/agent/profile-generation";
import { serviceTierFields } from "../src/backend/agent/provider-models";
import { formattedScreenAnswer } from "../src/backend/agent/screen-answer-format";
import {
  screenAssistantModel,
  screenAssistantPrompt,
  withAssistantImage,
} from "../src/backend/agent/screen-assistant-model";
import { WarmGenerations } from "../src/backend/agent/warm-generations";
import type { AgentClient, AgentProvider } from "../src/backend/agent-client";
import { CodexAppServerClient } from "../src/backend/app-server-client";
import { ClaudeAgentClient } from "../src/backend/claude-client";
import { resolveClaudeCli, resolveCodexCli } from "../src/backend/cli";
import { getString } from "../src/backend/protocol";
import { parseAnswerLine } from "../src/main/cua-driver-structured-text";
import { ScreenAssistant } from "../src/main/screen-assistant";
import { drawingOnly } from "../src/main/screen-assistant-annotation";
import type { PreparedClick, ScreenAssistantDesktop } from "../src/main/screen-assistant-desktop";
import {
  type AssistantAction,
  assistantPlan,
  assistantPrompt,
  needsAssistantConfirmation,
  plainClick,
} from "../src/main/screen-assistant-plan";
import { followTestTarget } from "./screen-assistant-tracking";

type Provider = "codex" | "claude";
type Task = "click" | "read" | "circle" | "draw" | "grid";
interface Receiver {
  output: string;
  sampleImage: string;
  input: Interface;
  commands: Writable;
  width: number;
  height: number;
  prepare: () => Effect.Effect<PreparedClick, Error>;
  click: (action: AssistantAction, prepared: PreparedClick) => Promise<void>;
}
interface TrackingRun {
  pending: Promise<void>;
  target?: { locate: ReturnType<typeof followTestTarget>; prepared: PreparedClick };
}
interface Result {
  trial: number;
  task: Task | "track";
  model: string;
  effort?: string;
  serviceTier?: string;
  cold: boolean;
  correct: boolean;
  status: string;
  failure?: CauseCode;
  captureMs: number;
  firstOutputMs?: number;
  prepareMs?: number;
  locatedMs?: number;
  modelMs?: number;
  planMs?: number;
  totalMs: number;
  actionMs?: number;
  errorPx?: number;
  chars?: number;
  mode?: string;
  atMs?: number;
  warmup?: boolean;
}
const run = Effect.runPromise;
const BENCHMARK_MODELS: Readonly<Partial<Record<string, string>>> = {
  codex: "gpt-6.1-terra",
  claude: "claude-haiku-5-5",
};
const parameter = (key: string) => process.argv.find((arg) => arg.startsWith(`--${key}=`))?.split("=")[1];
const elapsed = (start: number) => Math.round(performance.now() - start);

function requestFor(task: Task, name: string) {
  switch (task) {
    case "grid":
      return "Click the blue square in the grid once.";
    case "click":
      return `Click the ${name} button once.`;
    case "read":
      return "What is the ticket number? Reply with the number only.";
    case "circle":
      return `Draw an ellipse around the ${name} button on the overlay. Do not click.`;
    case "draw":
      return "On the right, draw a small live clock and a checklist underneath with two checked items, Draw the face and Add the hands. Keep it all on the overlay.";
  }
}

async function setup({ input, commands }: Pick<Receiver, "input" | "commands">, seed: number) {
  const events = Promise.withResolvers<string>();
  const onLine = (line: string) => {
    if (line.startsWith(`ready ${seed} `)) events.resolve(line);
    if (line === `shown ${seed}`) start = performance.now();
  };
  let start = 0;
  input.on("line", onLine);
  const timeout = setTimeout(() => events.reject(new Error("Missing test frame.")), 6000);
  try {
    commands.write(`${seed}\n`);
    const [, , name, tag, x, y, code] = (await events.promise).split(" ");
    assert.ok(start && name && code && tag && x && y);
    return { start, name, tag, x: Number(x), y: Number(y), code };
  } finally {
    clearTimeout(timeout);
    input.off("line", onLine);
  }
}

interface BenchmarkModel {
  id: string;
  effort: string;
}

export async function modelClients(selected: Provider | undefined, requested?: BenchmarkModel) {
  const codex = selected !== "claude" ? await run(resolveCodexCli()) : null;
  const claude = selected !== "codex" ? await run(resolveClaudeCli()) : null;
  process.stdout.write(`${JSON.stringify({ cli: { claude: claude?.version, codex: codex?.version } })}\n`);
  const createClient = (provider: AgentProvider): AgentClient => {
    if (provider === "codex" && codex) return new CodexAppServerClient(codex.executable, 60000);
    if (provider === "claude" && claude)
      return new ClaudeAgentClient(
        claude,
        undefined,
        undefined,
        60000,
        undefined,
        undefined,
        undefined,
        undefined,
        join(process.cwd(), ".openbot-build", "screen-assistant", "provider-state"),
      );
    throw new Error("Unsupported provider.");
  };
  const owners = new Map<AgentProvider, AgentClient>();
  const models: AgentModelOption[] = [];
  for (const provider of selected ? [selected] : (["codex", "claude"] as const)) {
    const client = createClient(provider);
    owners.set(provider, client);
    models.push(await listedAssistantModel(client, requested));
  }
  const clients = new WarmGenerations({
    profileClients: new ProfileClients(),
    createClient,
    ownerFor: (provider) => owners.get(provider) ?? null,
  });
  return { clients, models };
}

export async function listedAssistantModel(client: AgentClient, requested?: BenchmarkModel) {
  const catalog = new ModelCatalog({
    client: () => client,
    isSignedOut: () => false,
    requestTimeoutMs: 60000,
    recordProviderError: () => {},
    startSettingsChanged: () => Effect.void,
  });
  await run(startToolless(client));
  try {
    const fast = client.provider === "codex" && process.argv.includes("--fast");
    const { models } = await run(catalog.read(client, fast ? { modelFields: serviceTierFields } : {}, 60000));
    if (requested) {
      const selected = models.find((option) => option.provider === client.provider && option.id === requested.id);
      assert.ok(selected, "The provider does not list the requested model.");
      assert.ok(!fast || selected.fastServiceTier, "The model does not offer Fast.");
      const effort = selected.supportedReasoningEfforts.find((option) => option === requested.effort);
      assert.ok(effort && selected.reasoningEffortConfigurable !== false, "The model does not offer that effort.");
      return { ...selected, defaultReasoningEffort: effort };
    }
    const model = screenAssistantModel({ provider: client.provider, model: BENCHMARK_MODELS[client.provider] }, models);
    assert.ok(model, "The provider does not list a supported Glide model.");
    assert.ok(!fast || model.fastServiceTier, "The model does not offer Fast.");
    return model;
  } finally {
    await run(stopToolless(client));
  }
}

async function deliverClick(
  receiver: Receiver,
  sample: Awaited<ReturnType<typeof setup>>,
  input: Extract<AssistantAction, { kind: "click" }>,
  prepared: PreparedClick,
  result: Result,
  deadline: number,
  tracking?: TrackingRun,
) {
  const { start } = sample;
  const dx = (receiver.width * input.x) / 1000 - sample.x;
  const dy = (receiver.height * input.y) / 1000 - sample.y;
  if (tracking) await tracking.pending;
  const planMs = elapsed(start);
  result.planMs = planMs;
  result.totalMs = planMs;
  result.errorPx = Math.round(Math.hypot(dx, dy));
  if (performance.now() >= deadline) {
    result.status = "deadline";
    return result;
  }
  const grid = result.task !== "click";
  if (Math.abs(dx) > (grid ? 9.5 : 78) || Math.abs(dy) > (grid ? 9.5 : 13)) {
    result.status = "miss";
    return result;
  }
  const controller = new AbortController();
  const event = once(receiver.input, "line", { signal: controller.signal }).then(
    ([line]) => ({ line, at: elapsed(start) }),
    () => null,
  );
  const expiry = setTimeout(() => controller.abort(), 3000);
  try {
    const click = receiver.click(input, prepared);
    if (tracking) tracking.pending = click;
    const hit = tracking
      ? await Promise.race([event, click.then(() => event)])
      : (await Promise.all([event, click]))[0];
    result.totalMs = hit?.at ?? elapsed(start);
    result.actionMs = result.totalMs - planMs;
    result.correct = hit?.line === `pressed ${sample.tag}`;
    if (hit && Number.isFinite(deadline)) result.atMs = Math.round(start + hit.at - deadline + 60000);
  } finally {
    clearTimeout(expiry);
    controller.abort();
  }
  if (result.correct) result.status = "pass";
  return result;
}

async function trial(
  receiver: Receiver,
  clients: WarmGenerations,
  task: Task,
  model: AgentModelOption,
  index: number,
  cold: boolean,
  deadline = Number.POSITIVE_INFINITY,
  tracking?: TrackingRun,
) {
  const provider = model.provider;
  const sample = await setup(receiver, index);
  if (tracking?.target) {
    const captureMs = elapsed(sample.start);
    const point = tracking.target.locate();
    assert.ok(point, "The tracked target is missing, unchanged or ambiguous. No click was sent.");
    return deliverClick(
      receiver,
      sample,
      { kind: "click", ...point },
      tracking.target.prepared,
      {
        trial: index,
        task: "track",
        model: "local",
        cold: false,
        correct: false,
        status: "mismatch",
        captureMs,
        locatedMs: elapsed(sample.start),
        totalMs: 0,
      },
      deadline,
      tracking,
    );
  }
  const picture = readFileSync(receiver.sampleImage);
  const screen = task !== "draw";
  const canvas = screen ? imageSizeFromBytes(picture) : { width: 1600, height: 1000 };
  assert.ok(canvas);
  const start = screen ? sample.start : performance.now();
  const result: Result = {
    trial: index,
    task,
    model: model.id,
    effort: model.defaultReasoningEffort,
    ...(model.fastServiceTier ? { serviceTier: model.fastServiceTier } : {}),
    cold,
    correct: false,
    status: "invalid",
    captureMs: elapsed(start),
    totalMs: 0,
  };
  const request = requestFor(task, sample.name);
  const prompt = assistantPrompt({
    source: "typed",
    request,
    front: screen ? "ScreenReceiver" : null,
    screen,
    control: screen && !drawingOnly(request),
    canvas,
    update: null,
    memory: "",
    recent: [],
    result: "",
    view: { model: "", busy: true, title: "", error: null, confirmation: null, marks: [], reply: null },
  });
  const called = performance.now();
  const generation = Effect.result(
    withAssistantImage(screen ? picture.toString("base64") : undefined, (paths) =>
      formattedScreenAnswer(provider, (schema) =>
        clients.generate(
          provider,
          model,
          redactSecrets(screenAssistantPrompt(provider, prompt)),
          (notification) => {
            if (notification.method === "item/agentMessage/delta" && getString(notification.params, "delta"))
              result.firstOutputMs ??= elapsed(start);
          },
          paths,
          schema,
          "screen",
        ),
      ),
    ),
  ).pipe(
    Effect.tap(() =>
      Effect.sync(() => {
        result.modelMs = elapsed(called);
      }),
    ),
  );
  const preparation =
    task === "click" || task === "grid"
      ? receiver.prepare().pipe(
          Effect.tap(() =>
            Effect.sync(() => {
              result.prepareMs = elapsed(called);
            }),
          ),
        )
      : Effect.succeed(null);
  const [observation, prepared] = await run(Effect.all([generation, preparation], { concurrency: "unbounded" }));
  result.planMs = elapsed(start);
  result.totalMs = result.planMs;
  if (observation._tag === "Failure") {
    result.status = observation.failure._tag;
    const cause = observation.failure.cause;
    const detail = cause instanceof Error ? classifyFailure(cause.cause) : "unknown";
    result.failure = detail === "unknown" ? classifyFailure(cause) : detail;
    return result;
  }
  result.chars = observation.success.length;
  const plan = assistantPlan(redactSecrets(observation.success), canvas, task === "click" || task === "grid" ? 1 : 0);
  if (!plan) return result;
  result.mode = plan.mode;
  result.status = "mismatch";
  const dx = (x: number) => (receiver.width * x) / 1000 - sample.x;
  const dy = (y: number) => (receiver.height * y) / 1000 - sample.y;
  if (task === "click" || task === "grid") {
    const input = plan.actions?.[0];
    if (!prepared || input?.kind !== "click" || needsAssistantConfirmation(plan, request)) {
      result.status = "no-safe-click";
      return result;
    }
    if (tracking) tracking.target = { locate: followTestTarget(receiver, input), prepared };
    return deliverClick(receiver, sample, input, prepared, result, deadline);
  } else if (!plan.actions) {
    if (task === "read") result.correct = plan.reply?.trim() === sample.code;
    if (task === "circle") {
      const mark = plan.marks?.find((item) => item.kind === "ellipse");
      if (mark?.x2 !== undefined && mark.y2 !== undefined) {
        const x = dx((mark.x + mark.x2) / 2);
        const y = dy((mark.y + mark.y2) / 2);
        result.errorPx = Math.round(Math.hypot(x, y));
        result.correct =
          Math.abs(x) <= 60 &&
          Math.abs(y) <= 23 &&
          dx(mark.x) < 0 &&
          dx(mark.x2) > 0 &&
          dy(mark.y) < 0 &&
          dy(mark.y2) > 0 &&
          dx(mark.x2) - dx(mark.x) < 310 &&
          dy(mark.y2) - dy(mark.y) < 130;
      }
    }
    if (task === "draw") {
      const checks = plan.marks?.filter((mark) => mark.kind === "check" && mark.checked);
      const clock = plan.marks?.find((mark) => mark.kind === "clock");
      result.correct =
        !!clock &&
        clock.x >= 500 &&
        checks?.length === 2 &&
        checks.every((mark) => mark.y > clock.y) &&
        /draw the face/i.test(checks[0]?.text ?? "") &&
        /add the hands/i.test(checks[1]?.text ?? "");
    }
  }
  if (result.correct) result.status = "pass";
  return result;
}

export async function testForm({
  input,
  commands,
  desktop,
  display,
  sampleImage,
  provider,
  button,
  field,
}: Pick<Receiver, "input" | "commands" | "sampleImage"> & {
  desktop: ScreenAssistantDesktop;
  display: Rectangle;
  button: Point;
  field: Point;
  provider: Provider;
}) {
  const { width, height } = display;
  const request =
    "Show the stock, then enter the name of the city with the most units in the City field. Leave the text there.";
  const capture = async () => {
    const snapshot = Promise.withResolvers<string>();
    const next = (line: string) => {
      if (line.startsWith("capture ")) snapshot.resolve(line);
    };
    const timer = setTimeout(() => snapshot.reject(new Error("No form capture.")), 6000);
    input.on("line", next);
    try {
      commands.write("capture\n");
      const [, status, city] = (await snapshot.promise).split(" ");
      assert.ok(status && city);
      return { status, city };
    } finally {
      input.off("line", next);
      clearTimeout(timer);
    }
  };
  assert.equal((await capture()).status, "hidden");
  const { clients, models } = await modelClients(provider);
  const model = models[0];
  assert.ok(model);
  const decisions: { mode: string; ms: number; inputs: string[]; status: string }[] = [];
  let status = "hidden";
  let stage = "initial";
  const finished = Promise.withResolvers<void>();
  const assistant = new ScreenAssistant({
    desktop,
    sharing: () => true,
    translate: translateFor("en"),
    surface: { display, panel: () => null, cursor: () => assert.fail("Unexpected cursor read.") },
    capture: () =>
      Effect.promise(async () => {
        status = (await capture()).status;
        const bgra = readFileSync(`${sampleImage}.rgbx`);
        assert.equal(bgra.length, width * height * 4);
        return { bgra, width, height };
      }),
    encode: () => {
      const jpeg = readFileSync(sampleImage);
      const size = imageSizeFromBytes(jpeg);
      assert.ok(size);
      return { jpeg: jpeg.toString("base64"), size };
    },
    step: (prompt, image) =>
      Effect.gen(function* () {
        stage = "image";
        assert.ok(image && decisions.length < 5);
        const size = imageSizeFromBytes(Buffer.from(image, "base64"));
        assert.ok(size);
        const began = performance.now();
        stage = "model";
        const answer = yield* withAssistantImage(image, (paths) =>
          formattedScreenAnswer(provider, (schema) =>
            clients.generate(
              provider,
              model,
              redactSecrets(screenAssistantPrompt(provider, prompt)),
              undefined,
              paths,
              schema,
              "screen",
            ),
          ),
        );
        const text = redactSecrets(answer);
        const plan = assistantPlan(text, size);
        stage = "decision";
        assert.ok(plan && !plan.edits && !plan.marks?.length && !plan.repeat);
        stage = "confirmation";
        assert.ok(!needsAssistantConfirmation(plan, request));
        const inputs = plan.actions ?? [];
        decisions.push({ mode: plan.mode, ms: elapsed(began), inputs: inputs.map((action) => action.kind), status });
        for (const action of inputs) {
          stage = "input";
          if (action.kind === "type") {
            assert.ok(status === "empty" && ["Lyon", "Oslo", "Bern"].includes(action.text));
            continue;
          }
          assert.ok(action.kind === "click" && plainClick(action));
          stage = "target";
          const target = status === "hidden" ? button : field;
          assert.ok(Math.abs((action.x * width) / 1000 - target.x) < (target === field ? 165 : 78));
          assert.ok(Math.abs((action.y * height) / 1000 - target.y) < 16);
        }
        stage = "driver";
        return { model: model.id, text };
      }),
    preview: () => {},
    publish: (view) => {
      if (view.error) finished.reject(new Error(view.error));
      if (!view.busy) finished.resolve();
    },
    dispose: () => {},
  });
  const start = performance.now();
  try {
    assistant.command({ kind: "say", text: request });
    await finished.promise;
    const ms = elapsed(start);
    const result = await capture();
    const correct = decisions.some((item) => item.status === "empty") && result.status === "correct";
    return { model: model.id, request, ms, decisions, expected: result.city, correct };
  } catch (error) {
    process.stderr.write(`${JSON.stringify({ stage, status, decisions })}\n`);
    throw error;
  } finally {
    await run(assistant.stop());
    assistant.close();
    await run(clients.dispose());
  }
}

interface LocalTiming {
  event: string;
  ms: number;
  completedMs?: number;
  previewMs?: number;
}

export async function benchmarkLocal({
  desktop,
  input,
  display,
  cursor,
  button,
  navigationOnly,
}: {
  desktop: ScreenAssistantDesktop;
  input: Interface;
  display: Rectangle;
  cursor: Point;
  button: Point;
  navigationOnly: boolean;
}) {
  const rows: LocalTiming[] = [];
  const commands = [
    ["Point at the Search button.", "point"],
    ["Draw an ellipse around the Search button on the overlay. Do not click.", "ellipse"],
    ["Put a blue box around the Search button on the screen.", "box"],
    ["Click the Search button.", "click"],
    ["Click Preview, then click Search.", "buttons"],
    ["Press Tab twice, then Shift+Tab, then Right and Page Down.", "navigation"],
    ["Next tab.", "next"],
    ["Previous tab.", "previous"],
    ["Zoom in.", "in"],
    ["Zoom out.", "out"],
    ["Reset zoom.", "reset"],
    ["Undo.", "undo"],
    ["Scroll down.", "scroll"],
    ["Scroll up.", "scrollUp"],
    ["Scroll right.", "scrollRight"],
    ["Scroll left.", "scrollLeft"],
  ] as const;
  const nearButton = (spot: Point) =>
    (Math.abs(spot.x - button.x) * display.width) / 1000 < 5 &&
    (Math.abs(spot.y - button.y) * display.height) / 1000 < 5;
  let start = 0;
  const navigation = ["tab", "tab", "backtab", "right", "pagedown"];
  const buttons = ["pressed 1", "click"];
  let sequence: string[] = [];
  let mark: ScreenInkMark | undefined;
  let reading: LocalTiming;
  let done: ReturnType<typeof Promise.withResolvers<void>>;
  let delivered: ReturnType<typeof Promise.withResolvers<void>>;
  const assistant = new ScreenAssistant({
    desktop,
    surface: { display, panel: () => null, cursor: () => cursor },
    sharing: () => true,
    translate: translateFor("en"),
    capture: () => Effect.fail(new Error("Unexpected request for a model image.")),
    encode: () => assert.fail("Unexpected encode."),
    step: () => Effect.fail(new Error("Unexpected decision.")),
    preview: (spot) => {
      if (spot && reading.event === "click" && nearButton(spot)) reading.previewMs = elapsed(start);
    },
    publish: (view) => {
      if (view.error)
        return done.reject(new Error(`Local command ${rows.length + 1} (${reading.event}). ${view.error}`));
      if (view.busy) return;
      mark = view.marks.at(-1);
      if (reading.event === "ellipse" || reading.event === "box") {
        reading.ms = elapsed(start);
        delivered.resolve();
      } else if (reading.event === "point" && view.marks.some((m) => m.kind === "pointer" && nearButton(m))) {
        reading.ms = elapsed(start);
        delivered.resolve();
      }
      done.resolve();
    },
    dispose: () => {},
  });
  const observe = (line: string) => {
    if (line === "unexpected") return delivered.reject(new Error("Unexpected shortcut."));
    if (navigation.includes(line) || line === "pressed 1" || (reading.event === "buttons" && line === "click")) {
      const expected = reading.event === "buttons" ? buttons : navigation;
      if ((reading.event !== "buttons" && reading.event !== "navigation") || line !== expected[sequence.length])
        return delivered.reject(new Error(`Unexpected ${reading.event} input at step ${sequence.length + 1}.`));
      sequence.push(line);
      if (sequence.length === expected.length) {
        reading.ms = elapsed(start);
        delivered.resolve();
      }
      return;
    }
    if (line !== reading.event || reading.ms > 0) return;
    reading.ms = elapsed(start);
    delivered.resolve();
  };
  input.on("line", observe);
  try {
    const trials = navigationOnly ? commands.filter(([, event]) => event === "navigation") : commands;
    for (let i = 0; i < 21; i++) {
      for (const [text, event] of trials) {
        reading = { event, ms: 0 };
        sequence = [];
        done = Promise.withResolvers<void>();
        delivered = Promise.withResolvers<void>();
        const timeout = setTimeout(
          () => delivered.reject(new Error(`No receiver event for ${event} in trial ${i}`)),
          6000,
        );
        try {
          start = performance.now();
          assistant.command({ kind: "say", text });
          await Promise.all([done.promise, delivered.promise]);
          if (event === "navigation") assert.deepEqual(sequence, navigation);
          if (event === "buttons") assert.deepEqual(sequence, buttons);
          if (event === "ellipse" || event === "box") {
            assert.ok(mark && mark.kind === event && mark.x2 && mark.y2);
            assert.ok(mark.x < button.x && mark.x2 > button.x && mark.y < button.y && mark.y2 > button.y);
            assert.ok(nearButton({ x: (mark.x + mark.x2) / 2, y: (mark.y + mark.y2) / 2 }));
            if (event === "box") assert.equal(mark.color, "#63b8ff");
          }
          if (event === "click") assert.ok(reading.previewMs !== undefined && reading.previewMs <= reading.ms);
          reading.completedMs = elapsed(start);
          rows.push(reading);
        } finally {
          clearTimeout(timeout);
        }
      }
    }
    return rows;
  } finally {
    input.off("line", observe);
    await run(assistant.stop());
  }
}

function offeredButtons(prompt: string) {
  const part = prompt.split("\n").at(-1);
  if (!part) return;
  const state = parseAnswerLine(part);
  if (!isDynamicRecord(state) || !isValueArray(state.buttons)) return;
  return state.buttons.map((item, index) => {
    assert.ok(
      isDynamicRecord(item) && item.id === index + 1 && typeof item.x === "number" && typeof item.y === "number",
    );
    return { x: item.x, y: item.y };
  });
}

interface ClickSequence {
  layout: number;
  native: boolean;
  model: string;
  requests: number;
  decisions: number;
  modelMs?: number;
  elapsedMs: number;
  hits: number[];
  timesMs: number[];
  previewsMs: number[];
  captures?: number;
  rejected?: "response" | "confirmation" | "position";
  numbered?: number;
  selected?: number[];
}

export async function benchmarkQueue(
  receiver: Pick<Receiver, "input" | "commands" | "sampleImage" | "width" | "height"> & {
    desktop: ScreenAssistantDesktop;
    display: Rectangle;
    single: boolean;
    selectNative?: (enabled: boolean) => void;
  },
) {
  const { desktop, input, sampleImage, width, height, single } = receiver;
  const provider = process.argv.includes("--live-terra")
    ? "codex"
    : process.argv.includes("--live-haiku")
      ? "claude"
      : null;
  const live = provider ? await modelClients(provider) : null;
  const model = live?.models[0];
  const labels = ["Atlas", "Birch", "Coral", "Dune", "Elm", "Frost", "Grove", "Hill", "Iris"];
  const rows: ClickSequence[] = [];
  try {
    const trials = single ? 8 : receiver.selectNative ? 12 : 5;
    for (let trial = 0; trial < trials; trial++) {
      const seed = receiver.selectNative ? Math.floor(trial / 2) : trial;
      const native = !receiver.selectNative || ((seed + trial) % 2 === 0) === (provider !== "claude");
      receiver.selectNative?.(native);
      await setup(receiver, seed);
      const jpeg = readFileSync(sampleImage);
      const size = imageSizeFromBytes(jpeg);
      assert.ok(size);
      const order = single ? [seed] : labels.map((_, index) => index);
      const request = single
        ? ["Click", labels[seed]].join(" ")
        : seed % 2 === 0
          ? "Click Atlas, then Birch, Coral, Dune, Elm, Frost, Grove, Hill and Iris."
          : "Click all nine buttons in alphabetical order.";
      const messages =
        !single && (seed === 2 || seed === 4) ? labels.map((label) => ["Click", label].join(" ")) : [request];
      const buttons = order.map((index) => {
        const slot = (index * 5 + seed * 2) % labels.length;
        return { x: 105 + 183 * (slot % 3), y: height - 48 - 82 * Math.floor(slot / 3) };
      });
      const actions = buttons.map(({ x, y }) => ({
        kind: "click",
        x: Math.round((x * size.width) / width),
        y: Math.round((y * size.height) / height),
      }));
      const pixels = single ? readFileSync(`${sampleImage}.rgbx`) : null;
      if (pixels) assert.equal(pixels.length, width * height * 4);
      const row: ClickSequence = {
        layout: seed,
        native,
        model: model?.id ?? "fixture",
        requests: messages.length,
        decisions: 0,
        elapsedMs: 0,
        hits: [],
        timesMs: [],
        previewsMs: [],
      };
      const delivered = Promise.withResolvers<void>();
      const finished = Promise.withResolvers<void>();
      const assistant = new ScreenAssistant({
        desktop,
        surface: {
          display: receiver.display,
          panel: () => null,
          cursor: () => assert.fail("Unexpected cursor read."),
        },
        sharing: () => true,
        translate: translateFor("en"),
        observe: () => single && native,
        capture: () => {
          row.captures = (row.captures ?? 0) + 1;
          return Effect.succeed(
            pixels ? { width, height, bgra: new Uint8Array(pixels) } : { width: 1, height: 1, bgra: new Uint8Array(4) },
          );
        },
        encode: (frame) => {
          if (pixels) assert.ok(pixels.equals(frame.bgra));
          return { size, jpeg: jpeg.toString("base64") };
        },
        step: (prompt, image) => {
          row.decisions++;
          assert.equal(row.decisions, 1);
          const offered = offeredButtons(prompt);
          assert.equal(offered?.length ?? 0, native && !single ? buttons.length : 0);
          if (offered) row.numbered = offered.length;
          if (!live || !model || !provider) {
            const clicks = offered?.map((_, index) => {
              const goal = actions[index];
              assert.ok(goal);
              return (
                offered.findIndex((point) => Math.abs(point.x - goal.x) <= 6 && Math.abs(point.y - goal.y) <= 6) + 1
              );
            });
            if (clicks) row.selected = clicks;
            return Effect.succeed({
              model: "fixture",
              text: JSON.stringify({
                mode: "done",
                ...(clicks ? { clicks } : { actions }),
                summary: single ? "Select one item." : "Select nine items.",
              }),
            });
          }
          const called = performance.now();
          return withAssistantImage(image, (paths) =>
            formattedScreenAnswer(provider, (schema) =>
              live.clients.generate(
                provider,
                model,
                redactSecrets(screenAssistantPrompt(provider, prompt)),
                undefined,
                paths,
                schema,
                "screen",
              ),
            ),
          ).pipe(
            Effect.map((text) => {
              row.modelMs = elapsed(called);
              const reply = parseAnswerLine(redactSecrets(text));
              if (isValueArray(reply?.clicks) && reply.clicks.every((item) => typeof item === "number"))
                row.selected = reply.clicks;
              const plan = assistantPlan(redactSecrets(text), size, buttons.length, offered);
              if (!plan?.actions) row.rejected = "response";
              else if (needsAssistantConfirmation(plan, request)) row.rejected = "confirmation";
              else
                for (const [index, action] of plan.actions.entries()) {
                  const goal = buttons[index];
                  if (
                    !goal ||
                    action.kind !== "click" ||
                    Math.abs((action.x * width) / 1000 - goal.x) >= 70 ||
                    Math.abs((action.y * height) / 1000 - goal.y) >= 13
                  )
                    row.rejected = "position";
                }
              assert.equal(row.rejected, undefined);
              return { model: model.id, text };
            }),
          );
        },
        preview: (preview) => {
          if (preview) {
            const goal = buttons[row.previewsMs.length];
            if (
              goal &&
              Math.abs((preview.x * width) / 1000 - goal.x) < 70 &&
              Math.abs((preview.y * height) / 1000 - goal.y) < 13
            ) {
              row.previewsMs.push(elapsed(start));
            }
          }
        },
        publish: (view) => {
          if (view.error) finished.reject(new Error(view.error));
          if (!view.busy) finished.resolve();
        },
        dispose: () => {},
      });
      const start = performance.now();
      const observe = (line: string) => {
        if (!line.startsWith("pressed ")) return;
        row.hits.push(Number(line.slice(8)));
        row.timesMs.push(elapsed(start));
        if (row.hits.length === order.length) delivered.resolve();
      };
      input.on("line", observe);
      const expiry = setTimeout(() => delivered.reject(new Error("Missing test click.")), live ? 75000 : 20000);
      try {
        for (const text of messages) assistant.command({ kind: "say", text });
        await Promise.all([finished.promise, delivered.promise]);
        row.elapsedMs = elapsed(start);
        assert.deepEqual(row.hits, order);
        if (native && !single) assert.equal(row.selected?.length, order.length);
        assert.equal(row.previewsMs.length, order.length);
        assert.ok(row.previewsMs.every((time, index) => time <= (row.timesMs[index] ?? -1)));
        rows.push(row);
      } catch (error) {
        process.stdout.write(`${JSON.stringify({ failedTrial: seed, completed: rows, trial: row })}\n`);
        if (single && row.rejected && !row.hits.length) {
          row.elapsedMs = elapsed(start);
          rows.push(row);
          continue;
        }
        if (!single) await run(assistant.stop());
        throw error;
      } finally {
        clearTimeout(expiry);
        input.off("line", observe);
        if (single) await run(assistant.stop());
      }
    }
  } finally {
    if (live) await run(live.clients.dispose());
  }
  return rows;
}

export async function benchmark(receiver: Receiver) {
  assert.ok(process.argv.includes("--live-provider"));
  const selection = parameter("task");
  const sample = selection === "sample";
  const rounds = Number(parameter("rounds") ?? (sample ? 1 : 5));
  const label = parameter("label") ?? "benchmark";
  assert.ok(Number.isInteger(rounds) && rounds >= 1 && rounds <= 20 && /^[a-z0-9-]{1,40}$/u.test(label));
  assert.ok(label !== "report" && label !== "benchmark-events");
  const path = join(receiver.output, `${label}.json`);
  assert.ok(!selection || sample || ["click", "read", "circle", "draw", "grid", "track"].includes(selection));
  assert.ok(!sample || rounds === 1, "The short sample uses one round.");
  const selected = parameter("provider");
  assert.ok(selected === undefined || selected === "codex" || selected === "claude");
  const id = parameter("model");
  const effort = parameter("effort");
  assert.ok(
    (id === undefined && effort === undefined) || (selected && id && effort),
    "Use --provider, --model and --effort together.",
  );
  const { clients, models } = await modelClients(selected, id && effort ? { id, effort } : undefined);
  const rows: Result[] = [];
  const series: Task[] = ["click", "read", "circle", "draw"];
  const warm = new Set<AgentProvider>();
  const record = (row: Result) => {
    rows.push(row);
    writeFileSync(path, `${JSON.stringify(rows, null, 2)}\n`);
    process.stdout.write(`${JSON.stringify(row)}\n`);
    if (row.status === "GenerationUsageLimitError" || row.status === "ProfileGenerationFailed")
      throw new Error("Provider unavailable.");
  };
  try {
    if (selection === "grid" || selection === "track") {
      for (const model of models) {
        const tracking: TrackingRun | undefined = selection === "track" ? { pending: Promise.resolve() } : undefined;
        const first = await trial(receiver, clients, "grid", model, 500, true, undefined, tracking);
        record({ ...first, warmup: true });
        if (tracking) {
          assert.ok(first.correct && tracking.target);
          assert.equal(tracking.target.locate(), null);
          for (const seed of [998, 999]) {
            await setup(receiver, seed);
            assert.equal(tracking.target.locate(), null);
          }
        }
        try {
          const start = performance.now();
          const deadline = start + 60000;
          for (let i = 100; i < 500 && performance.now() < deadline; i++) {
            const row = await trial(receiver, clients, "grid", model, i, false, deadline, tracking);
            const atMs = row.atMs ?? elapsed(start);
            if (atMs > 60000 && row.correct) {
              row.correct = false;
              row.status = "deadline";
            }
            record({ ...row, atMs });
            if (tracking && !row.correct) break;
          }
        } finally {
          if (tracking) await tracking.pending;
        }
      }
    } else {
      for (let i = 0; i < rounds; i++) {
        for (const [index, task] of series.entries()) {
          if (selection && !sample && selection !== task) continue;
          const attempts = sample && task === "click" ? 3 : 1;
          for (let attempt = 0; attempt < attempts; attempt++) {
            for (const model of (i + index + attempt) % 2 ? [...models].reverse() : models) {
              const row = await trial(
                receiver,
                clients,
                task,
                model,
                i + index * 20 + attempt,
                !warm.has(model.provider),
              );
              warm.add(model.provider);
              record(row);
            }
          }
        }
      }
    }
  } finally {
    await run(clients.dispose());
  }
  assert.ok(
    rows.length > 0 && rows.every((row) => row.correct || row.status === "deadline"),
    "Some benchmark tasks failed. See the report.",
  );
}

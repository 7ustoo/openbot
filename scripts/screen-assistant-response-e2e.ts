import assert from "node:assert/strict";
import type { ScreenAssistantView } from "@openbot/contracts/ipc";
import { argument, connectChannelE2e, waitFor, writeReport } from "./channel-e2e-support";

const service = argument("service") ?? "app";
assert.ok(service === "app" || service === "test-client");
const suite = argument("suite") ?? "local";
assert.ok(suite === "local" || suite === "shapes" || suite === "provider");
assert.ok(
  suite === "local" || process.argv.includes("--live-provider"),
  "Use --live-provider to allow model requests.",
);
const name = `screen-assistant-response-${suite}-${service}`;
const shapes = [
  ["left", "On the overlay draw a blue box labeled Intake on the left.", "box", "Intake"],
  ["ellipse", "Draw a red ellipse at 70%, 40% on the overlay.", "ellipse"],
  ["arrow", "On the overlay draw an arrow from 20%, 30% to 80%, 65%.", "arrow"],
  [
    "row",
    "On the overlay draw three boxes in a row labeled Input, Process, Output.",
    "box",
    "Input",
    "Process",
    "Output",
  ],
  ["flow", "On the overlay draw a flow: Read -> Check -> Save.", "arrow", "Read", "Check", "Save"],
  ["label", 'On the overlay put the text "Ready" at 25%, 75%.', "label", "Ready"],
] as const;
const complex = [
  [
    "clock",
    "Show the reply Ready to sketch. On the right, draw a small live clock and a checklist underneath with two checked items, Draw the face and Add the hands. Keep it all on the overlay.",
    "clock",
    "Draw the face",
    "Add the hands",
  ],
  [
    "checklist",
    "On the overlay draw a small live clock in the upper left and a checklist beside it. Check the first two items, Pack and Board. Leave Arrive unchecked.",
    "clock",
    "Pack",
    "Board",
    "Arrive",
  ],
  [
    "launch",
    "Draw a live clock with two checked tasks below it, Review and Publish. Put them all inside a large rounded box on the overlay.",
    "clock",
    "Review",
    "Publish",
  ],
] as const;
const local = Array.from({ length: 6 }, (_, i) => [`pointer-${i}`, "Show your cursor", "pointer"] as const);
interface EventSample {
  start: number;
  receipt?: number;
  feedbackFrame?: number;
  view?: ScreenAssistantView;
  settled?: number;
}
interface DrawingFrame {
  count: number;
  received: number;
  frame: number;
}
interface Probe extends Window {
  responseSample?: EventSample;
  drawingUpdates?: DrawingFrame[];
}
const result: { passed: boolean; suite: string; attempts: number; samples: object[] } = {
  passed: false,
  suite,
  attempts: 0,
  samples: [],
};
const client = await connectChannelE2e(name, service);
const { page } = client;
const panels = () =>
  page
    .context()
    .pages()
    .filter((p) => p.url().includes("surface=screen-ask"));
const ink = () =>
  page
    .context()
    .pages()
    .find((p) => p.url().includes("surface=screen-ink"));
try {
  assert.ok(!ink());
  for (const p of panels()) assert.equal(await p.getByRole("region").count(), 0);
  const target = await page.evaluate(async () => {
    const api = window.openbot;
    const server = (await api.servers.list()).find((item) => item.active);
    if (
      server?.state !== "online" ||
      (server.kind === "remote" && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(server.apiUrl ?? "").hostname))
    )
      throw Error("Use a local development host.");
    const agent = (await api.agent.listAgents(server.id)).find(
      (a) =>
        a.provider === "codex" && (!a.providerAccountId || a.providerAccountId === "default") && a.fastMode !== false,
    );
    if (!agent) throw Error("No default Codex agent with Fast available.");
    const offer = (await api.agent.listModels(server.id)).find(
      (m) => m.id === "gpt-6.1-terra" && m.provider === "codex",
    );
    if (offer?.fastServiceTier !== "priority") throw Error("Terra Fast is unavailable.");
    return { agentId: agent.id, serverId: server.id };
  });
  await page.evaluate((target) => window.openbot.screenAsk.openMode(target), target);
  const panel = await waitFor(
    page,
    "a fresh panel",
    async () => {
      for (const p of panels())
        if (await p.getByRole("button", { name: "Allow screen control", pressed: false }).isVisible()) return p;
      return null;
    },
    Boolean,
    15000,
  );
  assert.ok(panel);
  try {
    await panel.evaluate(() => {
      const now = () => Date.now();
      const host: Probe = window;
      window.addEventListener(
        "submit",
        () => {
          const sample: EventSample = { start: now() };
          host.responseSample = sample;
          const feedback = () => {
            if (sample.receipt !== undefined) return;
            sample.receipt = now();
            requestAnimationFrame(() => {
              sample.feedbackFrame = now();
            });
          };
          queueMicrotask(() => {
            if (document.querySelector('[aria-busy="true"]')) feedback();
          });
          const status = document.querySelector('[role="status"]');
          if (status) {
            const observer = new MutationObserver(() => {
              observer.disconnect();
              if (host.responseSample === sample) feedback();
            });
            observer.observe(status, { childList: true, subtree: true, characterData: true });
            requestAnimationFrame(() => requestAnimationFrame(() => observer.disconnect()));
          }
        },
        true,
      );
      window.openbot.screenAsk.onAssistantView((view) => {
        const sample = host.responseSample;
        if (!sample || sample.settled !== undefined) return;
        sample.view = view;
        if (view.busy || view.confirmation || view.queued) return;
        if (view.marks.length || view.error || view.reply) sample.settled = now();
      });
    });
    let installed = false;
    for (const [key, text, kind, ...expected] of suite === "local" ? local : suite === "shapes" ? shapes : complex) {
      await panel.getByRole("button", { name: "Type a request" }).click();
      const box = panel.getByRole("textbox");
      await box.fill(text);
      const canvas = await waitFor(page, "a prepared overlay", async () => ink(), Boolean, 15000);
      assert.ok(canvas);
      if (!installed) {
        await canvas.waitForFunction(() => !!window.openbot?.screenAsk);
        await canvas.evaluate(() => {
          const host: Probe = window;
          const now = () => Date.now();
          window.openbot.screenAsk.onAssistantView((view) => {
            const frames = host.drawingUpdates;
            if (!frames || !view.marks.length || frames.at(-1)?.count === view.marks.length) return;
            const update = { count: view.marks.length, received: now(), frame: 0 };
            frames.push(update);
            requestAnimationFrame(() => {
              update.frame = now();
            });
          });
        });
        installed = true;
      }
      await canvas.evaluate(() => {
        const host: Probe = window;
        host.drawingUpdates = [];
      });
      await panel.evaluate(() => {
        const host: Probe = window;
        delete host.responseSample;
      });
      assert.ok(await panel.getByRole("button", { name: "Allow screen control", pressed: false }).isVisible());
      assert.ok(await panel.getByRole("button", { name: "Open microphone", pressed: false }).isVisible());
      result.attempts++;
      writeReport(name, result);
      await box.press("Enter");
      await panel.waitForFunction(
        () => {
          const host: Probe = window;
          return !!host.responseSample?.settled;
        },
        undefined,
        { timeout: 135000 },
      );
      const sample: EventSample | undefined = await panel.evaluate(async () => {
        const host: Probe = window;
        await new Promise(requestAnimationFrame);
        return host.responseSample;
      });
      assert.ok(sample?.view && sample.settled);
      const view: ScreenAssistantView = sample.view;
      const count: number = view.marks.length;
      const since = (t: number | undefined) => (t === undefined ? null : Math.round((t - sample.start) * 10) / 10);
      let frames: DrawingFrame[] = [];
      if (count) {
        await canvas.waitForFunction(
          (count) => {
            const host: Probe = window;
            const last = host.drawingUpdates?.at(-1);
            return !!last && last.count === count && last.frame > 0;
          },
          count,
          { timeout: 6000 },
        );
        frames = await canvas.evaluate(() => {
          const host: Probe = window;
          return host.drawingUpdates ?? [];
        });
      }
      const words = view.marks
        .map((m) => m.text)
        .join(" ")
        .toLowerCase();
      const valid =
        !view.error &&
        view.marks.some((m) => m.kind === kind) &&
        expected.every((item: string) => words.includes(item.toLowerCase()));
      const row = {
        key,
        valid,
        model: view.model || null,
        receivedMs: since(sample.receipt),
        feedbackFrameMs: since(sample.feedbackFrame),
        settledMs: since(sample.settled),
        firstMarkMs: since(frames.at(0)?.frame),
        frames: frames.map((f) => [f.count, since(f.received), since(f.frame)]),
        kinds: view.marks.map((m) => m.kind),
      };
      result.samples.push(row);
      writeReport(name, result);
      process.stdout.write(`${JSON.stringify(row)}\n`);
      if (suite === "local" || process.argv.includes("--expect-local")) assert.ok(!view.model);
      if (suite === "provider") assert.equal(view.model, "gpt-6.1-terra");
      if (view.error) throw Error("Glide could not complete a command.");
      await box.waitFor({ state: "hidden", timeout: 6000 });
      const clear = panel.getByRole("button", { name: "Clear drawings and reply" });
      await clear.click();
      await clear.waitFor({ state: "detached" });
    }
    assert.ok(result.samples.every((row) => "valid" in row && row.valid));
    result.passed = true;
  } finally {
    if (!panel.isClosed()) await panel.close();
  }
} finally {
  process.stdout.write(`${writeReport(name, result)}\n`);
  await client.close();
}
process.exit(0);

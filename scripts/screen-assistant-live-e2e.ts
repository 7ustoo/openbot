import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { SCREEN_ASSISTANT_QUEUE_LIMIT, type ScreenAssistantView } from "@openbot/contracts/ipc";
import { argument, connectChannelE2e, waitFor, writeReport } from "./channel-e2e-support";
import { glideCanClear, glideClear, glideReady, glideSharing, glideType } from "./glide-panel-e2e-support";

const service = argument("service") ?? "app";
assert.ok(service === "app" || service === "test-client");
const provider = process.argv.includes("--live-provider");
const queue = process.argv.includes("--queue");
const narrate = process.argv.includes("--narrate");
const sketch = process.argv.includes("--sketch");
assert.ok(!queue || provider, "--queue needs --live-provider");
assert.ok(!narrate || provider, "--narrate needs --live-provider");
assert.ok(!sketch || (provider && !queue && !narrate), "--sketch needs --live-provider without --queue or --narrate");
const name = `screen-assistant-${sketch ? "sketch" : provider ? "live" : "overlay"}-${service}`;
const out = resolve(".openbot-build", name);
mkdirSync(out, { recursive: true });
const client = await connectChannelE2e(name, service);
const page = client.page;
const panels = () =>
  page
    .context()
    .pages()
    .filter((item) => item.url().includes("surface=screen-ask"));
const ink = () =>
  page
    .context()
    .pages()
    .find((item) => item.url().includes("surface=screen-ink"));

async function captureHighlights() {
  const url = new URL("/glide-highlight-test?surface=computer-use-highlight", page.url()).href;
  const receiver = page.locator('iframe[name="glide-highlight-test"]');
  await page.route(url, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><html lang="en"><body><div id="root"></div></body></html>',
    }),
  );
  try {
    await page.evaluate(async (url) => {
      const frame = document.createElement("iframe");
      frame.name = "glide-highlight-test";
      frame.style.cssText = "position:fixed;left:8px;top:8px;width:620px;height:240px;z-index:2147483647;border:0";
      const loaded = new Promise<void>((resolve) => {
        frame.onload = () => resolve();
      });
      frame.src = url;
      document.body.append(frame);
      await loaded;
    }, url);
    const frame = page.frame({ url });
    assert.ok(frame);
    await frame.evaluate(async () => {
      const api = window.parent.openbot;
      window.openbot = {
        ...api,
        computerUse: {
          ...api.computerUse,
          onHighlightPlacement: (present) => {
            const target = {
              x: 10,
              y: 10,
              width: 295,
              height: 220,
              cornerRadius: 12,
              windowTitle: "Test",
              covered: [],
            };
            const agent = { name: "Glide", color: "#3b93f0" as const };
            present([
              { ...target, id: "glide", agent, cursorOnly: true, cursor: { x: 115, y: 100 } },
              { ...target, id: "other", x: 315, agent: { ...agent, name: "Other" }, cursor: { x: 420, y: 100 } },
            ]);
            return () => {};
          },
        },
      };
      document.documentElement.style.backgroundColor = "var(--openbot-bg-canvas)";
      const entry = "/src/helper.tsx";
      await import(entry);
    });
    await frame.getByText("Glide", { exact: true }).waitFor({ timeout: 8000 });
    await frame.getByText("Other", { exact: true }).waitFor({ timeout: 8000 });
    await receiver.screenshot({ path: resolve(out, "highlights.png"), animations: "disabled" });
  } finally {
    await receiver.evaluateAll((frames) => {
      for (const frame of frames) frame.remove();
    });
    await page.unroute(url);
  }
}

const result: {
  passed: boolean;
  model?: string;
  error?: string | null;
  durationMs?: number;
  displayedMs?: number;
  drawingFrames?: { marks: number; receivedMs: number; frameMs: number }[];
  cursorMs?: number;
  pointMs?: number;
  cleared?: boolean;
  marks?: string[];
  diagram?: string[];
  vertices?: number;
  reply?: boolean;
  positionedReply?: boolean;
  pointer?: boolean;
  queued?: number;
  keptDraft?: boolean;
  cancelledByEscape?: boolean;
  fullQueueKeptDraft?: boolean;
  queueAckMs?: number[];
  panelAckMs?: number[];
  panelFrameMs?: number[];
} = { passed: false };
try {
  assert.ok(!ink());
  for (const panel of panels()) assert.equal(await panel.getByRole("region").count(), 0);
  const target = await page.evaluate(async (provider) => {
    const api = window.openbot;
    const server = (await api.servers.list()).find((item) => item.active);
    if (
      server?.state !== "online" ||
      (server.kind === "remote" && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(server.apiUrl ?? "").hostname))
    )
      throw new Error("Run only against the development host.");
    const agent = (await api.agent.listAgents(server.id)).find((item) => item.provider === provider);
    if (!agent) throw new Error("No matching provider on this server.");
    return { agentId: agent.id, serverId: server.id, model: agent.model, provider: agent.provider, name: agent.name };
  }, argument("provider") ?? "claude");
  await page.evaluate(({ serverId, agentId }) => window.openbot.screenAsk.openMode({ serverId, agentId }), target);
  const panel = await waitFor(
    page,
    "the live panel",
    async () => {
      for (const item of panels()) if (await glideReady(item)) return item;
      return null;
    },
    Boolean,
    15000,
  );
  assert.ok(panel);
  try {
    await panel.getByRole("button", { name: "Open microphone" }).waitFor();
    await panel.evaluate(() => {
      const views: ScreenAssistantView[] = [];
      const times: number[] = [];
      const frames: number[] = [];
      let submitted: number | undefined;
      Object.assign(window, { assistantViews: views, panelAckMs: times, panelFrameMs: frames });
      window.addEventListener(
        "submit",
        () => {
          submitted = views.at(-1)?.busy ? performance.now() : undefined;
        },
        true,
      );
      window.openbot.screenAsk.onAssistantView((value) => {
        if (submitted !== undefined && value.queued === (views.at(-1)?.queued ?? 0) + 1) {
          const since = submitted;
          const elapsed = () => Math.round((performance.now() - since) * 10) / 10;
          times.push(elapsed());
          requestAnimationFrame(() => frames.push(elapsed()));
          submitted = undefined;
        }
        views.push(value);
      });
    });
    const box = panel.getByRole("textbox");
    const say = async (text: string) => {
      await glideType(panel);
      await box.fill(text);
      const start = performance.now();
      await box.press("Enter");
      await box.waitFor({ state: "hidden" });
      return start;
    };
    const settled = async (from = 0) => {
      await panel.waitForFunction(
        (index) => {
          const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
          const views = host.assistantViews?.slice(index);
          return views?.some((view) => view.busy) && !views.at(-1)?.busy && !views.at(-1)?.queued;
        },
        from,
        { timeout: 135000 },
      );
      const view = await panel.evaluate(() => {
        const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
        return host.assistantViews?.at(-1);
      });
      assert.ok(view);
      return view;
    };
    if (!provider) {
      const start = await say('Show text "First light"');
      const overlay = await waitFor(page, "the drawing layer", async () => ink(), Boolean, 15000);
      assert.ok(overlay);
      const reply = overlay.getByText("First light");
      await reply.waitFor({ timeout: 8000 });
      result.displayedMs = Math.round(performance.now() - start);
      const original = await panel.evaluate(() => {
        const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
        return host.assistantViews?.at(-1)?.reply;
      });
      assert.ok(original);
      const cursorStart = await say("Show your cursor");
      const label = overlay.getByText(target.name, { exact: true });
      await label.waitFor({ timeout: 8000 });
      result.cursorMs = Math.round(performance.now() - cursorStart);
      if (process.argv.includes("--pictures"))
        await overlay.screenshot({ path: resolve(out, "pointer.png"), omitBackground: true, animations: "disabled" });
      await say("Hide the pointer");
      await label.waitFor({ state: "detached" });
      await reply.waitFor();
      result.pointer = true;
      await say("Make that red");
      await say("Make it way bigger");
      await panel.waitForFunction(({ color, size }) => {
        const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
        const next = host.assistantViews?.at(-1);
        return next?.reply && next.reply.size > size && next.reply.color !== color && !next.model;
      }, original);
      if (process.argv.includes("--pictures"))
        await overlay.screenshot({ path: resolve(out, "reply.png"), omitBackground: true, animations: "disabled" });
      await say("Get rid of that.");
      await reply.waitFor({ state: "detached" });
      const picture = async (file: string) => {
        if (process.argv.includes("--pictures"))
          await overlay.screenshot({ path: resolve(out, file), omitBackground: true, animations: "disabled" });
      };
      const readInk = () => overlay.evaluate(() => window.openbot.screenAsk.takeInk());
      await say("Circle 76%, 61%.");
      const ring = (await readInk()).marks[0];
      assert.equal(ring?.kind, "ring");
      const message = "This value is 90 ms below the goal.";
      await say(`Show text "${message}"`);
      const explanation = overlay.getByText(message, { exact: true });
      await explanation.waitFor();
      const attached = await readInk();
      assert.deepEqual(attached.reply?.position, { kind: "mark", id: ring.id });
      assert.ok(attached.replyLayout);
      await picture("beside-circle.png");
      await say("Move the reply to the bottom right.");
      assert.deepEqual((await readInk()).reply?.position, { kind: "at", x: 1000, y: 1000 });
      await picture("bottom-right.png");
      await say("Move your reply to 21%, 55%.");
      assert.deepEqual((await readInk()).reply?.position, { kind: "at", x: 210, y: 550 });
      await picture("at-position.png");
      await say("Place the answer to the left of the circle.");
      assert.deepEqual((await readInk()).reply?.position, { kind: "mark", id: ring.id, side: "left" });
      await picture("left-of-circle.png");
      await say("Hide the reply.");
      await explanation.waitFor({ state: "detached" });
      const hidden = await readInk();
      assert.equal(hidden.reply, null);
      assert.deepEqual(hidden.marks, [ring]);
      await glideClear(panel);
      await waitFor(
        page,
        "the cleared drawings",
        () => glideCanClear(panel),
        (can) => !can,
      );
      result.positionedReply = true;
      const drawn = await say("Point to 62%, 44%.");
      await label.waitFor({ timeout: 8000 });
      result.pointMs = Math.round(performance.now() - drawn);
      await picture("point.png");
      await say("Circle it.");
      await picture("circle.png");
      await say("Draw a red arrow to 38%, 60%.");
      await picture("arrow.png");
      await say("Put a green dot at 38%, 44%.");
      const readMarks = () => overlay.evaluate(async () => (await window.openbot.screenAsk.takeInk()).marks);
      const positions = await readMarks();
      result.marks = positions.map((mark) => mark.kind);
      assert.deepEqual(
        positions.map(({ kind, x, y, x2, y2 }) => [kind, x2 ?? x, y2 ?? y]),
        [
          ["pointer", 620, 440],
          ["ring", 620, 440],
          ["arrow", 380, 600],
          ["point", 380, 440],
        ],
      );
      assert.equal(positions[2]?.color, "#ff423d");
      assert.equal(positions[3]?.color, "#54de80");
      assert.equal(
        await panel.evaluate(() => {
          const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
          return host.assistantViews?.some((state) => Boolean(state.model || state.error || state.confirmation));
        }),
        false,
      );
      await picture("marks.png");
      if (process.argv.includes("--pictures")) {
        await panel.screenshot({
          path: resolve(out, "marked-panel.png"),
          omitBackground: true,
          animations: "disabled",
        });
      }
      await say("Undo the last mark.");
      assert.deepEqual(
        (await readMarks()).map((mark) => mark.kind),
        ["pointer", "ring", "arrow"],
      );
      await say("Hide your pointer.");
      await label.waitFor({ state: "detached" });
      assert.deepEqual(
        (await readMarks()).map((mark) => mark.kind),
        ["ring", "arrow"],
      );
      await glideClear(panel);
      await waitFor(
        page,
        "the cleared drawings",
        () => glideCanClear(panel),
        (can) => !can,
      );
      assert.deepEqual(await readMarks(), []);
      result.cleared = true;
      assert.equal(await glideSharing(panel), false);
      result.reply = true;
      if (process.argv.includes("--pictures")) await captureHighlights();
    } else if (sketch) {
      const start = await say(
        "On the right side of the overlay, sketch the outline of a hand making a V sign with two fingers. Use one continuous freehand stroke. No text.",
      );
      const state = await settled();
      result.durationMs = Math.round(performance.now() - start);
      result.model = state.model;
      result.marks = state.marks.map((mark) => mark.kind);
      result.vertices = state.marks.reduce((total, mark) => total + (mark.points?.length ?? 0), 0);
      assert.equal(state.error, null);
      assert.equal(state.model, target.model);
      const overlay = ink();
      assert.ok(overlay);
      if (process.argv.includes("--pictures"))
        await overlay.screenshot({ path: resolve(out, "sketch.png"), omitBackground: true, animations: "disabled" });
      assert.ok(state.marks.some((mark) => mark.kind === "path" && (mark.points?.length ?? 0) > 2));
      assert.equal(await glideSharing(panel), false);
      await glideClear(panel);
      await waitFor(
        page,
        "the cleared drawings",
        () => glideCanClear(panel),
        (can) => !can,
      );
    } else {
      await glideType(panel);
      await box.fill(
        "Show the reply Ready to sketch. On the right, draw a small live clock and a checklist underneath with two checked items, Draw the face and Add the hands. Keep it all on the overlay.",
      );
      assert.match(await box.inputValue(), /Ready to sketch/);
      const canvas = await waitFor(page, "the prepared drawing layer", async () => ink(), Boolean, 15000);
      assert.ok(canvas);
      await canvas.waitForFunction(() => !!window.openbot?.screenAsk);
      await canvas.evaluate(() => {
        const samples: { marks: number; received: number; frame: number }[] = [];
        Object.assign(window, { drawingSamples: samples });
        const now = () => performance.timeOrigin + performance.now();
        const off = window.openbot.screenAsk.onAssistantView((view) => {
          if (!view.marks.length || view.marks.length === samples.at(-1)?.marks) return;
          const sample = { marks: view.marks.length, received: now(), frame: 0 };
          samples.push(sample);
          requestAnimationFrame(() => {
            sample.frame = now();
          });
          if (view.reply?.text) off();
        });
      });
      const submitted = await panel.evaluate(() => performance.timeOrigin + performance.now());
      const start = performance.now();
      await box.press("Enter");
      if (queue) {
        const times: number[] = [];
        const waitForCount = (count: number) =>
          panel.waitForFunction(
            (wanted) => {
              const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
              const state = host.assistantViews?.at(-1);
              return state?.busy && state.queued === wanted;
            },
            count,
            { timeout: 8000 },
          );
        const enqueue = async (text: string, count: number) => {
          await box.fill(text, { timeout: 4000 });
          const submitted = performance.now();
          await box.press("Enter");
          await waitForCount(count);
          times.push(Math.round(performance.now() - submitted));
        };
        await panel.getByRole("button", { name: "Queue request" }).waitFor({ timeout: 4000 });
        await enqueue('Show text "Discarded"', 1);
        await panel.getByRole("button", { name: /Clear waiting requests/ }).click();
        await waitForCount(0);
        await enqueue("Make that red.", 1);
        await enqueue("Make it way bigger.", 2);
        result.queueAckMs = times;
        await box.fill("Unsent draft");
        await box.hover();
        if (process.argv.includes("--pictures"))
          await panel.screenshot({ path: resolve(out, "queue.png"), omitBackground: true, animations: "disabled" });
        for (let count = 3; count <= SCREEN_ASSISTANT_QUEUE_LIMIT; count++)
          await enqueue(count % 2 ? "Make that blue." : "Make that red.", count);
        result.queued = SCREEN_ASSISTANT_QUEUE_LIMIT;
        await box.fill("Unsent draft");
        await box.press("Enter");
        const message = panel.getByRole("alert");
        await message.waitFor({ timeout: 2000 });
        assert.match((await message.textContent()) ?? "", /queue is full/iu);
        assert.equal(await box.inputValue(), "Unsent draft");
        result.fullQueueKeptDraft = true;
        if (process.argv.includes("--pictures"))
          await panel.screenshot({ path: resolve(out, "full.png"), omitBackground: true, animations: "disabled" });
      }
      const state = await settled();
      result.durationMs = Math.round(performance.now() - start);
      result.model = state.model;
      result.error = state.error;
      result.marks = state.marks.map((item) => item.kind);
      result.reply = Boolean(state.reply);
      assert.equal(state.error, null);
      if (queue) {
        assert.equal(state.queued, 0);
        assert.equal(state.reply?.color, "#ff423d");
        assert.ok((state.reply?.size ?? 0) > 24);
        assert.equal(await box.inputValue(), "Unsent draft");
        await panel.getByRole("alert").waitFor({ state: "hidden", timeout: 2000 });
        result.keptDraft = true;
        await box.fill("");
        await glideType(panel);
      }
      assert.equal(state.model, target.model);
      assert.ok(state.marks.some((item) => item.kind === "clock"));
      assert.ok(state.marks.filter((item) => item.kind === "check" && item.checked).length >= 2);
      const captions = state.marks.map((item) => item.text).join(" ");
      assert.match(captions, /Draw the face/iu);
      assert.match(captions, /Add the hands/iu);
      assert.match(state.reply?.text ?? "", /ready to sketch/iu);
      const overlay = await waitFor(page, "the drawing layer", async () => ink(), Boolean, 15000);
      assert.ok(overlay);
      await overlay.getByText(/ready to sketch/iu).waitFor();
      result.displayedMs = Math.round(performance.now() - start);
      result.drawingFrames = await overlay.evaluate(async (since) => {
        await new Promise(requestAnimationFrame);
        const host: Window & { drawingSamples?: { marks: number; received: number; frame: number }[] } = window;
        return (host.drawingSamples ?? []).map(({ marks, received, frame }) => ({
          marks,
          receivedMs: Math.round(received - since),
          frameMs: Math.round(frame - since),
        }));
      }, submitted);
      if (process.argv.includes("--pictures")) {
        await overlay.screenshot({ path: resolve(out, "drawing.png"), omitBackground: true, animations: "disabled" });
        await panel.screenshot({ path: resolve(out, "control.png"), omitBackground: true, animations: "disabled" });
      }
      await glideClear(panel);
      await waitFor(
        page,
        "the cleared drawings",
        () => glideCanClear(panel),
        (can) => !can,
      );
      await overlay.getByText(/ready to sketch/iu).waitFor({ state: "detached" });
      if (queue) {
        await glideType(panel);
        await box.fill("Draw a clock and a blue circle on the overlay.");
        await box.press("Enter");
        await panel.getByRole("button", { name: "Queue request" }).waitFor({ timeout: 4000 });
        await box.fill('Show text "Discarded"');
        await panel.getByRole("button", { name: "Queue request" }).click();
        await panel.getByRole("button", { name: /Clear waiting requests/ }).waitFor({ timeout: 4000 });
        assert.ok(await box.evaluate((field) => field.ownerDocument.activeElement === field));
        await box.fill("Keep this draft");
        await box.press("Escape");
        await panel.waitForFunction(
          () => {
            const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
            const state = host.assistantViews?.at(-1);
            return state && !state.busy && !state.confirmation && state.queued === 0;
          },
          undefined,
          { timeout: 4000 },
        );
        assert.equal(await box.inputValue(), "Keep this draft");
        assert.ok(await box.isVisible());
        await box.press("Escape");
        await box.waitFor({ state: "hidden", timeout: 4000 });
        result.cancelledByEscape = true;
        const latency = await panel.evaluate(async () => {
          const host: Window & { panelAckMs?: number[]; panelFrameMs?: number[] } = window;
          await new Promise(requestAnimationFrame);
          return { ack: host.panelAckMs ?? [], frame: host.panelFrameMs ?? [] };
        });
        result.panelAckMs = latency.ack;
        result.panelFrameMs = latency.frame;
        assert.equal(result.panelAckMs.length, SCREEN_ASSISTANT_QUEUE_LIMIT + 2);
      }
      if (narrate) {
        const from = await panel.evaluate(async () => {
          const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
          const start = host.assistantViews?.length ?? 0;
          const speak = (text: string) => window.openbot.screenAsk.assistantCommand({ kind: "say", voice: true, text });
          await speak(
            "Draw a diagram on the overlay as I talk. Start with a blue box labeled Intake on the left. Wait for the next part.",
          );
          await speak("Put a green box labeled Review on the right. Connect Intake to Review with an arrow.");
          return start;
        });
        const diagram = await settled(from);
        assert.equal(diagram.error, null);
        assert.equal(diagram.model, state.model);
        result.diagram = diagram.marks.map((item) => item.kind);
        assert.ok(result.diagram.filter((kind) => kind === "box").length >= 2);
        assert.ok(result.diagram.includes("arrow"));
        const labels = diagram.marks.map((mark) => mark.text).join(" ");
        assert.match(labels, /Intake/iu);
        assert.match(labels, /Review/iu);
        assert.equal(await glideSharing(panel), false);
        if (process.argv.includes("--pictures"))
          await overlay.screenshot({ path: resolve(out, "diagram.png"), omitBackground: true, animations: "disabled" });
        await panel.evaluate(() =>
          window.openbot.screenAsk.assistantCommand({ kind: "say", voice: true, text: "Stop drawing." }),
        );
        await glideClear(panel);
        await waitFor(
          page,
          "the cleared drawings",
          () => glideCanClear(panel),
          (can) => !can,
        );
      }
    }
    const after = await page.evaluate(
      async ({ serverId, agentId }) =>
        (await window.openbot.agent.listAgents(serverId)).find((item) => item.id === agentId)?.model,
      target,
    );
    assert.equal(after, target.model);
    result.passed = true;
  } catch (error) {
    if (!panel.isClosed()) {
      if (process.argv.includes("--pictures"))
        await panel.screenshot({ path: resolve(out, "failure.png"), omitBackground: true, animations: "disabled" });
      const state = await panel.evaluate(() => {
        const host: Window & { assistantViews?: ScreenAssistantView[] } = window;
        return host.assistantViews?.at(-1);
      });
      result.error = state?.error;
      result.model = state?.model;
      result.queued = state?.queued;
    }
    throw error;
  } finally {
    if (!panel.isClosed()) await panel.close();
  }
} finally {
  process.stdout.write(`${writeReport(name, result)}\n`);
  await client.close();
}
process.exit(0);

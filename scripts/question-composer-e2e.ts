import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, type Page } from "playwright-core";
import { updateStoryArgs } from "./storybook-args";

const out = resolve(import.meta.dirname, "../.openbot-build/question-composer-e2e");
const storybook = process.argv.find((arg) => arg.startsWith("--storybook="))?.slice("--storybook=".length);
assert.ok(storybook, "Pass --storybook=<url> from bun run storybook.");
const storyId = "conversation-conversation--prompt-questions-in-chat";
const editor = (page: Page) => page.locator(".composer [contenteditable=true]").first();
const separate = (page: Page) => page.getByRole("button", { name: "Send as new message" });
const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: "reduce" });
const report: { passed: boolean; checks: string[] } = { passed: false, checks: [] };
const topic = "What is on the calendar?";

async function openChat(surface: "desktop" | "joined" | "web", width: number) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 800 });
  await page.goto(`${storybook}/iframe.html?id=${storyId}&viewMode=story`);
  await editor(page).waitFor();
  const calls = await page.evaluateHandle(
    ({ storyId, surface }) => {
      const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
      if (!channel) throw new Error("Missing Storybook channel");
      const messages: { text: string; serverId: string }[] = [];
      const answers: Record<string, string[]>[] = [];
      channel.emit("updateStoryArgs", {
        storyId,
        updatedArgs: {
          platform: "darwin",
          activeTurnId: "turn-prompt-questions",
          ...(surface === "desktop"
            ? {}
            : { server: { id: "team", kind: "remote", name: "Team", state: "online", role: "owner", active: true } }),
          ...(surface === "web" ? { runtime: window.openbot } : {}),
          onSendMessage: async (
            text: string,
            _files: string[],
            _reply: string | null,
            target: { serverId: string },
          ) => {
            messages.push({ text, serverId: target.serverId });
            return surface === "joined" ? { error: "Offline" } : { messageId: crypto.randomUUID() };
          },
          onAnswerPrompt: async (value: Record<string, string[]>) => {
            answers.push(value);
            return true;
          },
        },
      });
      return { messages, answers };
    },
    { storyId, surface },
  );
  await page.getByRole("button", { name: "Stop agent" }).waitFor();
  assert.equal(await separate(page).count(), 0);
  return { page, calls };
}

async function newMessage(surface: "desktop" | "joined" | "web", width: number) {
  const { page, calls } = await openChat(surface, width);
  const input = editor(page);
  await input.fill("First answer");
  await page.getByText("Answering question", { exact: true }).waitFor();
  await input.press("Enter");
  await page.getByText("Question 2 of 3").waitFor();
  await input.fill(topic);
  const action = separate(page);
  await action.waitFor();
  await input.press("Shift+Tab");
  if (width === 380) await page.getByRole("tooltip").filter({ hasText: "discard all answers" }).waitFor();
  assert.ok(
    await action.evaluate(
      (el) =>
        el === document.activeElement &&
        el.getBoundingClientRect().right <= innerWidth &&
        el.getBoundingClientRect().left >= 0,
    ),
  );
  await page.screenshot({ path: resolve(out, `${surface}.png`) });
  if (surface === "desktop") await action.click();
  else await page.keyboard.press("Enter");
  await action.waitFor({ state: "detached" });
  if (surface === "joined") {
    await page.locator(".pending-send-status").getByRole("button", { name: "Edit" }).click();
    await action.waitFor();
    assert.equal(await input.textContent(), topic);
  }
  assert.deepEqual(await calls.jsonValue(), {
    messages: [{ text: topic, serverId: surface === "desktop" ? "local" : "team" }],
    answers: [],
  });
  await page.close();
  report.checks.push(surface);
}

async function defaultAnswer() {
  const { page, calls } = await openChat("desktop", 900);
  await updateStoryArgs(page, storyId, { prompt: undefined });
  await page.getByRole("button", { name: "Cancel questions" }).waitFor({ state: "detached" });
  await editor(page).fill("An earlier draft");
  await updateStoryArgs(page, storyId, {
    prompt: {
      type: "prompt",
      agentId: "chief",
      turnId: "turn-prompt-questions",
      threadId: "thread-chief",
      requestId: "one",
      questions: [
        { id: "color", question: "Which color?", isSecret: false, options: [{ label: "Blue", description: "" }] },
      ],
    },
  });
  await page.getByText("Which color?", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Send message", exact: true }).waitFor();
  assert.equal(await separate(page).count(), 0);
  await editor(page).fill("");
  await editor(page).fill("Green");
  await separate(page).waitFor();
  await page.getByRole("button", { name: "Send answer", exact: true }).click();
  await separate(page).waitFor({ state: "detached" });
  assert.deepEqual(await calls.jsonValue(), { messages: [], answers: [{ color: ["Green"] }] });
  await page.close();
  report.checks.push("default answer");
}

async function keyConfirmation() {
  const { page, calls } = await openChat("desktop", 900);
  await updateStoryArgs(page, storyId, {
    promptUiBlock: {
      version: 1,
      blockId: "key",
      apiKey: true,
      state: { status: "pending" },
      spec: {
        type: "form",
        title: "Example",
        fields: [
          { kind: "text", id: "key", label: "Example key", secret: true, placeholder: "Enter example key" },
          { kind: "segmented", id: "scope", label: "Scope", options: ["Once", "Always"] },
        ],
      },
    },
  });
  await page.getByPlaceholder("Enter example key").fill("test-only");
  await editor(page).fill(topic);
  assert.equal(await separate(page).count(), 0);
  await editor(page).press("Enter");
  const confirm = page.getByRole("button", { name: "Send without key" });
  await confirm.waitFor();
  assert.deepEqual(await calls.jsonValue(), { messages: [], answers: [] });
  await confirm.click();
  await confirm.waitFor({ state: "hidden" });
  assert.deepEqual(await calls.jsonValue(), { messages: [{ text: topic, serverId: "local" }], answers: [] });
  await page.close();
  report.checks.push("key confirmation");
}

mkdirSync(out, { recursive: true });
try {
  await newMessage("desktop", 980);
  await newMessage("joined", 380);
  await newMessage("web", 380);
  await defaultAnswer();
  await keyConfirmation();
  report.passed = true;
} finally {
  await browser.close();
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}

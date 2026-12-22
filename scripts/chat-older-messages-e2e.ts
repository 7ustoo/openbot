import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, type Page } from "playwright-core";

const OUT = resolve(import.meta.dirname, "../.openbot-build/chat-older-messages-e2e");
const STORY = "conversation-conversation--older-messages-while-scrolling-up";
const SCROLL = ".conversation-scroll";
const OLDER_PAGE_SIZE = 50;
const TOLERANCE = 2;

interface OlderLoad {
  messageId: string;
  topBefore: number;
  topAfter: number | null;
}

function option(name: string): string | undefined {
  return process.argv.find((argument) => argument.startsWith(`--${name}=`))?.slice(name.length + 3);
}

const storybook = option("storybook");
assert.ok(storybook, "Pass --storybook=<url> with the URL that `bun run storybook` reports.");
const executablePath = option("browser-executable");

function recordOlderLoad(page: Page): Promise<OlderLoad> {
  return page.locator(SCROLL).evaluate(async (scroll, pageSize) => {
    let messageId = "";
    let rowIndex = Number.POSITIVE_INFINITY;
    let topBefore = 0;
    for (;;) {
      const top = scroll.getBoundingClientRect().top;
      const known = scroll.querySelector(`[data-chat-search-message="${messageId}"]`)?.closest("[data-index]");
      if (known && Number(known.getAttribute("data-index")) >= rowIndex + pageSize) break;
      const message = [...scroll.querySelectorAll<HTMLElement>("[data-chat-search-message]")].find(
        (element) => element.getBoundingClientRect().top >= top,
      );
      messageId = message?.dataset.chatSearchMessage ?? "";
      rowIndex = Number(message?.closest("[data-index]")?.getAttribute("data-index"));
      topBefore = message ? message.getBoundingClientRect().top - top : 0;
      await new Promise((done) => requestAnimationFrame(done));
    }
    for (let stillFrames = 0, last = scroll.scrollTop; stillFrames < 10; ) {
      await new Promise((done) => requestAnimationFrame(done));
      stillFrames = scroll.scrollTop === last ? stillFrames + 1 : 0;
      last = scroll.scrollTop;
    }
    const message = scroll.querySelector(`[data-chat-search-message="${messageId}"]`);
    const topAfter = message ? message.getBoundingClientRect().top - scroll.getBoundingClientRect().top : null;
    return { messageId, topBefore, topAfter };
  }, OLDER_PAGE_SIZE);
}

async function loadOlder(page: Page): Promise<OlderLoad> {
  const scroll = page.locator(SCROLL);
  const box = await scroll.boundingBox();
  assert.ok(box, "The conversation has no box.");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const load = recordOlderLoad(page);
  while ((await scroll.evaluate((element) => element.scrollTop)) > 0) await page.mouse.wheel(0, -1_000);
  return load;
}

const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
let load: OlderLoad | undefined;
let passed = false;
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
  await page.goto(`${storybook}/iframe.html?id=${STORY}&viewMode=story`, { timeout: 120_000 });
  await page.waitForSelector(`${SCROLL} [data-index]`, { state: "attached", timeout: 120_000 });
  await page.waitForFunction((selector) => (document.querySelector(selector)?.scrollTop ?? 0) > 0, SCROLL);
  load = await loadOlder(page);
  assert.ok(load.topAfter !== null, "The message on screen left the page when older messages loaded.");
  assert.ok(
    Math.abs(load.topAfter - load.topBefore) <= TOLERANCE,
    `The message on screen moved from ${load.topBefore} to ${load.topAfter} pixels when older messages loaded.`,
  );
  passed = true;
} finally {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(resolve(OUT, "report.json"), `${JSON.stringify({ load, passed }, null, 2)}\n`);
  await browser.close();
}

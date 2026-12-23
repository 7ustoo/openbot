import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import solidPlugin from "@solidjs/vite-plugin";
import { type BrowserContext, type BrowserType, chromium, type Frame, firefox, type Page } from "playwright-core";
import { build } from "vite";

declare global {
  interface Window {
    pageFrameHeights?: number[];
    showChatVisual: (page: { html: string; height?: number | undefined; runs: boolean }) => void;
  }
}

const PROJECT_ROOT = resolve(import.meta.dirname, "..");
const OUT = join(PROJECT_ROOT, ".openbot-build/chat-visual-popover-e2e");
const PAGE_URL = "http://chat-visual.test/";
const LIMIT_PX = 320;
const OPTION_COUNT = 12;
const PARALLEL_PAGES = 4;

const OPTIONS = Array.from({ length: OPTION_COUNT }, (_, index) => `<p class="option">Option ${index + 1}</p>`).join(
  "",
);
const OPEN_POPOVER = '<button id="open" popovertarget="box">Open</button>';
const FRAME_HIGH_PAGE = "body{margin:0;min-height:100vh}body>p{margin:0}";
const CLOSE_POPOVER = 'document.getElementById("box").hidePopover()';

function reportPage(body: string, style = ""): string {
  return `<!doctype html><html><head><style>.option{margin:0;padding:8px}#box{width:220px}${style}</style></head>
<body><p>Two items need a choice.</p>${body}</body></html>`;
}

interface Case {
  name: string;
  html: string;
  height?: number;
  staticPage?: boolean;
  hover?: boolean;
  close: string;
  addedPx?: number;
  key?: string;
  expected: "grows" | "scrolls" | "same height";
}

const CASES: Case[] = [
  {
    name: "popover",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`),
    close: CLOSE_POPOVER,
    expected: "grows",
  },
  {
    name: "popover with wide padding",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`, "#box{padding:28px;border-width:3px}"),
    close: CLOSE_POPOVER,
    expected: "grows",
  },
  {
    name: "popover below its button",
    html: reportPage(
      `${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`,
      "#box{position:absolute;inset:auto;margin:0;top:90px;left:8px}",
    ),
    close: CLOSE_POPOVER,
    expected: "grows",
  },
  {
    name: "popover with a list that scrolls",
    html: reportPage(
      `${OPEN_POPOVER}<div id="box" popover><b>Options</b><div id="list">${OPTIONS}</div></div>`,
      "#box:popover-open{display:flex;flex-direction:column}#list{overflow:auto;min-height:0}",
    ),
    close: CLOSE_POPOVER,
    expected: "grows",
  },
  {
    name: "popover that the page removes",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`),
    close: 'document.getElementById("box").remove()',
    expected: "grows",
  },
  {
    name: "modal dialog",
    html: reportPage(`<button id="open" onclick="box.showModal()">Open</button><dialog id="box">${OPTIONS}</dialog>`),
    close: 'document.getElementById("box").close()',
    expected: "grows",
  },
  {
    name: "popover in a page as high as its frame",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`, FRAME_HIGH_PAGE),
    close: CLOSE_POPOVER,
    expected: "grows",
  },
  {
    name: "option that changes text and closes the popover in a page as high as its frame",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`, FRAME_HIGH_PAGE),
    close: `${CLOSE_POPOVER}; document.getElementById("open").textContent = "Done"`,
    expected: "grows",
  },
  {
    name: "second popover that replaces the first in a page as high as its frame",
    html: reportPage(
      `${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div><div id="next" popover>${OPTIONS}</div>`,
      FRAME_HIGH_PAGE,
    ),
    close: `document.addEventListener("keydown", () => { document.getElementById("next").showPopover(); setTimeout(() => document.getElementById("next").hidePopover(), 400); }, { once: true })`,
    key: "a",
    expected: "grows",
  },
  {
    name: "page that gets text while the popover is open",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div><div style="height:60px"></div>`),
    close: `document.body.append(Object.assign(document.createElement("div"), { style: "height:100px" })); setTimeout(() => ${CLOSE_POPOVER}, 200)`,
    addedPx: 100,
    expected: "grows",
  },
  {
    name: "details",
    html: reportPage(`<details id="details"><summary id="open">Open</summary><div id="box">${OPTIONS}</div></details>`),
    close: 'document.getElementById("details").open=false',
    expected: "grows",
  },
  {
    name: "popover in a page with a height limit",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`),
    height: LIMIT_PX,
    close: CLOSE_POPOVER,
    expected: "scrolls",
  },
  {
    name: "popover in a page that does not run",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div>`),
    staticPage: true,
    close: "",
    expected: "scrolls",
  },
  {
    name: "popover that opens on hover",
    html: reportPage(
      `<button id="open" onmouseenter="box.showPopover()" onmouseleave="box.hidePopover()">Open</button><div id="box" popover>${OPTIONS}</div>`,
    ),
    hover: true,
    close: CLOSE_POPOVER,
    expected: "same height",
  },
  {
    name: "small popover",
    html: reportPage(`${OPEN_POPOVER}<div id="box" popover>One line</div>`),
    close: CLOSE_POPOVER,
    expected: "same height",
  },
  {
    name: "short list with its own height limit in a tall page",
    html: reportPage(
      `${OPEN_POPOVER}<div id="box" popover>${OPTIONS}</div><div style="height:600px"></div>`,
      "#box{max-height:300px}",
    ),
    close: CLOSE_POPOVER,
    expected: "same height",
  },
];

interface Result {
  browser: string;
  name: string;
  expected: Case["expected"];
  passed: boolean;
  closed?: number;
  opened?: number;
  closedAgain?: number;
  visible?: number;
  reachable?: number;
  heights?: number[];
  error?: string;
}

function visibleOptions(frame: Frame): Promise<number[]> {
  return frame.evaluate(() =>
    [...document.querySelectorAll(".option")].flatMap((element, index) => {
      const box = element.getBoundingClientRect();
      const inside = box.height > 0 && box.top >= -1 && box.bottom <= innerHeight + 1;
      const hit = inside && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return hit === element ? [index] : [];
    }),
  );
}

function stableHeight(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((done) => {
        let last = -1;
        let frames = 0;
        const step = () => {
          const height = document.querySelector("iframe.chat-visual-frame")?.getBoundingClientRect().height ?? 0;
          frames = height === last ? frames + 1 : 0;
          last = height;
          if (frames >= 20) done(Math.round(height));
          else requestAnimationFrame(step);
        };
        step();
      }),
  );
}

async function openPage(page: Page, entry: Case): Promise<void> {
  await page.goto(PAGE_URL);
  await page.evaluate((shown) => window.showChatVisual(shown), {
    html: entry.html,
    height: entry.height,
    runs: entry.staticPage !== true,
  });
  await page.frameLocator("iframe.chat-visual-frame").locator("#open").waitFor();
}

async function runCase(context: BrowserContext, browser: string, entry: Case): Promise<Result> {
  const page = await context.newPage();
  try {
    await openPage(page, entry);
    const frameLocator = page.frameLocator("iframe.chat-visual-frame");
    const closed = await stableHeight(page);
    await page.evaluate(() => {
      const heights: number[] = [];
      window.pageFrameHeights = heights;
      const frame = document.querySelector("iframe.chat-visual-frame");
      if (frame) new ResizeObserver(() => heights.push(frame.getBoundingClientRect().height)).observe(frame);
    });
    const button = frameLocator.locator("#open");
    if (entry.hover) await button.hover();
    else await button.click();
    await frameLocator.locator("#box").waitFor();
    const opened = await stableHeight(page);
    const element = await page.locator("iframe.chat-visual-frame").elementHandle();
    const frame = await element?.contentFrame();
    assert.ok(frame, "The page has a frame.");
    const visible = await visibleOptions(frame);
    const reached = new Set(visible);
    await page.screenshot({ path: join(OUT, `${browser}-${entry.name.replaceAll(" ", "-")}.png`) });
    if (entry.expected === "scrolls") {
      const box = await frameLocator.locator("#box").boundingBox();
      const outer = await page.locator("iframe.chat-visual-frame").boundingBox();
      assert.ok(box && outer, "The popover shows.");
      await page.mouse.move(box.x + box.width / 2, outer.y + outer.height / 2);
      for (let step = 0; step < 40 && reached.size < OPTION_COUNT; step++) {
        await page.mouse.wheel(0, 20);
        await stableHeight(page);
        for (const index of await visibleOptions(frame)) reached.add(index);
      }
    }
    const heights = await page.evaluate(() => (window.pageFrameHeights ?? []).map(Math.round));
    if (entry.close) await frame.evaluate(entry.close);
    if (entry.key) {
      await page.keyboard.press(entry.key);
      await frameLocator.locator("#next").waitFor();
      await frameLocator.locator("#next").waitFor({ state: "hidden" });
    }
    if (entry.addedPx) await frameLocator.locator("#box").waitFor({ state: "hidden" });
    const closedAgain = await stableHeight(page);
    const rest = closed + (entry.addedPx ?? 0);
    const passed = {
      grows: opened > closed && visible.length === OPTION_COUNT && new Set(heights).size <= 2 && closedAgain === rest,
      scrolls: reached.size === OPTION_COUNT && opened <= LIMIT_PX,
      "same height": opened === closed && closedAgain === closed && new Set(heights).size === 1,
    }[entry.expected];
    return {
      browser,
      name: entry.name,
      expected: entry.expected,
      passed,
      closed,
      opened,
      closedAgain,
      visible: visible.length,
      reachable: reached.size,
      heights,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { browser, name: entry.name, expected: entry.expected, passed: false, error: message };
  } finally {
    await page.close();
  }
}

async function bundlePage(): Promise<string> {
  const workspace = await mkdtemp(join(tmpdir(), "openbot-chat-visual-"));
  try {
    await build({
      configFile: false,
      root: PROJECT_ROOT,
      logLevel: "warn",
      plugins: [solidPlugin({ performanceTracks: false })],
      resolve: { dedupe: ["solid-js", "@solidjs/web"] },
      build: {
        outDir: workspace,
        emptyOutDir: false,
        minify: false,
        cssCodeSplit: false,
        lib: {
          entry: join(PROJECT_ROOT, "src/renderer/stories/chat-visual-popover-e2e-page.tsx"),
          formats: ["iife"],
          name: "OpenBotChatVisualPopoverPage",
          fileName: () => "page.js",
          cssFileName: "page",
        },
      },
    });
    const script = (await readFile(join(workspace, "page.js"), "utf8")).replaceAll("</script", "<\\/script");
    const style = await readFile(join(workspace, "page.css"), "utf8");
    return `<!doctype html><html><head><meta charset="utf-8"><style>${style}</style></head><body><script>${script}</script></body></html>`;
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}

async function runBrowser(name: string, type: BrowserType, body: string): Promise<Result[]> {
  const browser = await type.launch();
  const results: Result[] = [];
  try {
    const context = await browser.newContext({ viewport: { width: 760, height: 900 } });
    await context.route(PAGE_URL, (route) => route.fulfill({ contentType: "text/html", body }));
    const queue = [...CASES];
    await Promise.all(
      Array.from({ length: PARALLEL_PAGES }, async () => {
        for (let entry = queue.shift(); entry; entry = queue.shift()) results.push(await runCase(context, name, entry));
      }),
    );
  } finally {
    await browser.close();
  }
  return results;
}

await mkdir(OUT, { recursive: true });
const pageBody = await bundlePage();
const browsers: [string, BrowserType][] = [["chromium", chromium]];
if (process.argv.includes("--firefox")) browsers.push(["firefox", firefox]);
const results = (await Promise.all(browsers.map(([name, type]) => runBrowser(name, type, pageBody)))).flat();
const passed = results.every((result) => result.passed);
await writeFile(join(OUT, "report.json"), `${JSON.stringify({ passed, results }, null, 2)}\n`);
for (const result of results.filter((entry) => !entry.passed)) process.stderr.write(`FAIL ${JSON.stringify(result)}\n`);
process.stdout.write(
  `${results.filter((entry) => entry.passed).length}/${results.length} cases passed. Report: ${join(OUT, "report.json")}\n`,
);
if (!passed) process.exitCode = 1;

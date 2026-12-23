import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { isDynamicRecord, isString } from "@openbot/contracts/runtime-values";
import {
  CLIENT_BROWSER_CAPABILITY,
  CLIENT_BROWSER_ROUTES,
  type ClientBrowserCommand,
  type ClientBrowserTarget,
  decodeClientBrowserCommand,
  decodeClientBrowserPresence,
} from "@openbot/contracts/team-protocol/client-browser-v1";
import { chromium, type Worker } from "playwright-core";

const NAME = "browser-extension-exact-text-e2e";
const OUT = resolve(import.meta.dirname, `../.openbot-build/${NAME}`);
const EXTENSION = resolve(OUT, "extension");
const SOURCE = resolve(import.meta.dirname, "../apps/browser-extension/src");
rmSync(OUT, { recursive: true, force: true });
mkdirSync(EXTENSION, { recursive: true });

const workerEntry = resolve(OUT, "worker.ts");
writeFileSync(
  workerEntry,
  `import { runCommand } from ${JSON.stringify(resolve(SOURCE, "client-browser-executor.ts"))};
import { startClientBrowser } from ${JSON.stringify(resolve(SOURCE, "client-browser-worker.ts"))};
startClientBrowser({
  panelOpen: () => true,
  panelWindows: () => [],
  ensureOffscreen: async () => undefined,
  closeOffscreenIfIdle: async () => undefined,
});
Object.assign(globalThis, {
  run: (command) =>
    runCommand(command, {
      groupId: null,
      allow: async () => undefined,
      addToGroup: async () => undefined,
      watchDownloads: async (_url, _allowed, action) => ({ value: await action(), downloads: [] }),
      labels: { working: "Exact test", takeOver: "Take over", userControl: "You control this page", done: "Done" },
    }).then((result) => ({ ok: true, text: result.text }), (error) => ({ ok: false, text: error.message })),
});
`,
);
const linkEntry = resolve(OUT, "link.ts");
writeFileSync(
  linkEntry,
  `import { createClientBrowserLink } from ${JSON.stringify(resolve(SOURCE, "client-browser-link.ts"))};
createClientBrowserLink({
  capabilities: [${JSON.stringify(CLIENT_BROWSER_CAPABILITY)}],
  request: async (_method, route, _decode, body) => {
    const posted = document.createElement("pre");
    posted.textContent = JSON.stringify({ route, body });
    document.body.append(posted);
  },
});
`,
);
for (const [entry, naming] of [
  [workerEntry, "background.js"],
  [linkEntry, "link.js"],
] as const) {
  const built = await Bun.build({
    entrypoints: [entry],
    outdir: EXTENSION,
    naming,
    target: "browser",
    conditions: ["browser"],
    define: { "import.meta.env": "{}" },
  });
  assert.ok(built.success, built.logs.map(String).join("\n"));
}
writeFileSync(resolve(EXTENSION, "link.html"), '<!doctype html><script type="module" src="link.js"></script>');
writeFileSync(
  resolve(EXTENSION, "manifest.json"),
  JSON.stringify({
    manifest_version: 3,
    name: "OpenBot exact text test",
    version: "1.0.0",
    permissions: ["debugger", "tabs", "tabGroups", "storage", "downloads", "notifications"],
    action: {},
    background: { service_worker: "background.js", type: "module" },
  }),
);

const LABELS = `<h1>Email</h1><h2>Country</h2><label for="work">Email at work</label><input id="work"><label for="mail">Email</label><input id="mail">
<label>Country code <select><option>+1</option><option>+55</option></select></label><label for="land">Country</label><select id="land"><option>Canada</option><option>Brazil</option></select>`;
const LONG = `<button onclick="hit('long')">帮我分析监控数据</button>`;
const exact = { text: "监控", exact: true } as const;
interface Case {
  body: string;
  target: ClientBrowserTarget;
  hits: string[];
}
const cases: Record<string, Case> = {
  roleTab: { body: `${LONG}<div role="tab" onclick="hit('tab')">监控</div>`, target: exact, hits: ["tab"] },
  plainTab: { body: `${LONG}<div onclick="hit('tab')">监控</div>`, target: exact, hits: ["tab"] },
  plainTabAfterTitle: {
    body: `<h1 onclick="hit('title')">监控</h1>${LONG}<div style="cursor:pointer" onclick="hit('tab')">监控</div>`,
    target: exact,
    hits: ["tab"],
  },
  inlineBadge: {
    body: `${LONG}<div role="tab" onclick="hit('tab')">监控 <b>3</b></div>`,
    target: exact,
    hits: [],
  },
  separateBadge: {
    body: `${LONG}<div role="tab" style="display:flex" onclick="hit('tab')"><span>监控</span><b>3</b></div>`,
    target: exact,
    hits: ["tab"],
  },
  highlightedWord: {
    body: `<button onclick="hit('long')">帮我分析<b>监控</b>数据</button>`,
    target: exact,
    hits: [],
  },
  noExact: { body: LONG, target: exact, hits: [] },
  hiddenExact: { body: `${LONG}<div role="tab" style="display:none">监控</div>`, target: exact, hits: [] },
  cardTitle: {
    body: `<a href="#card" onclick="hit('card')"><h3>Weekly Report</h3><p>All numbers of the week</p></a>`,
    target: { text: "weekly  report", exact: true },
    hits: ["card"],
  },
  labelledIcon: {
    body: `<button onclick="hit('all')">Close all</button><button aria-label="Close" onclick="hit('close')">×</button>`,
    target: { text: "Close", exact: true },
    hits: ["close"],
  },
  shownTextOfLabelled: {
    body: `<button aria-label="Save this draft now" onclick="hit('save')">Save</button>`,
    target: { text: "Save", exact: true },
    hits: ["save"],
  },
  partialWithoutExact: { body: LONG, target: { text: "监控" }, hits: ["long"] },
};
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch: (request) =>
    new Response(
      `<!doctype html><meta charset="utf-8"><script>window.hits = []; window.hit = (name) => hits.push(name);</script>${
        cases[new URL(request.url).pathname.slice(1)]?.body ??
        (request.url.endsWith("/labels") ? LABELS : null) ??
        `<input aria-label="Search all" id="all"><input aria-label="Search" id="one">`
      }`,
      { headers: { "content-type": "text/html" } },
    ),
});

const context = await chromium.launchPersistentContext(resolve(tmpdir(), `${NAME}-${crypto.randomUUID()}`), {
  channel: "chromium",
  headless: true,
  args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
});
const results: { name: string; answer: string; hits: unknown; passed: boolean }[] = [];
try {
  const worker: Worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  const open = async (name: string) => {
    const page = await context.newPage();
    const url = `http://127.0.0.1:${server.port}/${name}`;
    await page.goto(url);
    const tabId = await worker.evaluate<unknown>(
      `chrome.tabs.query({ url: ${JSON.stringify(url)} }).then(([tab]) => String(tab?.id))`,
    );
    assert.ok(isString(tabId));
    return { page, tabId };
  };
  const run = async (command: ClientBrowserCommand) => {
    const answer = await worker.evaluate<unknown>(
      `globalThis.run(${JSON.stringify(decodeClientBrowserCommand(JSON.parse(JSON.stringify(command))))})`,
    );
    assert.ok(isDynamicRecord(answer) && isString(answer.text));
    return { ok: answer.ok === true, text: answer.text };
  };
  for (const [name, { target, hits }] of Object.entries(cases)) {
    const { page, tabId } = await open(name);
    const answer = await run({ kind: "click", tabId, target });
    const got = await page.evaluate<unknown>("window.hits");
    const passed =
      JSON.stringify(got) === JSON.stringify(hits) &&
      answer.ok === hits.length > 0 &&
      (answer.ok || answer.text.startsWith("No element has exactly the text"));
    results.push({ name, answer: answer.text, hits: got, passed });
    await page.close();
  }
  const { page, tabId } = await open("fields");
  const typed = await run({
    kind: "type",
    tabId,
    target: { text: "Search", exact: true },
    text: "eggs",
    submit: false,
  });
  const values = await page.evaluate<unknown>("[...document.querySelectorAll('input')].map((field) => field.value)");
  results.push({
    name: "typeIntoExactField",
    answer: typed.text,
    hits: values,
    passed: typed.ok && JSON.stringify(values) === JSON.stringify(["", "eggs"]),
  });

  const labels = await open("labels");
  const typedByLabel = await run({
    kind: "type",
    tabId: labels.tabId,
    target: { text: "Email", exact: true },
    text: "ana@example.com",
    submit: false,
  });
  const chosen = await run({
    kind: "select",
    tabId: labels.tabId,
    target: { text: "Country", exact: true },
    values: ["Brazil"],
  });
  const missingDropdown = await run({
    kind: "select",
    tabId: labels.tabId,
    target: { text: "Count", exact: true },
    values: ["Brazil"],
  });
  const form = await labels.page.evaluate<unknown>(
    "[...document.querySelectorAll('input, select')].map((field) => field.value)",
  );
  results.push({
    name: "typeAndSelectByExactLabel",
    answer: [typedByLabel, chosen, missingDropdown].map((answer) => answer.text).join(" | "),
    hits: form,
    passed:
      typedByLabel.ok &&
      chosen.ok &&
      !missingDropdown.ok &&
      JSON.stringify(form) === JSON.stringify(["", "ana@example.com", "+1", "Brazil"]),
  });

  const link = await context.newPage();
  await link.goto(new URL("link.html", worker.url()).href);
  const posted = JSON.parse(await link.locator("pre").first().innerText());
  assert.ok(isDynamicRecord(posted));
  const presence = decodeClientBrowserPresence(posted.body);
  results.push({
    name: "presenceAnnouncesExactText",
    answer: String(posted.route),
    hits: presence.commands ?? null,
    passed: posted.route === CLIENT_BROWSER_ROUTES.presence && presence.commands?.includes("exact_text") === true,
  });
} finally {
  writeFileSync(resolve(OUT, "report.json"), `${JSON.stringify(results, null, 2)}\n`);
  await context.close();
  await server.stop(true);
}
for (const result of results)
  process.stdout.write(
    `${result.passed ? "ok" : "FAILED"} ${result.name}: ${result.answer} ${JSON.stringify(result.hits)}\n`,
  );
assert.equal(results.length, Object.keys(cases).length + 3);
assert.ok(
  results.every((result) => result.passed),
  "An exact text case failed.",
);
process.stdout.write(`${NAME}: passed. Report: ${resolve(OUT, "report.json")}\n`);
process.exit(0);

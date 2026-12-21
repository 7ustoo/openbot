import assert from "node:assert/strict";
import { createServer, type Server, type ServerResponse } from "node:http";
import { join } from "node:path";
import { redactText } from "@openbot/logging";
import { app, BrowserWindow, type WebContents, webContents } from "electron";
import { z } from "zod";
import { BrowserHost } from "../src/backend/browser-host";
import { runCauseEffect } from "../src/backend/effect-boundary";
import type { DynamicToolCallParams } from "../src/backend/protocol";
import {
  argument,
  destroyFixture,
  fixturePaths,
  launchFixture,
  listenOnLoopback,
  writeFixtureReport,
} from "./browser-electron-fixture";
import { waitForPresentedFrame } from "./browser-smoke-frames";

const { fixtureRoot, reportPath } = fixturePaths();
const runId = argument("run-id");

const SCRIPT_AGENT = { agentId: "script-agent", threadId: "script-thread" };
const SIGN_IN_AGENT = { agentId: "sign-in-agent", threadId: "sign-in-thread" };
const PAGE_PARTS = 3000;
const PART = `<script>window.__parts = (window.__parts ?? 0) + 1;</script><p>${"x".repeat(4000)}</p>\n`;
const CACHED_PAGE = `<!doctype html><title>Cached</title>${PART.repeat(PAGE_PARTS)}<script>window.__end = true;</script>`;
const WORKER = `self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open("offline").then((cache) => cache.addAll(["cached.html"])));
});
self.addEventListener("activate", (event) => event.waitUntil(clients.claim()));
self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});`;
const FILL_LIMIT_MS = 5000;

interface OfflineLoad {
  path: string;
  parts: number;
  finished: boolean;
  mainFrameFailures: number[];
  purgedAfterLoad: boolean;
}

const cases: string[] = [];
const observed: {
  linkLoad?: OfflineLoad;
  agentLoad?: OfflineLoad;
  fillDuringSlowLoad?: { agentScriptedOrigin: boolean; elapsedMs: number; cachesAfterFill: number };
} = {};
let browser: BrowserHost | undefined;
let window: BrowserWindow | undefined;
let currentPhase = "entry";
let callSequence = 0;
const heldResponses: ServerResponse[] = [];

void launchFixture(fixtureRoot, main);

function params(
  owner: { agentId: string; threadId: string },
  tool: string,
  args: DynamicToolCallParams["arguments"],
): DynamicToolCallParams {
  return {
    namespace: "openbot_browser",
    tool,
    arguments: args,
    ownerAgentId: owner.agentId,
    threadId: owner.threadId,
    turnId: `${owner.threadId}-turn`,
    callId: `script-mark-offline-${++callSequence}`,
  };
}

function siteServer(): Server {
  return createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    if (path === "/app/sw.js") {
      response.writeHead(200, { "content-type": "text/javascript" });
      response.end(WORKER);
      return;
    }
    response.setHeader("content-type", "text/html; charset=utf-8");
    if (path === "/app/") {
      response.end(
        `<!doctype html><a id="cached" href="cached.html">Cached</a><script>navigator.serviceWorker.register("sw.js");</script>`,
      );
      return;
    }
    if (path === "/app/cached.html") {
      response.end(CACHED_PAGE);
      return;
    }
    if (path === "/app/slow") {
      response.write(`<!doctype html><title>Slow</title><p>Loading</p>${" ".repeat(4096)}`);
      heldResponses.push(response);
      return;
    }
    if (path === "/login") {
      response.end(
        `<!doctype html><form><label>Password<input id="password" type="password" autocomplete="current-password"></label><button id="submit">Sign in</button></form>`,
      );
      return;
    }
    response.statusCode = 404;
    response.end("Not found");
  });
}

async function startSite() {
  const server = siteServer();
  const port = await listenOnLoopback(server);
  return { server, origin: `http://127.0.0.1:${port}` };
}

function stopSite(server: Server): Promise<void> {
  const closed = new Promise<void>((resolve) => server.close(() => resolve()));
  server.closeAllConnections();
  return closed;
}

async function waitFor(check: () => Promise<boolean>, timeoutMs: number, failure: string): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(failure);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

function stoppedLoading(contents: WebContents): Promise<void> {
  return new Promise((resolve) => {
    if (!contents.isLoading()) resolve();
    else contents.once("did-stop-loading", () => resolve());
  });
}

function nextCommit(contents: WebContents): Promise<void> {
  return new Promise((resolve) => contents.once("did-navigate", () => resolve()));
}

async function pageValue<T>(contents: WebContents, expression: string, schema: z.ZodType<T>): Promise<T> {
  return schema.parse(await contents.executeJavaScript(expression));
}

const workerReady = (contents: WebContents) =>
  pageValue(
    contents,
    `(async () => navigator.serviceWorker.controller !== null && (await caches.keys()).length > 0)()`,
    z.boolean(),
  );

const storageGone = (contents: WebContents) =>
  pageValue(
    contents,
    `(async () => (await caches.keys()).length === 0 && (await navigator.serviceWorker.getRegistrations()).length === 0)()`,
    z.boolean(),
  );

async function main(): Promise<void> {
  try {
    await app.whenReady();
    currentPhase = "electron-ready";
    window = new BrowserWindow({
      width: 1024,
      height: 768,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
    });
    await window.loadURL("about:blank");
    browser = new BrowserHost(window, join(fixtureRoot, "downloads"), join(fixtureRoot, "tabs.json"));
    const host = browser;
    await runCauseEffect(host.setVisible({ visible: true, bounds: { x: 0, y: 0, width: 1024, height: 768 } }));

    const open = async (owner: typeof SCRIPT_AGENT, url: string) => {
      const tab = await runCauseEffect(host.open(url, owner.threadId, owner.agentId));
      const contents = webContents.getAllWebContents().find((entry) => entry.getURL() === tab.url);
      assert(contents, `Missing the fixture page ${url}.`);
      await waitForPresentedFrame(contents);
      return { tab, contents };
    };
    const runAgentScript = (tabId: string) =>
      runCauseEffect(host.handleDynamicTool(params(SCRIPT_AGENT, "evaluate", { tabId, expression: "document.title" })));

    const offlineLoad = async (navigate: (tabId: string, origin: string, contents: WebContents) => Promise<void>) => {
      const site = await startSite();
      const { tab, contents } = await open(SCRIPT_AGENT, `${site.origin}/app/`);
      await waitFor(() => workerReady(contents), 15_000, "The service worker did not save the page.");
      await runAgentScript(tab.id);
      await stopSite(site.server);
      const mainFrameFailures: number[] = [];
      contents.on("did-fail-load", (_event, code, _description, _url, isMainFrame) => {
        if (isMainFrame) mainFrameFailures.push(code);
      });
      await navigate(tab.id, site.origin, contents);
      await stoppedLoading(contents);
      const [path, parts, finished] = await pageValue(
        contents,
        "[location.pathname, window.__parts ?? 0, window.__end === true]",
        z.tuple([z.string(), z.number(), z.boolean()]),
      );
      let purgedAfterLoad = true;
      await waitFor(() => storageGone(contents), 15_000, "OpenBot did not clear the site after the load.").catch(() => {
        purgedAfterLoad = false;
      });
      return { path, parts, finished, mainFrameFailures, purgedAfterLoad };
    };
    const assertOfflineLoad = (load: OfflineLoad, how: string) => {
      assert.equal(load.path, "/app/cached.html", `The ${how} did not reach the saved page.`);
      assert.deepEqual(load.mainFrameFailures, [], `The ${how} of the saved page failed.`);
      assert.equal(load.parts, PAGE_PARTS, `The ${how} stopped part way through the saved page.`);
      assert.equal(load.finished, true, `The ${how} did not run the last script of the saved page.`);
      assert.equal(load.purgedAfterLoad, true, `OpenBot kept the scripted site's storage after the ${how}.`);
    };

    currentPhase = "offline-link";
    const linkLoad = await offlineLoad(async (_tabId, _origin, contents) => {
      const committed = nextCommit(contents);
      await contents.executeJavaScript(`document.getElementById("cached").click()`);
      await committed;
    });
    observed.linkLoad = linkLoad;
    assertOfflineLoad(linkLoad, "link click");
    cases.push("offline-link-after-agent-script-loads-fully-then-purges");

    currentPhase = "offline-agent-load";
    const agentLoad = await offlineLoad(async (tabId, origin) => {
      await runCauseEffect(host.loadUrl(tabId, `${origin}/app/cached.html`));
    });
    observed.agentLoad = agentLoad;
    assertOfflineLoad(agentLoad, "agent load");
    cases.push("offline-agent-load-after-agent-script-loads-fully-then-purges");

    currentPhase = "fill-during-slow-load";
    const site = await startSite();
    const scripted = await open(SCRIPT_AGENT, `${site.origin}/app/`);
    await waitFor(() => workerReady(scripted.contents), 15_000, "The service worker did not save the page.");
    const signIn = await open(SIGN_IN_AGENT, `${site.origin}/login`);
    await runAgentScript(scripted.tab.id);
    const slowCommit = nextCommit(scripted.contents);
    const slowLoad = runCauseEffect(host.loadUrl(scripted.tab.id, `${site.origin}/app/slow`)).catch(() => undefined);
    await slowCommit;
    assert.equal(scripted.contents.isLoading(), true, "The slow page stopped loading before the fill.");
    await runCauseEffect(
      host.handleDynamicTool(params(SIGN_IN_AGENT, "navigate", { tabId: signIn.tab.id, direction: "reload" })),
    );
    const started = Date.now();
    const prepared = await runCauseEffect(
      host.prepareSecret(
        params(SIGN_IN_AGENT, "submit_secret", {
          tabId: signIn.tab.id,
          method: "password",
          targets: [{ kind: "css", selector: "#password" }],
          submission: "click",
          submitTarget: { kind: "css", selector: "#submit" },
        }),
      ),
    );
    const elapsedMs = Date.now() - started;
    prepared.cancel();
    const cachesAfterFill = await pageValue(signIn.contents, "caches.keys().then((keys) => keys.length)", z.number());
    observed.fillDuringSlowLoad = { agentScriptedOrigin: prepared.agentScriptedOrigin, elapsedMs, cachesAfterFill };
    assert.equal(scripted.contents.isLoading(), true, "The slow page stopped loading during the fill check.");
    assert.equal(prepared.agentScriptedOrigin, false, "The fill stayed blocked after the scripted page left.");
    assert.equal(cachesAfterFill, 0, "The fill went ahead before OpenBot cleared the scripted site's Cache Storage.");
    assert(elapsedMs < FILL_LIMIT_MS, `The fill waited ${elapsedMs} ms for another page of the site to load.`);
    cases.push("fill-clears-scripted-site-at-once-while-another-page-loads");
    for (const response of heldResponses.splice(0)) response.end("<p>Done</p>");
    await slowLoad;
    await stopSite(site.server);

    await writeFixtureReport(reportPath, {
      status: "passed",
      runId,
      sourceSha: argument("source-sha"),
      harnessRuntime: argument("harness-runtime"),
      bunVersion: argument("bun-version"),
      electron: process.versions.electron,
      platform: process.platform,
      cases,
      observed,
      limits: { pageParts: PAGE_PARTS, fillLimitMs: FILL_LIMIT_MS },
      scope:
        "Owned native process and temporary profile. Loopback HTTP fixture sites with a service worker that saves a large page and serves it when the site is stopped. BrowserHost open, evaluate, loadUrl, navigate and prepareSecret. No network and no provider calls.",
    });
  } catch (error) {
    await writeFixtureReport(reportPath, {
      status: "failed",
      runId,
      sourceSha: argument("source-sha"),
      phase: currentPhase,
      cases,
      observed,
      reason: redactText(String(error)),
    });
    process.exitCode = 1;
  } finally {
    for (const response of heldResponses.splice(0)) response.destroy();
    await destroyFixture(browser, window);
    app.exit(Number(process.exitCode ?? 0));
  }
}

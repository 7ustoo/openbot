import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join } from "node:path";
import type { BrowserTab } from "@openbot/contracts/ipc";
import { type DynamicRecord, isDynamicRecord } from "@openbot/contracts/runtime-values";
import { redactText } from "@openbot/logging";
import { Effect } from "effect";
import { app, type BrowserWindow, type WebContents, webContents } from "electron";
import { BrowserHost } from "../src/backend/browser-host";
import { runCauseEffect } from "../src/backend/effect-boundary";
import type { DynamicToolCallParams, DynamicToolResult } from "../src/backend/protocol";
import {
  argument,
  destroyFixture,
  fixturePaths,
  fixtureProgress,
  hiddenFixtureWindow,
  launchFixture,
  listenOnLoopback,
  writeFixtureReport,
} from "./browser-electron-fixture";
import { parseBrowserToolText } from "./browser-snapshot-text";

const { fixtureRoot, reportPath } = fixturePaths();
const runId = argument("run-id");
const THREAD_ID = "fixture-thread";
const MARK = "hidden-by-page:true";
const DONE_TEXT = "This meeting is scheduled";
const START_TITLE = "Book a meeting";

type Hide = "none" | "aria" | "inert";

interface PageSetup {
  hide: Hide;
  announcer: boolean;
  header: boolean;
  modal: boolean;
  dialog: boolean;
  transparent: boolean;
  carousel: boolean;
  overlay: boolean;
  frame: boolean;
  ariaModalDialog: boolean;
}

function page(setup: PageSetup): string {
  return `<!doctype html><meta charset="utf-8"><title>${START_TITLE}</title>
<body>${setup.header ? "<header><p>Acme scheduling</p></header>" : ""}<div id="root"><main id="main"><h1>Pick a time</h1><button id="go">Confirm booking</button></main></div>
<script>
window.calendarClicks = 0;
document.getElementById('go').addEventListener('click', () => {
  history.pushState({}, '', '/booking/abc');
  document.title = 'Booking Confirmed';
  const main = document.getElementById('main');
  main.innerHTML = '<h2>${DONE_TEXT}</h2><p>We sent an email with a calendar invitation and the meeting details to every attendee.</p><button id="calendar">Add to calendar</button><input id="email" aria-label="Email">${setup.transparent ? '<button style="opacity:0">Hidden menu</button>' : ""}';
  document.getElementById('calendar').addEventListener('click', () => { window.calendarClicks += 1; });
  const root = document.getElementById('root');
  if (${JSON.stringify(setup.hide)} === 'aria') root.setAttribute('aria-hidden', 'true');
  if (${JSON.stringify(setup.hide)} === 'inert') root.setAttribute('inert', '');
  if (${setup.modal}) {
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.style.cssText = 'position:fixed;inset:0;background:rgba(255,255,255,.9);padding:40px';
    dialog.textContent = 'Processing';
    document.body.appendChild(dialog);
  }
  if (${setup.dialog}) {
    const notice = document.createElement('dialog');
    notice.textContent = 'Cookies keep you signed in';
    document.body.appendChild(notice);
    notice.show();
  }
  if (${setup.overlay}) {
    const sheet = document.createElement('div');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:120px;background:#eee';
    sheet.innerHTML = '<p>Cookie choices</p><button>Cancel</button>';
    document.body.appendChild(sheet);
  }
  if (${setup.frame}) {
    const frame = document.createElement('iframe');
    frame.srcdoc = '<button>Chat with us</button>';
    document.body.appendChild(frame);
  }
  if (${setup.ariaModalDialog}) {
    const signIn = document.createElement('dialog');
    signIn.setAttribute('aria-modal', 'true');
    signIn.textContent = 'Sign in to continue';
    document.body.appendChild(signIn);
    signIn.show();
  }
  if (${setup.carousel}) {
    const slide = document.createElement('div');
    slide.setAttribute('aria-hidden', 'true');
    slide.style.cssText = 'position:absolute;left:-3000px;top:0';
    slide.innerHTML = '<p>Slide three text</p><button>Hidden slide button</button>';
    document.body.appendChild(slide);
  }
  if (${setup.announcer}) {
    const host = document.createElement('next-route-announcer');
    const shadow = host.attachShadow({ mode: 'open' });
    const region = document.createElement('div');
    region.setAttribute('aria-live', 'assertive');
    region.setAttribute('role', 'alert');
    region.style.cssText = 'position:absolute;border:0;height:1px;margin:-1px;padding:0;width:1px;clip:rect(0 0 0 0);overflow:hidden;white-space:nowrap';
    region.textContent = document.title;
    shadow.appendChild(region);
    document.body.appendChild(host);
  }
});
</script></body>`;
}

function setupFrom(url: URL): PageSetup {
  const hide = url.searchParams.get("hide");
  return {
    hide: hide === "aria" || hide === "inert" ? hide : "none",
    announcer: url.searchParams.get("announcer") === "1",
    header: url.searchParams.get("header") === "1",
    modal: url.searchParams.get("modal") === "1",
    dialog: url.searchParams.get("dialog") === "1",
    transparent: url.searchParams.get("transparent") === "1",
    carousel: url.searchParams.get("carousel") === "1",
    overlay: url.searchParams.get("overlay") === "1",
    frame: url.searchParams.get("frame") === "1",
    ariaModalDialog: url.searchParams.get("ariamodal") === "1",
  };
}

function site(request: IncomingMessage, response: ServerResponse): void {
  const url = new URL(request.url ?? "/", "http://fixture");
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  response.end(page(setupFrom(url)));
}

const { cases, phase, recordCases, currentPhase } = fixtureProgress(runId);
let browser: BrowserHost | undefined;
let window: BrowserWindow | undefined;
let sequence = 0;
const server = createServer(site);
const snapshots: Record<string, DynamicRecord> = {};

void launchFixture(fixtureRoot, main);

async function main(): Promise<void> {
  phase("entry-start");
  try {
    const origin = `http://127.0.0.1:${await listenOnLoopback(server)}`;
    await app.whenReady();
    phase("electron-ready");
    window = hiddenFixtureWindow(1000, 700);
    browser = new BrowserHost(window, join(fixtureRoot, "downloads"), join(fixtureRoot, "tabs.json"));
    const host = browser;

    const call = (tool: string, args: DynamicToolCallParams["arguments"]): Promise<DynamicToolResult> =>
      Effect.runPromise(
        host.handleDynamicTool({
          namespace: "openbot_browser",
          tool,
          arguments: args,
          ownerAgentId: "fixture-agent",
          threadId: THREAD_ID,
          turnId: "fixture-turn",
          callId: `hidden-root-${++sequence}`,
        } satisfies DynamicToolCallParams),
      );
    const text = (result: DynamicToolResult): string => {
      const item = result.contentItems.find((content) => content.type === "inputText");
      assert(item?.type === "inputText", "Missing tool result text.");
      return item.text;
    };
    const loaded = (tabId: string) =>
      new Promise<void>((resolve) => {
        const done = (tab: BrowserTab | undefined) => tab !== undefined && !tab.loading && tab.title === START_TITLE;
        if (done(host.listTabs().find((tab) => tab.id === tabId))) {
          resolve();
          return;
        }
        const stop = host.onChanged(() => {
          if (!done(host.listTabs().find((tab) => tab.id === tabId))) return;
          stop();
          resolve();
        });
      });
    const navigatedPage = async (query: string) => {
      const url = `${origin}/?${query}`;
      const tab = await runCauseEffect(host.open(url, THREAD_ID, "fixture-agent"));
      await loaded(tab.id);
      await runCauseEffect(host.activate(tab.id));
      await runCauseEffect(host.setVisible({ visible: true, bounds: { x: 0, y: 0, width: 1000, height: 700 } }));
      const contents = webContents.getAllWebContents().find((item) => item.getURL() === url);
      assert(contents, `The ${query} contents are missing.`);
      await contents.executeJavaScript("document.getElementById('go').click(); true", true);
      await waitUntil(contents, "location.pathname === '/booking/abc'");
      return { tabId: tab.id, contents };
    };
    const snapshot = async (tabId: string, key: string) => {
      const result = await call("snapshot", { tabId, image: "never" });
      assert.equal(result.success, true, text(result));
      const payload = parseBrowserToolText(text(result));
      assert(isDynamicRecord(payload), "The snapshot is not an object.");
      snapshots[key] = payload;
      const elements = Array.isArray(payload.elements)
        ? payload.elements.flatMap((element) => (isDynamicRecord(element) ? [element] : []))
        : [];
      return { elements, pageText: String(payload.text ?? ""), revision: Number(payload.revision) };
    };
    const named = (elements: DynamicRecord[], name: string) => elements.find((element) => element.name === name);
    const marked = (element: DynamicRecord | undefined) =>
      Array.isArray(element?.states) && element.states.includes(MARK);
    const waitForDone = (tabId: string) => call("wait_for", { tabId, text: DONE_TEXT, timeoutMs: 1500 });
    const clickCalendar = (tabId: string) =>
      call("click", { tabId, target: { kind: "role", role: "button", name: "Add to calendar" } });

    phase("cases");
    const announced = await navigatedPage("hide=aria&announcer=1");
    const announcedSnapshot = await snapshot(announced.tabId, "aria-hidden-root-announcer");
    assert.match(announcedSnapshot.pageText, new RegExp(DONE_TEXT, "u"));
    assert(marked(named(announcedSnapshot.elements, "Add to calendar")), JSON.stringify(announcedSnapshot.elements));
    recordCases("aria-hidden-root-with-announcer-read-and-marked");

    const announcedWait = await waitForDone(announced.tabId);
    assert.equal(announcedWait.success, true, text(announcedWait));
    recordCases("text-wait-finds-aria-hidden-root-text");

    const announcedClick = await clickCalendar(announced.tabId);
    assert.equal(announcedClick.success, true, text(announcedClick));
    await waitUntil(announced.contents, "window.calendarClicks === 1");
    recordCases("role-click-reaches-aria-hidden-root-button");

    const headed = await navigatedPage("hide=aria&header=1");
    const headedSnapshot = await snapshot(headed.tabId, "aria-hidden-root-header");
    assert.match(headedSnapshot.pageText, /Acme scheduling/u);
    assert.match(headedSnapshot.pageText, new RegExp(DONE_TEXT, "u"));
    assert(marked(named(headedSnapshot.elements, "Add to calendar")), JSON.stringify(headedSnapshot.elements));
    recordCases("aria-hidden-root-with-visible-header-read");

    const inert = await navigatedPage("hide=inert&announcer=1");
    const inertSnapshot = await snapshot(inert.tabId, "inert-root-announcer");
    assert.match(inertSnapshot.pageText, new RegExp(DONE_TEXT, "u"));
    assert.equal(named(inertSnapshot.elements, "Add to calendar"), undefined);
    const inertClick = await clickCalendar(inert.tabId);
    assert.equal(inertClick.success, false, text(inertClick));
    assert.equal(await inert.contents.executeJavaScript("window.calendarClicks", true), 0);
    recordCases("inert-root-text-read-controls-not-clickable");

    const modal = await navigatedPage("hide=aria&modal=1");
    const modalSnapshot = await snapshot(modal.tabId, "correct-modal");
    assert.match(modalSnapshot.pageText, /Processing/u);
    assert.doesNotMatch(modalSnapshot.pageText, new RegExp(DONE_TEXT, "u"));
    assert.equal(named(modalSnapshot.elements, "Add to calendar"), undefined);
    const modalWait = await waitForDone(modal.tabId);
    assert.equal(modalWait.success, false, text(modalWait));
    recordCases("correct-modal-keeps-background-out");

    const modalClick = await clickCalendar(modal.tabId);
    assert.equal(modalClick.success, false, text(modalClick));
    assert.equal(await modal.contents.executeJavaScript("window.calendarClicks", true), 0);
    recordCases("correct-modal-blocks-background-role-click");

    const notice = await navigatedPage("hide=aria&announcer=1&dialog=1&transparent=1");
    const noticeSnapshot = await snapshot(notice.tabId, "non-modal-dialog-transparent-control");
    assert.match(noticeSnapshot.pageText, new RegExp(DONE_TEXT, "u"));
    assert(marked(named(noticeSnapshot.elements, "Add to calendar")), JSON.stringify(noticeSnapshot.elements));
    assert.equal(named(noticeSnapshot.elements, "Hidden menu"), undefined);
    recordCases("non-modal-dialog-keeps-fallback-without-transparent-controls");

    const email = named(noticeSnapshot.elements, "Email");
    assert(marked(email), JSON.stringify(noticeSnapshot.elements));
    const typed = await call("type", {
      tabId: notice.tabId,
      target: { kind: "ref", ref: String(email?.ref), revision: noticeSnapshot.revision },
      text: "guest@example.com",
    });
    assert.equal(typed.success, true, text(typed));
    await waitUntil(notice.contents, "document.getElementById('email').value === 'guest@example.com'");
    recordCases("type-uses-marked-field-ref");

    const fadedPage = await navigatedPage("hide=aria&announcer=1");
    const fadedSnapshot = await snapshot(fadedPage.tabId, "marked-ref-turns-transparent");
    const faded = named(fadedSnapshot.elements, "Add to calendar");
    assert(marked(faded), JSON.stringify(fadedSnapshot.elements));
    await fadedPage.contents.executeJavaScript("document.getElementById('calendar').style.opacity = '0'; true", true);
    const fadedClick = await call("click", {
      tabId: fadedPage.tabId,
      target: { kind: "ref", ref: String(faded?.ref), revision: fadedSnapshot.revision },
    });
    assert.equal(fadedClick.success, false, text(fadedClick));
    assert.equal(await fadedPage.contents.executeJavaScript("window.calendarClicks", true), 0);
    recordCases("marked-ref-refuses-transparent-control");

    const sheet = await navigatedPage("hide=aria&announcer=1&overlay=1");
    const sheetSnapshot = await snapshot(sheet.tabId, "hidden-overlay-keeps-background-out");
    assert.equal(named(sheetSnapshot.elements, "Add to calendar"), undefined);
    const sheetWait = await waitForDone(sheet.tabId);
    assert.equal(sheetWait.success, false, text(sheetWait));
    const sheetClick = await clickCalendar(sheet.tabId);
    assert.equal(sheetClick.success, false, text(sheetClick));
    assert.equal(await sheet.contents.executeJavaScript("window.calendarClicks", true), 0);
    recordCases("hidden-overlay-blocks-background-wait-and-role-click");

    const framed = await navigatedPage("hide=aria&announcer=1&frame=1");
    await waitUntil(framed.contents, "!!document.querySelector('iframe')?.contentDocument?.querySelector('button')");
    const framedSnapshot = await snapshot(framed.tabId, "frame-control-keeps-background-out");
    assert.equal(named(framedSnapshot.elements, "Add to calendar"), undefined);
    const framedClick = await clickCalendar(framed.tabId);
    assert.equal(framedClick.success, false, text(framedClick));
    assert.equal(await framed.contents.executeJavaScript("window.calendarClicks", true), 0);
    recordCases("frame-control-blocks-background-role-click");

    const signIn = await navigatedPage("hide=aria&announcer=1&ariamodal=1");
    const signInSnapshot = await snapshot(signIn.tabId, "aria-modal-dialog-keeps-background-out");
    assert.match(signInSnapshot.pageText, /Sign in to continue/u);
    assert.equal(named(signInSnapshot.elements, "Add to calendar"), undefined);
    const signInWait = await waitForDone(signIn.tabId);
    assert.equal(signInWait.success, false, text(signInWait));
    const signInClick = await clickCalendar(signIn.tabId);
    assert.equal(signInClick.success, false, text(signInClick));
    assert.equal(await signIn.contents.executeJavaScript("window.calendarClicks", true), 0);
    recordCases("aria-modal-dialog-blocks-background");

    const carousel = await navigatedPage("hide=none&carousel=1");
    const slideWait = await call("wait_for", { tabId: carousel.tabId, text: "Slide three text", timeoutMs: 1500 });
    assert.equal(slideWait.success, false, text(slideWait));
    const slideClick = await call("click", {
      tabId: carousel.tabId,
      target: { kind: "role", role: "button", name: "Hidden slide button" },
    });
    assert.equal(slideClick.success, false, text(slideClick));
    recordCases("page-with-controls-ignores-hidden-slides");

    const plain = await navigatedPage("hide=none&announcer=1");
    const plainSnapshot = await snapshot(plain.tabId, "plain-page");
    const plainButton = named(plainSnapshot.elements, "Add to calendar");
    assert(plainButton && !marked(plainButton), JSON.stringify(plainSnapshot.elements));
    recordCases("plain-page-not-marked");

    const empty = await navigatedPage("hide=aria");
    const emptySnapshot = await snapshot(empty.tabId, "aria-hidden-root-only");
    const emptyButton = named(emptySnapshot.elements, "Add to calendar");
    assert(emptyButton && !marked(emptyButton), JSON.stringify(emptySnapshot.elements));
    recordCases("empty-page-fallback-unchanged");

    await writeFixtureReport(reportPath, {
      status: "passed",
      runId,
      sourceSha: argument("source-sha"),
      harnessRuntime: argument("harness-runtime"),
      bunVersion: argument("bun-version"),
      electron: process.versions.electron,
      cases,
      snapshots,
      scope:
        "Owned hidden native process, temporary profile, and loopback pages. BrowserHost tool calls only. No provider calls.",
    });
  } catch (error) {
    await writeFixtureReport(reportPath, {
      status: "failed",
      runId,
      sourceSha: argument("source-sha"),
      phase: currentPhase(),
      cases,
      snapshots,
      reason: redactText(String(error)),
    });
    process.exitCode = 1;
  } finally {
    phase("native-cleanup");
    await destroyFixture(browser, window);
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    app.exit(Number(process.exitCode ?? 0));
  }
}

async function waitUntil(contents: WebContents, expression: string): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (!(await contents.executeJavaScript(expression, true))) {
    if (Date.now() > deadline) throw new Error(`State did not change in phase ${currentPhase()}.`);
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

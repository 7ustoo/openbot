import { randomUUID } from "node:crypto";
import type { ChatWindowTarget } from "@openbot/contracts/ipc";
import type { DynamicRecord } from "@openbot/contracts/runtime-values";
import { sourceText } from "@openbot/i18n/source";
import { containsSecret, createOpenBotLogger, redactSecrets } from "@openbot/logging";
import { Effect, Fiber, Result } from "effect";
import type { Rectangle } from "electron";
import { type RemoteComputerUse, type RemoteComputerUseAgent, remoteComputerUseId } from "./client-computer-use";
import { type DriverWindow, readWindows } from "./computer-use-target-window";
import { installedMacApps } from "./mac-installed-apps";
import { isFrontmostMacApp } from "./mac-panel-activation";
import { macWheelReversed } from "./mac-scroll-direction";
import { matchingButton, type ScreenButton, screenButtons, windowWithoutTextField } from "./screen-assistant-buttons";
import { navigationKey } from "./screen-assistant-local";
import { type AssistantAction, plainClick } from "./screen-assistant-plan";

export interface AssistantDesktopOptions {
  driver: Pick<
    RemoteComputerUse,
    | "available"
    | "stopped"
    | "windowWidth"
    | "windowElements"
    | "call"
    | "launchApp"
    | "stop"
    | "releaseSession"
    | "finishActions"
  >;
  nativeButtons?: () => boolean;
  frontmostApp?: (pid: number) => boolean;
  wheelReversed?: (pid: number) => Effect.Effect<boolean>;
  installedApps?: () => Effect.Effect<readonly string[]>;
  windows: () => Effect.Effect<unknown, unknown>;
  toDesktop: (rect: Rectangle) => Rectangle;
  coveringWindows: () => ReadonlySet<number>;
  display: Rectangle;
  target: ChatWindowTarget;
  agentName: string;
  agentColor?: string | null;
  serverName: string;
  permitted: () => boolean;
  openPage?: (url: string) => Effect.Effect<void, unknown>;
}

export type AssistantTarget = Pick<DriverWindow, "pid" | "windowId" | "appName" | "bounds" | "title"> & {
  topmost?: boolean;
};

export interface PreparedClick {
  target: AssistantTarget;
  width: number;
}

function consecutiveInput(action: AssistantAction): boolean {
  if (action.kind === "click") return plainClick(action);
  return action.kind === "type" || navigationKey(action);
}

export function inputFollowsInOrder(action: AssistantAction, next: AssistantAction): boolean {
  if (opensInput(action)) return false;
  if (next.kind === "type" || next.kind === "key") return action.kind === "key" || consecutiveInput(action);
  return consecutiveInput(action) && consecutiveInput(next);
}

const DRAG_MS = 240;
const DRAG_STEPS = 20;
const INPUT_SHORTCUTS = new Set(["l", "t", "n", "f"]);

function opensInput(action: AssistantAction): boolean {
  if (action.kind !== "key" || action.modifiers?.length !== 1) return false;
  const [modifier] = action.modifiers;
  return (modifier === "cmd" || modifier === "ctrl") && INPUT_SHORTCUTS.has(action.name);
}

export type KeyboardFollow = "window" | "app";

export function keyboardFollow(previous: AssistantAction | undefined, action: AssistantAction): KeyboardFollow | null {
  if (!previous || (action.kind !== "key" && action.kind !== "type")) return null;
  if (opensInput(previous)) return "app";
  return previous.kind === "type" ? "window" : null;
}

function holdsPoint(bounds: Rectangle, x: number, y: number): boolean {
  return x >= bounds.x && y >= bounds.y && x < bounds.x + bounds.width && y < bounds.y + bounds.height;
}

function startsInside(window: Rectangle, parent: Rectangle): boolean {
  return holdsPoint(parent, window.x, window.y);
}

function attachedPopover(window: AssistantTarget | undefined, parent: AssistantTarget | undefined): boolean {
  if (!window || !parent || window.title || !parent.title || window.pid !== parent.pid) return false;
  const a = window.bounds;
  const b = parent.bounds;
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

export function needsSystemPointer(action: AssistantAction): boolean {
  return process.platform === "darwin" && action.kind === "click" && Boolean(action.modifier);
}

const logger = createOpenBotLogger("screen-assistant");
const opposite = { up: "down", down: "up", left: "right", right: "left" } as const;
const sensitiveApp =
  /(?:securityagent|terminal|iterm|powershell|command prompt|cmd\.exe|script editor|automator|keychain access|passwords|1password|bitwarden|authenticator|console|warp|alacritty|kitty|ghostty|hyper|system settings|activity monitor|task manager|regedit)/iu;
const browserApp =
  /^(?:safari|safari technology preview|google chrome(?: (?:beta|dev|canary|for testing))?|chrome|chromium|arc|dia|comet|zen|zen browser|firefox|mozilla firefox|brave|brave browser|microsoft edge(?: (?:beta|dev|canary))?|msedge|opera|vivaldi|orion|browser)$/iu;
const appAliases = new Map([
  ["chrome", "google chrome"],
  ["edge", "microsoft edge"],
  ["brave", "brave browser"],
  ["vs code", "visual studio code"],
  ["vscode", "visual studio code"],
  ["word", "microsoft word"],
  ["excel", "microsoft excel"],
  ["powerpoint", "microsoft powerpoint"],
  ["outlook", "microsoft outlook"],
  ["teams", "microsoft teams"],
  ["zoom", "zoom.us"],
]);
const systemDialogApp = "UserNotificationCenter";
const WINDOW_RETURN_MS = 3_000;
const WINDOW_RETURN_POLL_MS = 100;
const WINDOW_RAISE_MS = 1_000;

export interface WindowRaise {
  used: boolean;
}
const changed = () => new Error(sourceText("error.computerUse.changed"));
const unavailable = () => new Error(sourceText("error.computerUse.enable"));
const refused = () => new Error(sourceText("error.computerUse.assistantFailed"));
const permissionRequest = () => new Error(sourceText("error.computerUse.permissionRequest"));
const KEPT_WIDTH_MS = 30_000;
function missingScreenshot({ message }: { message: string }) {
  return message.includes("get_window_state(") && /screenshot/iu.test(message);
}
const DRIVER_CHUNK_UNITS = 16;
const SINGLE_CHUNK_RETRIES = 2;

const DRIVER_CONTROL_CHARS = /[\n\r\t]/u;

function oneDriverChunk(text: string): boolean {
  return text.length <= DRIVER_CHUNK_UNITS && (text.length === 1 || !DRIVER_CONTROL_CHARS.test(text));
}

function splitFirstDriverChunk(text: string): readonly [string, string] {
  let end = 0;
  for (const char of text) {
    if (DRIVER_CONTROL_CHARS.test(char)) return [text.slice(0, end || 1), text.slice(end || 1)];
    if (end + char.length > DRIVER_CHUNK_UNITS) break;
    end += char.length;
  }
  return [text.slice(0, end), text.slice(end)];
}

function staleElement({ message }: { message: string }) {
  return /\bstale\b/iu.test(message);
}

function interruptedBeforeInput({ message }: { message: string }) {
  return message.includes("input interrupted: desktop changed after target validation");
}

export class DriverRefusal extends Error {}

export class TextFieldLeft extends Error {}

function driverFailure({ message }: { message: string }) {
  if (message.startsWith("That window is a system security or consent prompt")) return permissionRequest();
  if (message.startsWith("Background drag is unavailable"))
    return new Error(sourceText("error.computerUse.backgroundDrag"));
  logger.warn("The driver refused a Glide action.", { reason: redactSecrets(message).slice(0, 300) });
  return new DriverRefusal(sourceText("error.computerUse.assistantFailed"));
}

const untilWindowReturns = Effect.fn("ScreenAssistant.untilWindowReturns")(function* <A>(
  check: Effect.Effect<A, Error>,
  waitMs = WINDOW_RETURN_MS,
) {
  const deadline = performance.now() + waitMs;
  for (;;) {
    const result = yield* Effect.result(check);
    if (Result.isSuccess(result)) return result.success;
    if (result.failure.message !== changed().message || performance.now() >= deadline)
      return yield* Effect.fail(result.failure);
    yield* Effect.sleep(WINDOW_RETURN_POLL_MS);
  }
});

export function sameAssistantWindow(a: AssistantTarget, b: AssistantTarget): boolean {
  return a.title === b.title && retitledWindow(a, b);
}

export function retitledWindow(a: AssistantTarget, b: AssistantTarget): boolean {
  return (
    a.pid === b.pid &&
    a.windowId === b.windowId &&
    a.appName === b.appName &&
    a.bounds.x === b.bounds.x &&
    a.bounds.y === b.bounds.y &&
    a.bounds.width === b.bounds.width &&
    a.bounds.height === b.bounds.height
  );
}

function included(window: Rectangle, display: Rectangle): boolean {
  const x = window.x + window.width / 2;
  const y = window.y + window.height / 2;
  return x >= display.x && x < display.x + display.width && y >= display.y && y < display.y + display.height;
}

function matchesApp(target: AssistantTarget, name: string) {
  return target.appName.toLowerCase().replace(/\.app$/u, "") === name.toLowerCase().replace(/\.app$/u, "");
}

export function isBrowserWindow({ appName }: AssistantTarget): boolean {
  return browserApp.test(appName.replace(/\.(?:app|exe)$/iu, ""));
}

function pointInWindow(display: Rectangle, target: Rectangle, width: number, x: number, y: number) {
  if (x >= 1000 || y >= 1000) return null;
  const left = display.x + (display.width * x) / 1000 - target.x;
  const top = display.y + (display.height * y) / 1000 - target.y;
  if (left < 0 || top < 0 || left >= target.width || top >= target.height) return null;
  const scale = width / target.width;
  return {
    x: Math.min(width - 1, Math.round(left * scale)),
    y: Math.min(Math.ceil(target.height * scale) - 1, Math.round(top * scale)),
  };
}

export class ScreenAssistantDesktop {
  readonly #options: AssistantDesktopOptions;
  #agent: RemoteComputerUseAgent;
  #scrollSize: (PreparedClick & { expires: number; reversed: boolean }) | null = null;
  #keptWidth: (PreparedClick & { expires: number }) | null = null;
  #passedPopover: number | null = null;
  #systemDialogs: Rectangle[] = [];

  constructor(options: AssistantDesktopOptions) {
    this.#options = options;
    this.#agent = {
      serverId: `screen-${randomUUID()}`,
      agentId: options.target.agentId,
      agentName: options.agentName,
      serverName: options.serverName,
      agentColor: options.agentColor ?? null,
    };
  }

  get cursorAgentId() {
    return remoteComputerUseId(this.#agent.serverId, this.#agent.agentId);
  }

  available(): boolean {
    return this.#options.permitted() && this.#options.driver.available() && !this.stopped();
  }

  stopped(): boolean {
    return this.#options.driver.stopped(this.#agent.serverId, this.#agent.agentId);
  }

  finish(): void {
    this.#options.driver.finishActions(this.cursorAgentId);
  }

  stop(): Effect.Effect<void> {
    this.#scrollSize = null;
    this.#keptWidth = null;
    this.#passedPopover = null;
    const agent = this.#agent;
    return this.#options.driver.stop(this.cursorAgentId).pipe(
      Effect.ensuring(
        Effect.sync(() => {
          this.#options.driver.releaseSession(agent.serverId, agent.agentId);
          if (this.#agent === agent) this.#agent = { ...agent, serverId: `screen-${randomUUID()}` };
        }),
      ),
      Effect.asVoid,
    );
  }

  #windows(): Effect.Effect<AssistantTarget[], Error> {
    const { display, toDesktop } = this.#options;
    return Effect.suspend(() => {
      if (!this.available()) return Effect.fail(unavailable());
      return this.#options.windows().pipe(
        Effect.mapError(unavailable),
        Effect.map((payload) => {
          const covers = this.#options.coveringWindows();
          const windows = readWindows(payload);
          this.#systemDialogs = windows
            .filter((window) => window.appName === systemDialogApp && window.onScreen && window.onCurrentSpace)
            .map((window) => toDesktop(window.bounds));
          return windows
            .filter((window) => window.appName !== systemDialogApp)
            .filter((window) => window.pid !== process.pid || covers.has(window.windowId))
            .filter(
              (window) =>
                window.onScreen &&
                window.onCurrentSpace &&
                window.appName !== "cua-driver" &&
                window.bounds.width > 40 &&
                window.bounds.height > 32,
            )
            .sort((a, b) => b.zIndex - a.zIndex)
            .map(({ pid, windowId, appName, bounds, title }, index) => ({
              pid,
              windowId,
              appName,
              title,
              bounds: toDesktop(bounds),
              topmost: index === 0,
            }))
            .filter((window) => included(window.bounds, display));
        }),
      );
    });
  }

  #reachable() {
    return this.#windows().pipe(
      Effect.map((windows) =>
        windows[0]?.windowId === this.#passedPopover && attachedPopover(windows[0], windows[1])
          ? windows.slice(1)
          : windows,
      ),
    );
  }

  readonly besidePopover = Effect.fn("ScreenAssistant.besidePopover")(function* (
    this: ScreenAssistantDesktop,
    actions: readonly AssistantAction[],
    target: AssistantTarget,
  ) {
    const [popover, parent] = yield* this.#windows();
    if (!popover || !parent || !attachedPopover(popover, parent)) return null;
    const other = target.windowId === popover.windowId ? parent : popover;
    if (target.windowId !== popover.windowId && target.windowId !== parent.windowId) return null;
    if (!this.containsPoints(actions, other)) return null;
    this.#passedPopover = other === parent ? popover.windowId : null;
    return other;
  }).bind(this);

  front(): Effect.Effect<AssistantTarget | null, Error> {
    return this.#reachable().pipe(
      Effect.flatMap(([window]) =>
        window?.appName === "SecurityAgent" ? Effect.fail(permissionRequest()) : Effect.succeed(window ?? null),
      ),
    );
  }

  #readWidth(target: AssistantTarget) {
    return this.#options.driver.windowWidth(this.#agent, target.pid, target.windowId).pipe(
      Effect.mapError(driverFailure),
      Effect.tap((width) =>
        Effect.sync(() => {
          this.#keptWidth = { target, width, expires: performance.now() + KEPT_WIDTH_MS };
        }),
      ),
    );
  }

  #kept(target: AssistantTarget) {
    const kept = this.#keptWidth;
    return kept && kept.expires > performance.now() && sameAssistantWindow(kept.target, target) ? kept.width : null;
  }

  readonly #pointAgain = Effect.fn("ScreenAssistant.pointAgain")(function* (
    this: ScreenAssistantDesktop,
    target: AssistantTarget,
    x: number,
    y: number,
  ) {
    this.#keptWidth = null;
    const width = yield* this.#readWidth(target);
    yield* this.#verify(target);
    const point = this.#pointIn(target.bounds, width, x, y);
    if (!point) return yield* Effect.fail(changed());
    return point;
  });

  #call(tool: string, args: DynamicRecord) {
    return this.#rawCall(tool, args).pipe(Effect.mapError(driverFailure));
  }

  #rawCall(tool: string, args: DynamicRecord) {
    return Effect.suspend(() => {
      if (!this.available()) return Effect.fail(unavailable());
      return this.#options.driver.call(this.#agent, tool, args).pipe(Effect.asVoid);
    });
  }

  #type(args: DynamicRecord & { text: string }) {
    const retries = oneDriverChunk(args.text) ? SINGLE_CHUNK_RETRIES : 0;
    return this.#rawCall("type_text", args).pipe(
      Effect.retry({ times: retries, while: interruptedBeforeInput }),
      Effect.mapError(driverFailure),
    );
  }

  readonly #activate = Effect.fn("ScreenAssistant.activate")(function* (
    this: ScreenAssistantDesktop,
    name: string,
    launch: boolean,
  ) {
    if (sensitiveApp.test(name) || /openbot/iu.test(name)) return yield* Effect.fail(refused());
    const launchedPid = launch
      ? yield* this.#options.driver.launchApp(this.#agent, name).pipe(Effect.mapError(driverFailure))
      : null;
    for (let attempt = 0; attempt < (launch ? 20 : 1); attempt++) {
      const match = (yield* this.#windows()).find(
        (window) =>
          window.pid !== process.pid &&
          !sensitiveApp.test(window.appName) &&
          (launchedPid ? window.pid === launchedPid : matchesApp(window, name)),
      );
      if (match) {
        yield* this.#call("bring_to_front", { pid: match.pid, window_id: match.windowId });
        return;
      }
      if (launch) yield* Effect.sleep(150);
    }
    return yield* Effect.fail(changed());
  });

  readonly appAction = Effect.fn("ScreenAssistant.appAction")(function* (
    this: ScreenAssistantDesktop,
    name: string,
    launch: boolean,
  ) {
    const names = [name, appAliases.get(name)].flatMap((item) => item ?? []);
    if (names.some((item) => sensitiveApp.test(item) || /openbot/iu.test(item))) return null;
    const window = (yield* this.#windows()).find(
      (item) =>
        item.pid !== process.pid &&
        !sensitiveApp.test(item.appName) &&
        names.some((wanted) => matchesApp(item, wanted)),
    );
    if (window) return { kind: "focus" as const, app: window.appName };
    if (!launch) return null;
    const installed = yield* (this.#options.installedApps ?? installedMacApps)();
    const app = installed.find((item) => names.includes(item.toLowerCase()));
    return app && !sensitiveApp.test(app) ? { kind: "launch" as const, app } : null;
  }).bind(this);

  readonly #verify = Effect.fn("ScreenAssistant.verify")(function* (
    this: ScreenAssistantDesktop,
    expected: AssistantTarget | null,
  ) {
    const current = yield* this.front();
    if (!current || !expected || !sameAssistantWindow(current, expected)) return yield* Effect.fail(changed());
    if (current.pid === process.pid || sensitiveApp.test(current.appName)) return yield* Effect.fail(refused());
    return current;
  });

  readonly #followed = Effect.fn("ScreenAssistant.followed")(function* (
    this: ScreenAssistantDesktop,
    expected: AssistantTarget | null,
    follow: KeyboardFollow,
  ) {
    const windows = yield* this.#reachable();
    const [current] = windows;
    if (current?.appName === "SecurityAgent") return yield* Effect.fail(permissionRequest());
    if (!current || !expected || current.pid !== expected.pid || current.appName !== expected.appName)
      return yield* Effect.fail(changed());
    if (current.pid === process.pid || sensitiveApp.test(current.appName)) return yield* Effect.fail(refused());
    const parent = windows.find((window) => window.pid === expected.pid && window.windowId === expected.windowId);
    if (
      current.windowId === expected.windowId &&
      (follow === "app" || sameAssistantWindow(current, { ...expected, title: current.title }))
    )
      return current;
    if (parent && !current.title && startsInside(current.bounds, parent.bounds)) return parent;
    if (follow === "app") return current;
    return yield* Effect.fail(changed());
  });

  readonly focusAt = Effect.fn("ScreenAssistant.focusAt")(function* (
    this: ScreenAssistantDesktop,
    x: number,
    y: number,
  ) {
    const shown = (yield* this.#windows()).find((window) => this.#pointIn(window.bounds, window.bounds.width, x, y));
    if (
      !shown ||
      shown.topmost ||
      shown.pid === process.pid ||
      shown.appName === "SecurityAgent" ||
      sensitiveApp.test(shown.appName)
    )
      return null;
    return yield* this.#call("bring_to_front", { pid: shown.pid, window_id: shown.windowId }).pipe(
      Effect.as(shown),
      Effect.catch((error) => (error instanceof DriverRefusal ? Effect.succeed(null) : Effect.fail(error))),
    );
  }).bind(this);

  readonly drawingWindow = Effect.fn("ScreenAssistant.drawingWindow")(function* (
    this: ScreenAssistantDesktop,
    check: Effect.Effect<AssistantTarget | null, Error>,
    expected: AssistantTarget | null,
    raise: WindowRaise,
  ) {
    const waited = yield* Effect.result(untilWindowReturns(check));
    if (Result.isSuccess(waited)) return waited.success;
    if (!expected || raise.used || waited.failure.message !== changed().message)
      return yield* Effect.fail(waited.failure);
    const windows = yield* this.#windows();
    const [front] = windows;
    const behind = windows.some((window) => sameAssistantWindow(window, expected));
    if (!front || !behind || front.appName === "SecurityAgent" || sensitiveApp.test(front.appName))
      return yield* Effect.fail(waited.failure);
    raise.used = true;
    yield* this.#call("bring_to_front", { pid: expected.pid, window_id: expected.windowId }).pipe(
      Effect.catch((error) => Effect.fail(error instanceof DriverRefusal ? waited.failure : error)),
    );
    logger.info("Glide brought the window of a drawing back to the front.");
    return yield* untilWindowReturns(check, WINDOW_RAISE_MS);
  }).bind(this);

  #underSystemDialog(x: number, y: number): boolean {
    const { display } = this.#options;
    const left = display.x + (display.width * x) / 1000;
    const top = display.y + (display.height * y) / 1000;
    return this.#systemDialogs.some((dialog) => holdsPoint(dialog, left, top));
  }

  #pointIn(window: Rectangle, width: number, x: number, y: number) {
    return this.#underSystemDialog(x, y) ? null : pointInWindow(this.#options.display, window, width, x, y);
  }

  containsPoints(actions: readonly AssistantAction[], target: AssistantTarget | null): boolean {
    const inside = (x: number, y: number) => target && this.#pointIn(target.bounds, target.bounds.width, x, y);
    return actions.every((action) => {
      if (action.kind === "click" || action.kind === "scroll") return !!inside(action.x, action.y);
      if (action.kind === "drag") return !!inside(action.x, action.y) && !!inside(action.x2, action.y2);
      return true;
    });
  }

  readonly #elements = Effect.fn("ScreenAssistant.elements")(function* (
    this: ScreenAssistantDesktop,
    target: AssistantTarget,
  ) {
    if (
      !(this.#options.nativeButtons?.() ?? process.platform === "darwin") ||
      target.pid === process.pid ||
      sensitiveApp.test(target.appName)
    )
      return null;
    if (!this.available()) return yield* Effect.fail(unavailable());
    this.#scrollSize = null;
    const result = yield* this.#options.driver
      .windowElements(this.#agent, target.pid, target.windowId)
      .pipe(
        Effect.catch((error) =>
          error.message.startsWith("That window is a system security or consent prompt")
            ? Effect.fail(permissionRequest())
            : Effect.succeed(null),
        ),
      );
    if (!this.available()) return yield* Effect.fail(unavailable());
    return result;
  });

  readonly buttons = Effect.fn("ScreenAssistant.buttons")(function* (
    this: ScreenAssistantDesktop,
    target: AssistantTarget,
  ) {
    return screenButtons(yield* this.#elements(target), target, this.#options.display);
  }).bind(this);

  readonly navigationWithoutField = Effect.fn("ScreenAssistant.navigationWithoutField")(function* (
    this: ScreenAssistantDesktop,
    target: AssistantTarget,
  ) {
    if (
      process.platform !== "darwin" ||
      !target.topmost ||
      !(this.#options.frontmostApp ?? isFrontmostMacApp)(target.pid)
    )
      return false;
    return windowWithoutTextField(yield* this.#elements(target), target);
  }).bind(this);

  readonly checkButton = Effect.fn("ScreenAssistant.checkButton")(function* (
    this: ScreenAssistantDesktop,
    target: AssistantTarget,
    button: ScreenButton,
  ) {
    const current = matchingButton(yield* this.buttons(target), button);
    if (!current) return yield* Effect.fail(changed());
    yield* this.#verify(target);
    return current;
  }).bind(this);

  readonly prepareClick = Effect.fn("ScreenAssistant.prepareClick")(function* (
    this: ScreenAssistantDesktop,
    target: AssistantTarget,
  ) {
    this.#scrollSize = null;
    const current = yield* this.#verify(target);
    const width = yield* this.#readWidth(current);
    return { target, width };
  }).bind(this);

  readonly perform = Effect.fn("ScreenAssistant.perform")(function* (
    this: ScreenAssistantDesktop,
    action: AssistantAction,
    expected: AssistantTarget | null,
    {
      waitForChange,
      shortcut,
      activeKeys,
      prepared,
      button,
      follow,
      windowReturns,
      textField,
    }: {
      windowReturns?: WindowRaise | null;
      textField?: boolean;
      follow?: KeyboardFollow | null;
      waitForChange?: boolean;
      shortcut?: boolean;
      activeKeys?: boolean;
      prepared?: PreparedClick;
      button?: ScreenButton;
    } = {},
  ) {
    if (!this.available()) return yield* Effect.fail(unavailable());
    const scrollSize = shortcut && action.kind === "scroll" ? this.#scrollSize : null;
    this.#scrollSize = null;
    if (action.kind === "wait") return yield* Effect.sleep(action.ms);
    if (action.kind === "launch" || action.kind === "focus")
      return yield* this.#activate(action.app, action.kind === "launch");
    if (action.kind === "open") {
      const { openPage } = this.#options;
      if (!openPage) return yield* Effect.fail(refused());
      return yield* openPage(action.url).pipe(Effect.mapError(refused));
    }
    const check = follow ? this.#followed(expected, follow) : this.#verify(expected);
    const current = yield* textField
      ? check.pipe(
          Effect.mapError((error) => (error.message === changed().message ? new TextFieldLeft(error.message) : error)),
        )
      : windowReturns
        ? this.drawingWindow(check, expected, windowReturns)
        : check;
    if (!current) return yield* Effect.fail(changed());
    const { pid, windowId, bounds } = current;
    const target = { pid, window_id: windowId };
    if (button && action.kind === "click" && plainClick(action)) {
      const press = this.checkButton(current, button).pipe(
        Effect.flatMap((verified) =>
          this.#rawCall("click", {
            ...target,
            element_token: verified.token,
            ui_tree_revision: verified.revision,
            action: "press",
            delivery_mode: "background",
            ...(waitForChange ? {} : { post_action_wait: "none" }),
          }),
        ),
      );
      return yield* press.pipe(
        Effect.retry({ times: 1, while: staleElement }),
        Effect.mapError((error) => (error instanceof Error ? error : driverFailure(error))),
      );
    }
    const activeNavigation =
      process.platform === "darwin" &&
      shortcut &&
      activeKeys &&
      current.topmost &&
      navigationKey(action) &&
      (this.#options.frontmostApp ?? isFrontmostMacApp)(pid);
    const direct =
      process.platform === "darwin" &&
      ((action.kind === "click" && !action.modifier) ||
        action.kind === "drag" ||
        action.kind === "scroll" ||
        (shortcut && !activeNavigation && (action.kind === "key" || action.kind === "type")));
    const input = {
      ...target,
      delivery_mode: direct ? "background" : "foreground",
      ...(waitForChange ? {} : { post_action_wait: "none" }),
    };
    if (action.kind === "key") {
      const { name: key, modifiers } = action;
      if (
        modifiers?.includes("win") ||
        (key === "space" && modifiers?.includes("cmd")) ||
        (key === "r" && modifiers?.includes("ctrl") && modifiers.includes("shift"))
      )
        return yield* Effect.fail(refused());
      yield* this.#call("press_key", { ...input, key, ...(modifiers ? { modifiers: [...modifiers] } : {}) });
      return current;
    }
    if (action.kind === "type") {
      if (
        containsSecret(action.text) ||
        /(?:javascript:|data:text\/html|file:\/\/|shell:|powershell\.exe)/iu.test(action.text)
      )
        return yield* Effect.fail(refused());
      const [first, rest] = follow === "app" && !direct ? splitFirstDriverChunk(action.text) : [action.text, ""];
      yield* this.#type({ ...input, text: first, literal: true });
      if (rest) yield* this.#type({ ...input, text: rest, literal: true });
      return current;
    }
    if (action.kind === "menu") return yield* this.#call("invoke_menu", { ...target, path: [...action.path] });
    const { display, driver } = this.#options;
    if (action.kind === "frame") {
      const width = Math.floor((display.width * (action.x2 - action.x)) / 1000);
      const height = Math.floor((display.height * (action.y2 - action.y)) / 1000);
      if (width < 120 || height < 80) return yield* Effect.fail(refused());
      return yield* this.#call("set_window_frame", {
        ...target,
        x: display.x + Math.round((display.width * action.x) / 1000),
        y: display.y + Math.round((display.height * action.y) / 1000),
        width,
        height,
      });
    }
    const previous =
      scrollSize && scrollSize.expires > performance.now() && sameAssistantWindow(scrollSize.target, current)
        ? scrollSize
        : null;
    const ready = prepared && prepared.target === expected ? prepared : previous;
    const wheel =
      action.kind === "scroll" && !previous
        ? yield* Effect.forkChild((this.#options.wheelReversed ?? macWheelReversed)(pid))
        : null;
    const kept = !ready && action.kind === "click" ? this.#kept(current) : null;
    const width = ready ? ready.width : (kept ?? (yield* this.#readWidth(current)));
    const reversed = wheel ? yield* Fiber.join(wheel) : (previous?.reversed ?? false);
    if (button) yield* this.checkButton(current, button);
    else if ((!ready && kept === null) || wheel) yield* this.#verify(current);
    const point = this.#pointIn(bounds, width, action.x, action.y);
    if (!point) return yield* Effect.fail(changed());
    if (action.kind === "scroll") {
      yield* this.#call("scroll", {
        ...input,
        ...point,
        delivery_mode: reversed ? "foreground" : input.delivery_mode,
        direction: reversed ? opposite[action.direction] : action.direction,
        amount: action.amount,
      });
      if (shortcut && this.available())
        this.#scrollSize = previous ?? { target: current, width, reversed, expires: performance.now() + 1_000 };
      return;
    }
    const modifier = action.modifier ? { modifier: [action.modifier] } : {};
    if (action.kind === "click") {
      const click = (at: { x: number; y: number }) => ({
        ...input,
        ...at,
        ...modifier,
        count: action.count ?? 1,
        button: action.button ?? "left",
      });
      if (kept === null) return yield* this.#call("click", click(point));
      if (!this.available()) return yield* Effect.fail(unavailable());
      return yield* driver.call(this.#agent, "click", click(point)).pipe(
        Effect.asVoid,
        Effect.catch((error) =>
          missingScreenshot(error)
            ? this.#pointAgain(current, action.x, action.y).pipe(
                Effect.flatMap((again) => this.#call("click", click(again))),
              )
            : Effect.fail(driverFailure(error)),
        ),
      );
    }
    const to = this.#pointIn(bounds, width, action.x2, action.y2);
    if (!to) return yield* Effect.fail(changed());
    const duration = action.ms ?? DRAG_MS;
    return yield* this.#call("drag", {
      ...input,
      ...modifier,
      from_x: point.x,
      from_y: point.y,
      to_x: to.x,
      to_y: to.y,
      duration_ms: duration,
      steps: Math.min(DRAG_STEPS, Math.max(4, Math.round((duration * DRAG_STEPS) / DRAG_MS))),
    });
  }).bind(this);
}

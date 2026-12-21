import {
  type ChatWindowTarget,
  type GlobalShortcutKey,
  type GlobalShortcutStatus,
  IPC_ENDPOINTS,
  isScreenAskImage,
  type ScreenAskChat,
  type ScreenAskDraft,
  type ScreenAskImage,
  type ScreenAskLaunch,
  type ScreenAskReplies,
  type ScreenAskSession,
  type ScreenAskTarget,
  type ScreenAskWorkspace,
  type ScreenAssistantCommand,
  type ScreenAssistantLiveEvent,
  type ScreenAssistantView,
  type ScreenShortcutStatuses,
  screenAskPanel,
  type VoiceLiveSession,
} from "@openbot/contracts/ipc";
import { sourceText } from "@openbot/i18n/source";
import { createOpenBotLogger } from "@openbot/logging";
import { Deferred, Effect } from "effect";
import type { BrowserWindow, Display, Point, Rectangle } from "electron";
import type { LiveVoiceRoute } from "../backend/agent/live-voice";
import type { ScreenCaptureFailed } from "../backend/agent/screen-capture";
import { DesktopShortcut, type DesktopShortcutOptions } from "./desktop-shortcut";
import { forceActivateX11Window } from "./linux-x11-activation";
import { sendToRenderer } from "./renderer-ipc";
import type { AssistantPanel, AssistantSession } from "./screen-assistant-bridge";
import { insideScreen, screenSessionImage, selectionBounds } from "./screen-session-image";

const logger = createOpenBotLogger("screen-ask");
const STARTUP_LIMIT_MS = 15_000;
const STANDBY_DELAY_MS = 1_500;
const DRAFT_LIFETIME_MS = 60_000;
const SESSION_PANEL = { width: 432, height: 360 };
const COMPACT_PANEL = { width: 380, height: 128 };
const QUICK_PANEL = { width: 376, height: 52 };
const QUICK_CONTROLS = { width: 376, height: 184 };

type ScreenAskDisplay = Pick<Display, "id" | "label" | "scaleFactor" | "bounds" | "workArea">;

interface ScreenAskOptions extends DesktopShortcutOptions {
  available: boolean;
  onShortcutRecording: (recording: boolean) => void;
  assistantSupported: (serverId: string) => boolean;
  createAssistant: (panel: AssistantPanel) => AssistantSession;
  screen: {
    getCursorScreenPoint(): Point;
    getDisplayNearestPoint(point: Point): ScreenAskDisplay;
  };
  captureDisplay: (displayId: string, live?: boolean) => Effect.Effect<ScreenAskImage, ScreenCaptureFailed>;
  confirmSession: (
    window: BrowserWindow,
    agent: string,
    server: string,
    source: { area: Rectangle } | { display: string },
  ) => Effect.Effect<boolean>;
  stopControl: (target: ChatWindowTarget) => Effect.Effect<void>;
  getMainWindow: () => BrowserWindow | null;
  presentMainWindow: (window: BrowserWindow) => void;
  createWindow: (bounds: Rectangle) => BrowserWindow;
  loadWindow: (window: BrowserWindow) => Promise<void>;
  showInDock: (target: ScreenAskTarget, displayId: number) => boolean;
  reportFailure: (reason: "permission" | "denied" | "capture" | "send") => void;
  liveVoice: {
    start: (sdp: string, route: LiveVoiceRoute) => Effect.Effect<VoiceLiveSession, Error>;
    say: (sessionId: string, text: string) => void;
    stop: (sessionId: string) => Effect.Effect<void>;
  };
}

interface GlideLiveVoice {
  readonly sessionId: string;
  readonly entry: SelectionWindow;
  reply: string | null;
  confirmation: string | null;
}

interface SelectionWindow {
  window: BrowserWindow;
  display: ScreenAskDisplay;
  snapshot: Deferred.Deferred<ScreenAskLaunch, Error> | null;
  shortcutPreview: "recording" | "active" | null;
  claimed: boolean;
  sending: boolean;
  closeAfterSend: boolean;
  abort: AbortController;
  target: ScreenAskTarget | null;
  imageSize?: Pick<ScreenAskImage, "width" | "height">;
  session?: (ScreenAskSession & { kind: "area" }) | (ChatWindowTarget & { kind: "quick"; includeScreen: boolean });
  assistant?: ReturnType<ScreenAskOptions["createAssistant"]> | undefined;
  confirming: boolean;
  capturing: boolean;
  pendingCompact?: boolean | undefined;
  opened: boolean;
  shown: boolean;
  deadline: ReturnType<typeof setTimeout> | undefined;
}

function sameDisplay(a: ScreenAskDisplay, b: ScreenAskDisplay): boolean {
  return (
    a.id === b.id &&
    a.scaleFactor === b.scaleFactor &&
    a.bounds.x === b.bounds.x &&
    a.bounds.y === b.bounds.y &&
    a.bounds.width === b.bounds.width &&
    a.bounds.height === b.bounds.height
  );
}

function relativeWorkArea({ bounds, workArea }: ScreenAskDisplay): Rectangle {
  return { ...workArea, x: Math.max(0, workArea.x - bounds.x), y: Math.max(0, workArea.y - bounds.y) };
}

function failureReason(reason: string): "permission" | "denied" | "capture" {
  if (reason === sourceText("error.agent.screenCapturePermissionMissing")) return "permission";
  return reason === sourceText("error.agent.screenCaptureDenied") ? "denied" : "capture";
}

export class ScreenAskWindowController {
  readonly #options: ScreenAskOptions;
  #workspace: ScreenAskWorkspace | null = null;
  #selection: SelectionWindow | null = null;
  #draft: ScreenAskDraft | null = null;
  #expiry: ReturnType<typeof setTimeout> | undefined;
  readonly #shortcut: DesktopShortcut;
  readonly #modeShortcut: DesktopShortcut;
  readonly #shortcutListeners = new Set<() => void>();
  #standby: ReturnType<typeof setTimeout> | undefined;
  #used = false;
  #modeShown = true;
  #standbyFailed = false;
  #destroyed = false;
  readonly #followed = new WeakSet<BrowserWindow>();
  #live: GlideLiveVoice | null = null;

  constructor(options: ScreenAskOptions) {
    this.#options = options;
    this.#shortcut = new DesktopShortcut(options, () => this.#activate("askScreen"));
    this.#modeShortcut = new DesktopShortcut(options, () => this.#activate("screenMode"));
    this.#shortcut.onChange(() => this.#shortcutChanged());
    this.#modeShortcut.onChange(() => this.#shortcutChanged());
  }

  get rendererId(): number | undefined {
    const window = this.#selection?.window;
    return window && !window.isDestroyed() ? window.webContents.id : undefined;
  }

  get assistantCursor() {
    return this.#selection?.assistant?.cursor;
  }

  get hasWorkspace(): boolean {
    return this.#workspace !== null;
  }

  get accelerator(): string | null {
    return this.#shortcut.accelerator;
  }

  get modeAvailable(): boolean {
    return this.available && (!this.#workspace || this.#options.assistantSupported(this.#workspace.serverId));
  }

  get modeAccelerator(): string | null {
    return this.#modeShortcut.accelerator;
  }

  onShortcutChange(listener: () => void): () => void {
    this.#shortcutListeners.add(listener);
    return () => this.#shortcutListeners.delete(listener);
  }

  get available(): boolean {
    return this.#options.available && !this.#destroyed;
  }

  configure(workspace: ScreenAskWorkspace | null): ScreenShortcutStatuses {
    if (!this.available) return { askScreen: "unavailable", screenMode: "unavailable" };
    if (
      this.#draft &&
      (workspace?.serverId !== this.#draft.serverId ||
        !workspace.agents.some((agent) => agent.id === this.#draft?.agentId))
    )
      this.#clearDraft();
    if (this.#selection) {
      const current = this.#selection.session ?? this.#selection.target;
      const agents = new Set(workspace?.agents.map((agent) => agent.id));
      const removed = current
        ? !agents.has(current.agentId)
        : this.#workspace?.agents.some((agent) => !agents.has(agent.id));
      if (workspace?.serverId !== this.#workspace?.serverId || removed) this.close();
    }
    this.#workspace = workspace;
    if (!this.modeAvailable && this.#selection?.session?.kind === "quick") this.close();
    const main = this.#options.getMainWindow();
    if (main && !this.#followed.has(main)) {
      this.#followed.add(main);
      const reset = () => {
        if (main === this.#options.getMainWindow() || !this.#options.getMainWindow()) this.configure(null);
      };
      main.webContents.on("did-start-navigation", (details) => {
        if (details.isMainFrame && !details.isSameDocument) reset();
      });
      main.webContents.on("render-process-gone", reset);
      main.once("closed", reset);
    }
    const previewing = this.#selection?.shortcutPreview === "recording";
    if (previewing && !workspace?.shortcut && this.#selection) {
      this.#selection.shortcutPreview = null;
      this.#options.onShortcutRecording(false);
    }
    const askScreen = this.#shortcut.configure(previewing ? null : (workspace?.shortcut ?? null));
    const registeredMode = this.#modeShortcut.configure(
      previewing || !this.modeAvailable ? null : (workspace?.modeShortcut ?? null),
    );
    const screenMode = this.modeAvailable ? registeredMode : "unavailable";
    if (this.#modeShown !== this.modeAvailable) {
      this.#modeShown = this.modeAvailable;
      this.#shortcutChanged();
    }
    this.#scheduleStandby();
    return { askScreen, screenMode };
  }

  previewShortcut(shortcut: GlobalShortcutKey | null): GlobalShortcutStatus {
    const entry = this.#selection;
    if (
      !this.available ||
      !entry ||
      entry.snapshot ||
      entry.target ||
      entry.session ||
      entry.confirming ||
      entry.sending ||
      !this.#workspace?.shortcut
    )
      return "unavailable";
    this.#options.onShortcutRecording(shortcut === null);
    entry.shortcutPreview = shortcut ? "active" : "recording";
    this.#modeShortcut.configure(shortcut && this.modeAvailable ? (this.#workspace.modeShortcut ?? null) : null);
    return this.#shortcut.configure(shortcut);
  }

  #activate(command: keyof ScreenShortcutStatuses): void {
    const current = this.#selection;
    if (current?.sending || current?.confirming) return;
    const quick = current?.session?.kind === "quick";
    if (command === "screenMode") {
      if (quick) this.close();
      else this.openMode();
    } else if (current?.opened && !quick && (current.session || !current.target)) this.close();
    else this.open();
  }

  #shortcutChanged(): void {
    for (const listener of this.#shortcutListeners) listener();
  }

  open(target?: ChatWindowTarget): void {
    this.#open(target, false);
  }

  openMode(target?: ChatWindowTarget): void {
    this.#open(target, true);
  }

  #open(target: ChatWindowTarget | undefined, quick: boolean): void {
    const workspace = this.#workspace;
    if (!this.available || !workspace || (quick && !this.modeAvailable)) return;
    if (
      target &&
      (target.serverId !== workspace.serverId || !workspace.agents.some((agent) => agent.id === target.agentId))
    )
      return;
    const current = this.#selection;
    if (current?.sending || current?.confirming) return;
    const sameAgent = !target || !current?.session || current.session.agentId === target.agentId;
    if (
      current?.opened &&
      sameAgent &&
      (current.session?.kind === "quick") === quick &&
      (current.session || !current.target)
    ) {
      if (current.window.isVisible()) current.window.focus();
      return;
    }
    if (this.#selection?.opened) this.close();
    try {
      const agentId = target?.agentId ?? (quick ? glideAgentId(workspace) : undefined) ?? workspace.agentId;
      this.#start({ ...workspace, agentId }, quick);
    } catch {
      this.close();
      this.#options.reportFailure("capture");
    }
  }

  #start(workspace: ScreenAskWorkspace, quick: boolean): void {
    if (this.#draft?.serverId !== workspace.serverId || this.#draft.agentId !== workspace.agentId) this.#clearDraft();
    this.#cancelStandby();
    this.#used = true;
    this.#standbyFailed = false;
    const { screen } = this.#options;
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const standby = this.#selection;
    const entry = standby && sameDisplay(standby.display, display) ? standby : this.#prepare(display);
    entry.display = display;
    entry.opened = true;
    entry.deadline = setTimeout(() => this.#fail(entry, "capture"), STARTUP_LIMIT_MS);
    if (quick) {
      if (!entry.snapshot) throw new Error(sourceText("error.backend.windowUnavailable"));
      const { workArea } = display;
      const width = Math.min(QUICK_PANEL.width, workArea.width);
      const height = Math.min(QUICK_PANEL.height, workArea.height);
      const x = workArea.x + Math.round((workArea.width - width) / 2);
      const y = workArea.y + Math.min(8, workArea.height - height);
      entry.session = { kind: "quick", agentId: workspace.agentId, serverId: workspace.serverId, includeScreen: false };
      entry.window.setBounds({ x, y, width, height }, false);
      entry.window.setMovable(false);
      Deferred.doneUnsafe(entry.snapshot, Effect.succeed({ mode: "quick" as const, workspace }));
      return;
    }
    void Effect.runPromise(this.#capture(entry, workspace), { signal: entry.abort.signal }).catch(() =>
      this.#fail(entry, "capture"),
    );
  }

  #prepare(display: ScreenAskDisplay): SelectionWindow {
    if (this.#selection) this.close();
    this.#cancelStandby();
    const { createWindow, loadWindow } = this.#options;
    const window = createWindow(display.bounds);
    const entry: SelectionWindow = {
      window,
      display,
      snapshot: Deferred.makeUnsafe<ScreenAskLaunch, Error>(),
      shortcutPreview: null,
      claimed: false,
      sending: false,
      closeAfterSend: false,
      abort: new AbortController(),
      target: null,
      confirming: false,
      capturing: false,
      opened: false,
      shown: false,
      deadline: undefined,
    };
    this.#selection = entry;
    window.once("show", () => {
      clearTimeout(entry.deadline);
      entry.shown = true;
    });
    window.once("closed", () => {
      clearTimeout(entry.deadline);
      if (this.#selection !== entry) return;
      this.#forget();
      if (entry.opened && !entry.shown) this.#options.reportFailure("capture");
    });
    window.webContents.once("render-process-gone", () => this.#fail(entry, "capture"));
    window.on("hide", () => {
      if (this.#selection === entry && entry.session) this.close();
    });
    window.webContents.on("did-start-navigation", (details) => {
      if (this.#selection === entry && entry.shown && details.isMainFrame && !details.isSameDocument) this.close();
    });
    window.on("blur", () => {
      if (this.#selection !== entry || entry.target || entry.session || entry.confirming || !window.isVisible()) return;
      if (entry.sending) window.hide();
      else this.#dismiss();
    });
    void loadWindow(window).catch(() => this.#fail(entry, "capture"));
    return entry;
  }

  #cancelStandby(): void {
    clearTimeout(this.#standby);
    this.#standby = undefined;
  }

  #scheduleStandby(): void {
    if (this.#standby !== undefined || !this.#wantsStandby()) return;
    this.#standby = setTimeout(() => {
      this.#standby = undefined;
      if (!this.#wantsStandby()) return;
      const { screen } = this.#options;
      try {
        this.#prepare(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));
      } catch {
        this.#standbyFailed = true;
        logger.warn("Could not prepare the screen selection window.");
      }
    }, STANDBY_DELAY_MS);
  }

  #wantsStandby(): boolean {
    return (
      process.platform === "darwin" &&
      this.available &&
      !this.#standbyFailed &&
      !this.#selection &&
      this.#workspace !== null &&
      (this.#used || this.#shortcut.accelerator !== null || this.#modeShortcut.accelerator !== null)
    );
  }

  #fail(entry: SelectionWindow, reason: "permission" | "denied" | "capture"): void {
    if (this.#selection !== entry) return;
    if (!entry.opened) this.#standbyFailed = true;
    this.close();
    if (entry.opened) this.#options.reportFailure(reason);
  }

  readonly #capture = Effect.fn("ScreenAsk.capture")(function* (
    this: ScreenAskWindowController,
    entry: SelectionWindow,
    workspace: ScreenAskWorkspace,
  ) {
    const { screen, captureDisplay } = this.#options;
    const { display } = entry;
    const result = yield* captureDisplay(String(display.id)).pipe(Effect.result);
    if (entry !== this.#selection || !entry.snapshot) return;
    if (result._tag === "Failure") {
      this.#fail(entry, failureReason(result.failure.reason));
      return;
    }
    const point = screen.getCursorScreenPoint();
    const { bounds } = display;
    entry.imageSize = { width: result.success.width, height: result.success.height };
    yield* Deferred.succeed(entry.snapshot, {
      workspace,
      ...(this.#draft ? { draft: this.#draft.text } : {}),
      image: result.success,
      workArea: relativeWorkArea(display),
      cursor: {
        x: Math.max(0, Math.min(bounds.width - 1, point.x - bounds.x)),
        y: Math.max(0, Math.min(bounds.height - 1, point.y - bounds.y)),
      },
    });
  });

  takeSnapshot(): Effect.Effect<ScreenAskLaunch, Error> {
    const entry = this.#selection;
    if (!entry?.snapshot || entry.claimed) return Effect.fail(new Error("No screen selection is waiting."));
    entry.claimed = true;
    return Deferred.await(entry.snapshot).pipe(
      Effect.tap(
        Effect.sync(() => {
          entry.snapshot = null;
        }),
      ),
    );
  }

  ready(): void {
    const entry = this.#selection;
    if (!entry?.opened || entry.snapshot || entry.target || entry.sending || entry.window.isVisible()) return;
    if (entry.session?.kind === "quick") {
      entry.window.once("show", () => {
        if (this.#selection === entry && entry.window.isVisible() && this.modeAvailable)
          this.#assistantFor({ kind: "prepare" })?.prepareOverlay();
      });
      if (!this.#workspace?.glide?.screen) {
        entry.window.showInactive();
        return;
      }
      entry.window.show();
      entry.window.focus();
      return;
    }
    entry.window.show();
    entry.window.focus();
    if (process.platform === "linux") forceActivateX11Window(entry.window);
  }

  readonly startSession = Effect.fn("ScreenAsk.startSession")(function* (
    this: ScreenAskWindowController,
    session: ScreenAskSession,
  ) {
    const entry = this.#selection;
    const workspace = this.#workspace;
    const agent = workspace?.agents.find((item) => item.id === session.agentId);
    if (
      !entry?.shown ||
      !entry.imageSize ||
      entry.snapshot ||
      entry.session ||
      entry.confirming ||
      entry.target ||
      entry.sending ||
      !entry.window.isVisible() ||
      !entry.window.isFocused() ||
      !agent ||
      workspace?.serverId !== session.serverId ||
      !insideScreen(session.area, entry.imageSize) ||
      !session.covers.every((rect) => entry.imageSize && insideScreen(rect, entry.imageSize))
    )
      return false;
    const approved = yield* this.#confirm(entry, agent.name, workspace.serverName, session.area);
    if (!approved) return false;
    const { bounds } = entry.display;
    const selection = selectionBounds(session.area, entry.imageSize, bounds);
    const panel = screenAskPanel(relativeWorkArea(entry.display), selection, SESSION_PANEL);
    this.#clearDraft();
    entry.session = { ...session, kind: "area" };
    entry.window.setBounds({ ...panel, x: bounds.x + panel.x, y: bounds.y + panel.y }, false);
    entry.window.setMovable(true);
    return true;
  }).bind(this);

  #confirm(entry: SelectionWindow, agent: string, server: string, area: Rectangle | null) {
    entry.confirming = true;
    const source = area ? { area } : { display: entry.display.label || String(entry.display.id) };
    return this.#options.confirmSession(entry.window, agent, server, source).pipe(
      Effect.map((approved) => approved && entry === this.#selection && entry.window.isVisible()),
      Effect.ensuring(
        Effect.sync(() => {
          entry.confirming = false;
        }),
      ),
    );
  }

  takeInk(rendererId: number) {
    const assistant = this.#selection?.assistant;
    if (!assistant || assistant.inkRendererId !== rendererId)
      throw new Error(sourceText("error.backend.windowUnavailable"));
    return assistant.takeInk();
  }

  assistantCommand(command: ScreenAssistantCommand): void {
    this.#assistantFor(command)?.command(command);
  }

  readonly startLive = Effect.fn("ScreenAsk.startLive")(function* (this: ScreenAskWindowController, sdp: string) {
    const entry = this.#selection;
    if (!entry || !this.#liveAllowed(entry))
      return yield* Effect.fail(new Error(sourceText("error.backend.windowUnavailable")));
    yield* this.stopLive();
    const window = entry.window;
    let sessionId = "";
    const send = (event: ScreenAssistantLiveEvent) => {
      if (event.sessionId && !window.isDestroyed()) sendToRenderer(window, IPC_ENDPOINTS.screenAsk.liveEvent, event);
    };
    const started = yield* this.#options.liveVoice.start(sdp, {
      request: (text) => {
        if (this.#live?.sessionId === sessionId && this.#liveAllowed(entry)) send({ type: "request", sessionId, text });
      },
      ended: (error) => {
        if (this.#live?.sessionId === sessionId) this.#live = null;
        send({ type: "ended", sessionId, error });
      },
    });
    sessionId = started.sessionId;
    if (!this.#liveAllowed(entry)) {
      yield* this.#options.liveVoice.stop(sessionId);
      return yield* Effect.fail(new Error(sourceText("error.backend.windowUnavailable")));
    }
    this.#live = { sessionId, entry, reply: null, confirmation: null };
    return started;
  }).bind(this);

  stopLive(sessionId?: string): Effect.Effect<void> {
    const live = this.#live;
    if (!live || (sessionId !== undefined && live.sessionId !== sessionId)) return Effect.void;
    this.#live = null;
    return this.#options.liveVoice.stop(live.sessionId);
  }

  #liveAllowed(entry: SelectionWindow): boolean {
    return (
      entry === this.#selection &&
      entry.shown &&
      !entry.window.isDestroyed() &&
      entry.window.isVisible() &&
      entry.session?.kind === "quick" &&
      this.modeAvailable &&
      this.#workspace?.glide?.liveVoice === true
    );
  }

  #speak(entry: SelectionWindow, view: ScreenAssistantView): void {
    const live = this.#live;
    if (!live || live.entry !== entry) return;
    const confirmation = view.confirmation?.text ?? null;
    if (confirmation && confirmation !== live.confirmation) this.#options.liveVoice.say(live.sessionId, confirmation);
    live.confirmation = confirmation;
    if (!view.reply) live.reply = null;
    const reply = view.busy ? null : (view.reply?.text ?? null);
    if (!reply || reply === live.reply) return;
    live.reply = reply;
    this.#options.liveVoice.say(live.sessionId, reply);
  }

  #assistantFor(command: ScreenAssistantCommand): AssistantSession | undefined {
    const entry = this.#selection;
    const session = entry?.session;
    const workspace = this.#workspace;
    if (
      !entry?.shown ||
      !entry.window.isVisible() ||
      entry.confirming ||
      entry.snapshot ||
      session?.kind !== "quick" ||
      !workspace ||
      workspace.serverId !== session.serverId ||
      !this.modeAvailable ||
      !workspace.agents.some((agent) => agent.id === session.agentId) ||
      (command.kind === "accept" && !entry.window.isFocused())
    )
      throw new Error(sourceText("error.backend.windowUnavailable"));
    if (command.kind === "speech" && !session.includeScreen) return;
    if (command.kind === "say" && command.utteranceId !== undefined && !session.includeScreen)
      throw new Error(sourceText("error.backend.windowUnavailable"));
    if (!entry.assistant) {
      if (command.kind !== "say" && command.kind !== "prepare") return;
      entry.assistant = this.#options.createAssistant({
        panel: entry.window,
        workspace: { ...workspace, agentId: session.agentId },
        display: entry.display.bounds,
        workArea: relativeWorkArea(entry.display),
        cursor: () => this.#options.screen.getCursorScreenPoint(),
        capture: () => this.#captureFrame(session),
        published: (view) => this.#speak(entry, view),
        sharing: () =>
          entry === this.#selection &&
          entry.session === session &&
          session.includeScreen &&
          !entry.window.isDestroyed() &&
          entry.window.isVisible() &&
          this.modeAvailable,
      });
    }
    return entry.assistant;
  }

  readonly setIncludeScreen = Effect.fn("ScreenAsk.setIncludeScreen")(function* (
    this: ScreenAskWindowController,
    enabled: boolean,
  ) {
    const entry = this.#selection;
    if (entry?.opened && !entry.shown && enabled) yield* untilShown(entry.window);
    if (!entry?.shown || entry.session?.kind !== "quick" || entry.snapshot || !entry.window.isVisible()) return false;
    const session = entry.session;
    if (!enabled) {
      entry.assistant?.close();
      entry.assistant = undefined;
      entry.session = { ...session, includeScreen: false };
      return false;
    }
    const workspace = this.#workspace;
    const agent = workspace?.agents.find((item) => item.id === session.agentId);
    const savedApproval = workspace?.glide?.screen === true;
    if (
      !this.modeAvailable ||
      !agent ||
      workspace?.serverId !== session.serverId ||
      entry.confirming ||
      (!savedApproval && !entry.window.isFocused())
    )
      return false;
    if (session.includeScreen) return true;
    const approved = savedApproval || (yield* this.#confirm(entry, agent.name, workspace.serverName, null));
    if (!approved || entry.session !== session || !this.modeAvailable) return false;
    entry.assistant?.close();
    entry.assistant = undefined;
    entry.session = { ...session, includeScreen: true };
    this.assistantCommand({ kind: "prepare" });
    return true;
  }).bind(this);

  captureSession(): Effect.Effect<ScreenAskImage, Error> {
    return this.#captureFrame(undefined);
  }

  readonly #captureFrame = Effect.fn("ScreenAsk.captureFrame")(function* (
    this: ScreenAskWindowController,
    expected: SelectionWindow["session"],
  ) {
    const entry = this.#selection;
    if (
      !entry?.session ||
      (expected ? expected !== entry.session || !this.modeAvailable : entry.session.kind !== "area") ||
      entry.capturing ||
      entry.confirming ||
      !entry.window.isVisible() ||
      (entry.session.kind === "quick" ? !entry.session.includeScreen : !entry.imageSize)
    )
      return yield* Effect.fail(new Error(sourceText("error.backend.windowUnavailable")));
    const { session, imageSize, display, window } = entry;
    const panel = window.getBounds();
    entry.capturing = true;
    return yield* Effect.acquireUseRelease(
      this.#options
        .captureDisplay(String(display.id), session.kind === "quick")
        .pipe(Effect.mapError((error) => new Error(error.reason))),
      (image) => {
        if (entry !== this.#selection || entry.session !== session || !window.isVisible())
          return Effect.fail(new Error(sourceText("error.backend.windowUnavailable")));
        const current = window.getBounds();
        if (
          !isScreenAskImage(image) ||
          (imageSize && (image.width !== imageSize.width || image.height !== imageSize.height)) ||
          current.x !== panel.x ||
          current.y !== panel.y ||
          current.width !== panel.width ||
          current.height !== panel.height
        )
          return Effect.fail(new Error(sourceText("error.agent.screenCaptureFailed")));
        const region =
          session.kind === "quick"
            ? { area: { x: 0, y: 0, width: image.width, height: image.height }, covers: [] }
            : session;
        return Effect.sync(() => screenSessionImage(image, region, display.bounds, panel));
      },
      (image) =>
        Effect.sync(() => {
          image.bgra.fill(0);
        }),
    ).pipe(
      Effect.ensuring(
        Effect.sync(() => {
          entry.capturing = false;
          const compact = entry.pendingCompact;
          entry.pendingCompact = undefined;
          if (compact !== undefined && entry === this.#selection && !window.isDestroyed() && window.isVisible())
            this.setCompact(compact);
        }),
      ),
    );
  }).bind(this);

  setCompact(compact: boolean): void {
    const entry = this.#selection;
    if (!entry?.session || !entry.window.isVisible()) throw new Error(sourceText("error.backend.windowUnavailable"));
    if (entry.capturing) {
      entry.pendingCompact = compact;
      return;
    }
    const bounds = entry.window.getBounds();
    const center = { x: bounds.x + Math.round(bounds.width / 2), y: bounds.y + Math.round(bounds.height / 2) };
    const { workArea } = this.#options.screen.getDisplayNearestPoint(center);
    const size =
      entry.session.kind === "quick"
        ? compact
          ? QUICK_PANEL
          : QUICK_CONTROLS
        : compact
          ? COMPACT_PANEL
          : SESSION_PANEL;
    const width = Math.min(size.width, workArea.width);
    const height = Math.min(size.height, workArea.height);
    const x = Math.max(workArea.x, Math.min(center.x - Math.round(width / 2), workArea.x + workArea.width - width));
    const y = Math.max(workArea.y, Math.min(bounds.y, workArea.y + workArea.height - height));
    entry.window.setBounds({ x, y, width, height }, false);
  }

  stopControl(): Effect.Effect<void, Error> {
    const entry = this.#selection;
    if (!entry?.session || !entry.window.isVisible())
      return Effect.fail(new Error(sourceText("error.backend.windowUnavailable")));
    if (entry.session.kind === "quick") return entry.assistant?.stop() ?? Effect.void;
    return this.#options.stopControl(entry.session);
  }

  #clearDraft(): void {
    clearTimeout(this.#expiry);
    this.#expiry = undefined;
    this.#draft = null;
  }

  #dismiss(): void {
    const draft = this.#draft;
    this.close();
    if (draft) {
      this.#draft = draft;
      this.#expiry = setTimeout(() => this.#clearDraft(), DRAFT_LIFETIME_MS);
    }
  }

  interrupt(): void {
    const entry = this.#selection;
    if (!entry?.opened) {
      this.#clearDraft();
      return;
    }
    if (entry.sending) {
      this.#clearDraft();
      entry.closeAfterSend = true;
      entry.window.hide();
    } else this.close();
  }

  setSending(sending: boolean): void {
    const entry = this.#selection;
    if (!entry || entry.target || entry.session || entry.confirming || entry.snapshot || entry.sending === sending)
      return;
    entry.sending = sending;
    if (!sending && !entry.window.isVisible()) {
      this.#dismiss();
      this.#options.reportFailure("send");
    }
  }

  rememberDraft({ serverId, agentId, text }: ScreenAskDraft): void {
    const entry = this.#selection;
    if (!entry || entry.target || entry.session || entry.closeAfterSend || this.#workspace?.serverId !== serverId)
      return;
    if (!this.#workspace.agents.some((agent) => agent.id === agentId)) return;
    this.#clearDraft();
    if (text) this.#draft = { serverId, agentId, text };
  }

  showChat({ serverId, agentId, messageId, selection }: ScreenAskChat): void {
    const entry = this.#selection;
    const workspace = this.#workspace;
    if (
      !entry ||
      entry.target ||
      entry.confirming ||
      (entry.session && (entry.session.agentId !== agentId || entry.session.serverId !== serverId)) ||
      (!entry.window.isVisible() && !entry.sending) ||
      workspace?.serverId !== serverId ||
      !workspace.agents.some((agent) => agent.id === agentId)
    ) {
      throw new Error(sourceText("error.backend.windowUnavailable"));
    }
    const { bounds } = entry.display;
    if (
      (selection === null) !== (entry.session?.kind === "quick") ||
      (selection && (selection.x + selection.width > bounds.width || selection.y + selection.height > bounds.height))
    ) {
      throw new Error("The selection is outside the display.");
    }
    if (entry.closeAfterSend) {
      this.close();
      return;
    }
    this.#clearDraft();
    entry.sending = false;
    const target = { serverId, agentId, messageId };
    if (
      !entry.session &&
      workspace.agents.some((agent) => agent.id === agentId && agent.mainChat) &&
      this.#options.showInDock(target, entry.display.id)
    ) {
      this.close();
      return;
    }
    entry.target = target;
    if (!entry.session && selection) {
      const panel = screenAskPanel(relativeWorkArea(entry.display), selection, { width: 424, height: 384 });
      entry.window.setBounds({ ...panel, x: panel.x + bounds.x, y: panel.y + bounds.y }, false);
      entry.window.setMovable(true);
    }
    if (!sendToRenderer(this.#options.getMainWindow(), IPC_ENDPOINTS.screenAsk.watch, target)) {
      throw new Error(sourceText("error.backend.windowTemporarilyUnavailable"));
    }
    if (!entry.window.isVisible()) entry.window.showInactive();
  }

  openMainChat(): void {
    const main = this.#options.getMainWindow();
    const target = this.#selection?.target;
    if (!target || !main || !sendToRenderer(main, IPC_ENDPOINTS.screenAsk.focusChat, target)) {
      throw new Error(sourceText("error.backend.windowTemporarilyUnavailable"));
    }
    this.#options.presentMainWindow(main);
  }

  publishReplies(replies: ScreenAskReplies): void {
    const entry = this.#selection;
    const target = entry?.target;
    if (
      !entry ||
      !target ||
      target.serverId !== replies.serverId ||
      target.agentId !== replies.agentId ||
      target.messageId !== replies.messageId
    )
      return;
    sendToRenderer(entry.window, IPC_ENDPOINTS.screenAsk.replies, replies);
  }

  #forget(): void {
    const entry = this.#selection;
    if (entry?.opened !== false) this.#clearDraft();
    this.#selection = null;
    clearTimeout(entry?.deadline);
    entry?.abort.abort();
    if (entry?.shortcutPreview === "recording") this.#options.onShortcutRecording(false);
    entry?.assistant?.close();
    if (this.#live && this.#live.entry === entry) Effect.runFork(this.stopLive());
    if (entry?.shortcutPreview && this.available) {
      const restored = this.#shortcut.configure(this.#workspace?.shortcut ?? null);
      if (restored === "taken") this.#shortcut.configure(null);
      this.#modeShortcut.configure(this.modeAvailable ? (this.#workspace?.modeShortcut ?? null) : null);
    }
    if (entry?.snapshot) {
      Deferred.doneUnsafe(entry.snapshot, Effect.fail(new Error(sourceText("error.backend.windowUnavailable"))));
      entry.snapshot = null;
    }
    if (entry?.target) sendToRenderer(this.#options.getMainWindow(), IPC_ENDPOINTS.screenAsk.watch, null);
    this.#scheduleStandby();
  }

  close(): void {
    const window = this.#selection?.window;
    this.#forget();
    if (window && !window.isDestroyed()) window.destroy();
  }

  destroy(): void {
    this.#destroyed = true;
    this.#cancelStandby();
    this.#workspace = null;
    this.#shortcut.destroy();
    this.#modeShortcut.destroy();
    this.#shortcutListeners.clear();
    this.close();
  }
}

function untilShown(window: BrowserWindow): Effect.Effect<void> {
  return Effect.callback<void>((resume) => {
    const done = () => resume(Effect.void);
    window.once("show", done);
    window.once("closed", done);
    return Effect.sync(() => {
      window.off("show", done);
      if (!window.isDestroyed()) window.off("closed", done);
    });
  });
}

function glideAgentId(workspace: ScreenAskWorkspace): string | undefined {
  const chosen = workspace.glide?.agent;
  if (chosen?.serverId !== workspace.serverId) return undefined;
  return workspace.agents.some((agent) => agent.id === chosen.agentId) ? chosen.agentId : undefined;
}

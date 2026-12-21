import { randomUUID } from "node:crypto";
import {
  SCREEN_ASSISTANT_QUEUE_LIMIT,
  SCREEN_ASSISTANT_TEXT,
  SCREEN_INK_LIMIT,
  type ScreenAskImage,
  type ScreenAssistantCommand,
  type ScreenAssistantView,
  type ScreenInkMark,
} from "@openbot/contracts/ipc";
import {
  SCREEN_ASSISTANT_PROMPT_LIMIT,
  type ScreenAssistantAnswer,
  type ScreenReplyPreview,
} from "@openbot/contracts/team-protocol/screen-assistant-v1";
import type { AppTranslate } from "@openbot/i18n";
import { isFixedSourceText, sourceText } from "@openbot/i18n/source";
import { createOpenBotLogger, redactSecrets, toLogValue } from "@openbot/logging";
import { Cause, Deferred, Effect, Fiber, Result } from "effect";
import type { Point } from "electron";
import {
  type AnnotationSurface,
  buttonOutline,
  drawingOnly,
  outlineMark,
  outlineSelection,
  pointerSpot,
  pointMarks,
  previousPoint,
  type ScreenAnnotation,
  screenAnnotation,
  visiblePoint,
} from "./screen-assistant-annotation";
import {
  bindButtons,
  buttonLabel,
  buttonSequence,
  localButtons,
  namedButton,
  type ScreenButton,
} from "./screen-assistant-buttons";
import { editSamples, missingEdits } from "./screen-assistant-canvas";
import {
  type AssistantTarget,
  DriverRefusal,
  inputFollowsInOrder,
  keyboardFollow,
  needsSystemPointer,
  type PreparedClick,
  type ScreenAssistantDesktop,
  sameAssistantWindow,
  untilWindowReturns,
} from "./screen-assistant-desktop";
import { ScreenFrameHistory, type ScreenRegion, screenTiles, visualCheck } from "./screen-assistant-frames";
import type { ScreenInkProgress } from "./screen-assistant-ink-stream";
import { type LocalCommand, localCommand, navigationKey, scrollAction } from "./screen-assistant-local";
import { ScreenObservation } from "./screen-assistant-observation";
import {
  type AssistantAction,
  type AssistantContext,
  type AssistantImageSize,
  type AssistantPlan,
  type AssistantRequest,
  assistantPlan,
  assistantPrompt,
  clickInstruction,
  clickTargets,
  directClickCount,
  groupClicks,
  needsAssistantConfirmation,
  overlayCue,
  plainClick,
  pointerClick,
  pointPrompt,
  quickReply,
  refersToPointer,
  requestedLinkBrowser,
  voiceFiller,
} from "./screen-assistant-plan";
import {
  DEFAULT_REPLY_STYLE,
  placedReply,
  type ReplyLayout,
  type ReplyRequest,
  type ReplyStyle,
  readReplyRequest,
  replyLocation,
  replyRegions,
  screenReplyLayout,
} from "./screen-assistant-reply";
import { localShapes } from "./screen-assistant-shapes";
import { ScreenSpeech } from "./screen-assistant-speech";

const logger = createOpenBotLogger("screen-assistant");
const logsRequestText = !!process.env.ELECTRON_RENDERER_URL;

import { type ScreenTargetTracker, trackScreenTarget } from "./screen-assistant-tracking";

export interface ScreenAssistantOptions {
  surface: AnnotationSurface;
  linkBrowser?: () => string;
  desktop: Pick<
    ScreenAssistantDesktop,
    | "available"
    | "stopped"
    | "stop"
    | "front"
    | "buttons"
    | "checkButton"
    | "navigationWithoutField"
    | "containsPoints"
    | "focusAt"
    | "besidePopover"
    | "prepareClick"
    | "perform"
    | "finish"
  >;
  translate: AppTranslate;
  sharing: () => boolean;
  observe?: () => boolean;
  replyStyle?: ReplyStyle;
  capture: () => Effect.Effect<ScreenAskImage, Error>;
  encode: (image: ScreenAskImage, history: ScreenFrameHistory) => { jpeg: string; size: AssistantImageSize };
  prepare?: () => Effect.Effect<void>;
  step: (
    prompt: string,
    image: string | undefined,
    drawing?: ScreenInkProgress,
  ) => Effect.Effect<ScreenAssistantAnswer, Error>;
  preview: (spot: Point | null) => void;
  publish: (view: ScreenAssistantView, prepare?: boolean) => void;
  dispose: () => void;
}

interface QueuedRequest extends AssistantRequest {
  utteranceId?: number;
  annotation: ScreenAnnotation | null;
  replyRequest: ReplyRequest | null;
  pointer: Point | null;
}

interface PendingInk {
  target: AssistantTarget | null;
  screen: boolean;
  marks: ScreenInkMark[];
  preview?: (ScreenReplyPreview & ReplyLayout) | null;
}

interface TrackedPointer {
  window: AssistantTarget;
  tracker: ScreenTargetTracker;
  mark: ScreenInkMark;
  button?: string;
}

interface PointQuestion {
  request: string;
  question: string;
  annotation: ScreenAnnotation;
  window: AssistantTarget | null;
}

interface PendingAction {
  requestId: string;
  plan: AssistantPlan;
  target: AssistantTarget;
  buttons: readonly (ScreenButton | undefined)[];
  expires: number;
  unchanged?: ReturnType<typeof visualCheck>;
}

const APPROVAL_MS = 60_000;
const MAX_STEPS = 48;
const EDITOR_LETTER_WIDTH = 10;
const WINDOW_RECOVERIES = 2;
const WINDOW_CHANGED =
  "The screen or the front window changed before Glide finished the last step. Some input of that step may have been sent. Inspect this fresh picture and continue the request. If the right window is not in front, focus its app yourself.";
const INPUT_REFUSED =
  "The computer did not accept the last step. Some input of that step may have been sent. Inspect this fresh picture and continue the request with another safe method. Do not repeat input that already had its effect.";
const DRAWING_COVERED =
  "Your drawing starts, ends or writes on a button, so Glide drew nothing. Glide only selected the drawing tool, because an empty board hides its welcome buttons then. Inspect this fresh picture and plan the drawing again. Keep the position if the buttons are gone. Otherwise draw in an area without buttons.";
const UNREADABLE_ANSWER =
  "Your last answer to this request did not have a valid format or used something that is not permitted here, so nothing was sent or shown. Answer again and follow each format rule below exactly.";
const WATCH_SAMPLE_MS = 550;
const FIRST_WATCH_SAMPLE_MS = 90;
const UNCHANGED_SAMPLES = 20;
const initialView = (): ScreenAssistantView => ({
  busy: false,
  title: "",
  model: "",
  reply: null,
  marks: [],
  error: null,
  confirmation: null,
});

const failed = () => new Error(sourceText("error.computerUse.assistantFailed"));

function withoutTeardownWait<A, E>(work: Effect.Effect<A, E>): Effect.Effect<A, E> {
  return Effect.uninterruptibleMask((restore) =>
    Effect.forkDetach(work, { startImmediately: true, uninterruptible: false }).pipe(
      Effect.flatMap((fiber) =>
        restore(Fiber.join(fiber)).pipe(Effect.onInterrupt(() => Effect.sync(() => fiber.interruptUnsafe()))),
      ),
    ),
  );
}

function overlayCanvas({ width, height }: AssistantImageSize) {
  const longSide = Math.round((10 * Math.max(width, height)) / Math.min(width, height)) * 100;
  return width >= height ? { width: longSide, height: 1000 } : { width: 1000, height: longSide };
}

function windowPixels(
  { display }: AnnotationSurface,
  { bounds }: AssistantTarget,
  { width, height }: AssistantImageSize,
) {
  const horizontal = (x: number) => Math.round(Math.max(0, Math.min(width, ((x - display.x) * width) / display.width)));
  const vertical = (y: number) =>
    Math.round(Math.max(0, Math.min(height, ((y - display.y) * height) / display.height)));
  return {
    x: horizontal(bounds.x),
    y: vertical(bounds.y),
    x2: horizontal(bounds.x + bounds.width),
    y2: vertical(bounds.y + bounds.height),
  };
}

function visibleRegion({ display, panel }: AnnotationSurface, { bounds }: AssistantTarget, region: ScreenRegion) {
  const x = display.x + (region.x * display.width) / 1000;
  const y = display.y + (region.y * display.height) / 1000;
  const right = display.x + (region.x2 * display.width) / 1000;
  const bottom = display.y + (region.y2 * display.height) / 1000;
  if (x < bounds.x || y < bounds.y || right > bounds.x + bounds.width || bottom > bounds.y + bounds.height)
    return false;
  const mask = panel();
  return !mask || x >= mask.x + mask.width || y >= mask.y + mask.height || right <= mask.x || bottom <= mask.y;
}

function renderPlan(
  style: ReplyStyle,
  view: ScreenAssistantView,
  plan: AssistantPlan & ReplyLayout,
  showPointer = true,
): ScreenAssistantView {
  const marks = new Map((plan.clear ? [] : view.marks).map((mark) => [mark.id, mark]));
  for (const id of plan.remove ?? []) marks.delete(id);
  const pointer = showPointer && plan.marks?.findLast((mark) => mark.kind === "pointer");
  if (pointer || plan.actions) {
    for (const [id, mark] of marks) if (mark.kind === "pointer") marks.delete(id);
  }
  for (const mark of plan.marks ?? []) {
    if (mark.kind !== "pointer") marks.set(mark.id, mark);
    else if (mark === pointer && !plan.actions)
      marks.set(mark.id, { id: mark.id, kind: mark.kind, x: mark.x, y: mark.y });
  }
  const visible = [...marks.values()].slice(-SCREEN_INK_LIMIT);
  return {
    ...view,
    title: plan.title ?? view.title,
    marks: visible,
    reply: placedReply(view, plan, visible, style),
  };
}

function phrase(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?]+$/gu, "")
    .trim();
}

function opensOnePage(plan: AssistantPlan): boolean {
  return (
    (plan.mode === "continue" || plan.mode === "done" || plan.mode === "confirm") &&
    plan.actions?.length === 1 &&
    plan.actions[0]?.kind === "open"
  );
}

function replyOnly(plan: AssistantPlan): boolean {
  return !plan.actions && !plan.edits && !plan.marks?.length && !plan.clear && !plan.remove?.length;
}

function actionResult(actions: readonly AssistantAction[], summary: string | undefined, changed: boolean): string {
  const pages = actions.flatMap((action) => (action.kind === "open" ? [action.url] : []));
  if (pages.length === actions.length)
    return `Sent ${pages.join(" and ")} to the configured browser. Do not open it again. Check the latest picture before reporting success.`;
  const sent = summary?.replace(/[.\s]+$/u, "");
  return `Input sent${sent ? `: ${sent}` : ""}. ${changed ? "Visible change detected. " : ""}Check the current screen before assuming success.`;
}

export class ScreenAssistant {
  readonly #options: ScreenAssistantOptions;
  readonly #replyStyle: ReplyStyle;
  readonly #observation: ScreenObservation;
  readonly #speech: ScreenSpeech;
  #view = initialView();
  #activity = "";
  #request = "";
  #source: "voice" | "typed" = "typed";
  #memory = "";
  #pendingRequest: { text: string; browser?: string } | null = null;
  #pointQuestion: PointQuestion | null = null;
  #recent: string[] = [];
  #result = "";
  #undrawn = "";
  #pending: PendingAction | null = null;
  #expiry: ReturnType<typeof setTimeout> | undefined;
  #active: Fiber.Fiber<void> | null = null;
  #preparing: Fiber.Fiber<void> | null = null;
  #stopping: Deferred.Deferred<void> | null = null;
  readonly #queue: QueuedRequest[] = [];
  readonly #privateMarks = new WeakSet<ScreenInkMark>();
  #ink: PendingInk | null = null;
  #tracked: TrackedPointer | null = null;
  #userPointer: Point | null = null;
  #cleared = 0;
  #pointerHidden = 0;
  #replyHidden = 0;
  #preview: Point | null = null;
  #canvasCursor = false;
  #suppressPreview = false;
  #target: AssistantTarget | null = null;
  #watching = false;
  #pace: { intervalMs: number; changed: Deferred.Deferred<void> } | null = null;
  #updates = "";
  #following = false;
  #revision = 0;
  #closed = false;

  constructor(options: ScreenAssistantOptions) {
    this.#options = options;
    this.#replyStyle = options.replyStyle ?? DEFAULT_REPLY_STYLE;
    this.#speech = new ScreenSpeech(options);
    this.#observation = new ScreenObservation({
      allowed: () =>
        !this.#closed && !this.#stopping && options.sharing() && options.desktop.available() && !!options.observe?.(),
      front: () => options.desktop.front(),
      capture: options.capture,
      panel: options.surface.panel,
      tracking: () => !!this.#tracked,
      changedFrame: (target, image) => this.#locatePointer(target, image),
      changedWindow: (window) => {
        this.#speech.changedWindow(window);
        if (this.#tracked && (!window || !sameAssistantWindow(this.#tracked.window, window))) this.#hidePointer();
        if (this.#ink?.target && (!window || !sameAssistantWindow(this.#ink.target, window))) {
          this.#ink = null;
          this.#show({});
        }
        if (this.#preview && this.#target && (!window || !sameAssistantWindow(this.#target, window))) {
          this.#suppressPreview = true;
          this.#previewAt(null);
        }
      },
    });
  }

  get usesCanvasCursor(): boolean {
    return this.#canvasCursor;
  }

  #show(change: Partial<ScreenAssistantView>): void {
    this.#view = { ...this.#view, ...change, queued: this.#queue.length };
    const position = this.#view.reply?.position;
    if (position?.kind === "mark" && !this.#view.marks.some((mark) => mark.id === position.id))
      this.#view.reply = placedReply(this.#view, { mode: "done" }, this.#view.marks, this.#replyStyle);
    if (this.#tracked && !this.#view.marks.includes(this.#tracked.mark)) {
      this.#tracked.tracker.dispose();
      this.#tracked = null;
    }
    if (this.#closed) return;
    if (this.#ink && (!this.#view.busy || this.#view.error || this.#ink.screen !== this.#options.sharing()))
      this.#ink = null;
    const ink = this.#ink;
    const next =
      ink && (ink.marks.length || ink.preview)
        ? renderPlan(this.#replyStyle, this.#view, { mode: "done", marks: ink.marks, ...ink.preview })
        : this.#view;
    this.#options.publish(next.busy && !next.title && this.#activity ? { ...next, title: this.#activity } : next);
  }

  #previewAt(spot: Point | null): void {
    const next =
      spot && !this.#suppressPreview && this.#options.sharing() && visiblePoint(this.#options.surface, spot)
        ? { x: spot.x, y: spot.y }
        : null;
    if (next?.x === this.#preview?.x && next?.y === this.#preview?.y) return;
    this.#preview = next;
    if (!this.#closed) this.#options.preview(next);
  }

  #locatePointer(window: AssistantTarget, frame: ScreenAskImage): Point | null {
    const current = this.#tracked;
    if (!current) return null;
    const { surface, desktop, observe, sharing } = this.#options;
    const point =
      sharing() && observe?.() && desktop.available() && sameAssistantWindow(window, current.window)
        ? current.tracker.locate(frame)
        : null;
    if (!point || !visiblePoint(surface, point) || !desktop.containsPoints([{ kind: "click", ...point }], window)) {
      this.#hidePointer();
      return null;
    }
    const before = current.mark;
    if (before.x !== point.x || before.y !== point.y) {
      current.mark = { ...before, ...point };
      this.#show({ marks: this.#view.marks.map((mark) => (mark === before ? current.mark : mark)) });
    }
    return point;
  }

  #hidePointer(): void {
    const marks = this.#view.marks.filter((mark) => mark.kind !== "pointer");
    if (marks.length !== this.#view.marks.length) this.#show({ marks });
  }

  #forgetApproval(): void {
    this.#pending = null;
    clearTimeout(this.#expiry);
    this.#expiry = undefined;
  }

  #dismissPointQuestion(): void {
    if (!this.#pointQuestion) return;
    this.#pointQuestion = null;
    this.#show({ reply: null });
  }

  #record(text: string): void {
    this.#recent = [...this.#recent, text.slice(0, 600)].slice(-8);
  }

  prepareOverlay(): void {
    if (!this.#closed) this.#options.publish(this.#view, true);
  }

  command(command: ScreenAssistantCommand): void {
    if (this.#closed) return;
    if (command.kind === "speech") {
      if (!this.#stopping) {
        this.#speech.signal(command, !this.#active && !this.#pending);
        if (command.phase === "end" && this.#options.sharing()) this.#observation.refresh();
      }
      return;
    }
    if (command.kind === "prepare") {
      this.#observation.start();
      this.prepareOverlay();
      if (this.#options.prepare && !this.#preparing && !this.#active && !this.#stopping) {
        const fiber = Effect.runFork(this.#options.prepare());
        this.#preparing = fiber;
        fiber.addObserver(() => {
          if (this.#preparing === fiber) this.#preparing = null;
        });
      }
      return;
    }
    if (command.kind === "clearQueue") {
      this.#queue.length = 0;
      this.#show({});
      return;
    }
    if (command.kind === "clear") {
      this.#cleared++;
      this.#ink = null;
      this.#pointQuestion = null;
      this.#suppressPreview = true;
      this.#previewAt(null);
      this.#show({ reply: null, marks: [], error: null });
      return;
    }
    if (command.kind !== "say") {
      this.#decide(command.requestId, command.kind === "accept");
      return;
    }
    const utteranceId = command.voice ? command.utteranceId : undefined;
    const surface = this.#speech.surface(utteranceId);
    const text = redactSecrets(command.text.trim());
    const words = phrase(text);
    if (command.voice && voiceFiller(words, Boolean(this.#pendingRequest))) {
      logger.info("Glide ignored a voice filler.", { chars: text.length });
      return;
    }
    if (/^(?:clear|cancel) (?:the )?(?:queue|waiting requests)$/u.test(words)) {
      this.command({ kind: "clearQueue" });
      return;
    }
    if (
      /^(?:stop|stop now|stop (?:drawing|playing|watching|working)|cancel task|pause task|stop everything|cancel all)$/u.test(
        words,
      )
    ) {
      Effect.runFork(this.stop());
      return;
    }
    if (this.#pace) {
      const rate = /^(?:faster|go faster|speed up|double (?:the )?speed)$/u.test(words)
        ? 0.5
        : /^(?:slower|go slower|slow down|half (?:the )?speed)$/u.test(words)
          ? 2
          : 1;
      if (rate !== 1) {
        this.#pace.intervalMs = Math.max(100, Math.min(10_000, this.#pace.intervalMs * rate));
        Deferred.doneUnsafe(this.#pace.changed, Effect.void);
        this.#pace.changed = Deferred.makeUnsafe();
        return;
      }
    }
    const send = /^(?:go ahead and send it|yes,? send it)$/u.test(words);
    const approve = send || /^(?:confirm action|yes,? confirm|go ahead and do it)$/u.test(words);
    if (this.#pending) {
      if (send && !/\bsend(?:ing)?\b/iu.test(this.#pending.plan.summary ?? "")) return;
      if (approve) {
        this.#decide(this.#pending.requestId, true);
        return;
      }
      if (/^(?:no|never mind|cancel|don't|do not)$/u.test(words)) {
        this.#decide(this.#pending.requestId, false);
        return;
      }
    }
    if (
      /^(?:(?:clear|remove|hide) (?:the |all )?(?:overlay|annotations|drawings|labels|marks|points|dots)|get rid of (?:it|that))$/u.test(
        overlayCue(text),
      )
    ) {
      this.command({ kind: "clear" });
      return;
    }
    if (/^(?:hide|remove|dismiss) (?:the |your )?(?:cursor|pointer)$/u.test(overlayCue(text))) {
      this.#pointerHidden++;
      if (this.#pointQuestion?.annotation.kind === "pointer") this.#dismissPointQuestion();
      this.#suppressPreview = true;
      this.#previewAt(null);
      this.#hidePointer();
      return;
    }
    if (
      /^(?:hide|clear|remove|dismiss) (?:the |your )?(?:reply|answer|response|reply bubble)$/u.test(overlayCue(text))
    ) {
      this.#replyHidden++;
      if (this.#ink) this.#ink.preview = null;
      this.#pointQuestion = null;
      this.#show({ reply: null, error: null });
      return;
    }
    if (/^(?:undo|erase|remove|clear) (?:the )?last (?:annotation|mark|drawing|point)$/u.test(overlayCue(text))) {
      if (this.#ink?.marks.length) {
        this.#cleared++;
        this.#ink = null;
        this.#show({});
        return;
      }
      const last = this.#view.marks.findLast((mark) => mark.kind !== "pointer");
      this.#show({ marks: this.#view.marks.filter((mark) => mark !== last), error: null });
      return;
    }
    if (this.#view.busy && approve) return;
    if (this.#pointQuestion && /^(?:no|never mind|nevermind|cancel|scratch that)$/u.test(words)) {
      this.#dismissPointQuestion();
      return;
    }
    if (this.#view.busy && /^(?:cancel|never mind|nevermind|scratch that|wait|hold on)$/u.test(words)) {
      Effect.runFork(this.stop());
      return;
    }
    const correction = /^(?:actually|instead|correction|scratch that|no,|wait,|stop,)(?:[,.!]?\s|$)/u.test(words);
    const sharing = this.#options.sharing();
    const replyRequest = readReplyRequest(text, surface);
    const subject = replyRequest?.kind === "answer" ? (replyRequest.text ?? text) : text;
    const annotation = screenAnnotation(subject, surface, {
      sharing,
      control: sharing && this.#options.desktop.available(),
    });
    const request: QueuedRequest = {
      text,
      source: command.voice ? "voice" : "typed",
      ...(utteranceId !== undefined ? { utteranceId } : {}),
      annotation,
      replyRequest,
      pointer: sharing && refersToPointer(text) ? pointerSpot(surface) : null,
    };
    logger.info("Glide received a request.", {
      source: request.source,
      chars: text.length,
      busy: this.#view.busy,
      queued: this.#queue.length,
      correction,
      ...(logsRequestText ? { text: redactSecrets(text) } : {}),
    });
    if ((this.#view.busy || this.#pending) && !correction && !this.#watching) {
      if (this.#queue.length >= SCREEN_ASSISTANT_QUEUE_LIMIT)
        throw new Error(sourceText("error.computerUse.queueFull"));
      this.#queue.push(request);
      this.#show({});
      return;
    }
    this.#activity = this.#status(request);
    if (correction || this.#watching) {
      this.#following = false;
      this.#dismissPointQuestion();
    }
    if (this.#view.busy || this.#pending) {
      this.#queue.length = 0;
      this.#forgetApproval();
      this.#source = request.source;
      if (correction) {
        const replacement = text.replace(/^(?:actually|instead|correction|scratch that|no|wait|stop)[,.!]?\s+/iu, "");
        const local =
          this.#requestedReply(replyRequest) ??
          localShapes(replacement, surface, this.#view.marks) ??
          quickReply(replacement, this.#view.reply);
        if (local) {
          this.#watching = false;
          this.#updates = "";
          this.#pendingRequest = null;
          this.#start(Effect.void, local);
          return;
        }
      }
      if (request.annotation) {
        this.#watching = false;
        this.#updates = "";
        this.#start(this.#annotate(text, request.annotation, undefined, utteranceId, replyRequest));
        return;
      }
      if (request.pointer) this.#userPointer = request.pointer;
      this.#updates = [this.#updates, text].filter(Boolean).join("\n").slice(-SCREEN_ASSISTANT_TEXT);
      this.#start(this.#recovered(this.#loop(this.#updates, false, utteranceId, replyRequest)));
      return;
    }
    this.#target = null;
    if (this.#stopping) {
      this.#start(Deferred.await(this.#stopping).pipe(Effect.andThen(() => this.#begin(request) ?? Effect.void)));
      return;
    }
    const task = this.#begin(request);
    if (task) this.#start(task);
  }

  #status({ text, annotation }: QueuedRequest) {
    const { translate, sharing } = this.#options;
    if (annotation?.question && sharing()) return translate("agent.screenAsk.live.checking");
    if (sharing() && (annotation?.target === "locate" || clickInstruction(text)))
      return translate("agent.screenAsk.live.finding");
    if (drawingOnly(text) || (!sharing() && /\b(?:draw|sketch|annotate)\b/iu.test(text)))
      return translate("agent.screenAsk.live.drawing");
    return sharing() ? translate("agent.screenAsk.live.checking") : "";
  }

  #localOverlay(overlay: AssistantPlan, view = this.#view) {
    if (overlay.reply !== undefined) this.#pointQuestion = null;
    const next = renderPlan(this.#replyStyle, { ...view, error: null }, overlay);
    if (!this.#options.sharing()) {
      for (const mark of overlay.marks ?? []) {
        const visible = next.marks.find((entry) => entry.id === mark.id);
        if (visible) this.#privateMarks.add(visible);
      }
    }
    this.#show(next);
  }

  #requestedReply(request: ReplyRequest | null): AssistantPlan | null {
    if (!request || request.kind === "answer" || (request.kind === "move" && !this.#view.reply)) return null;
    const replyPosition = replyLocation(request, this.#view.marks);
    if (!replyPosition && request.location !== "auto") return null;
    return {
      mode: "done",
      ...(replyPosition ? { replyPosition } : {}),
      ...(request.text ? { reply: request.text } : {}),
    };
  }

  #begin({ text, source, annotation, utteranceId, replyRequest, pointer }: QueuedRequest) {
    this.#observation.start();
    this.#watching = false;
    this.#updates = "";
    if (replyRequest && replyRequest.kind !== "answer") {
      const local = this.#requestedReply(replyRequest);
      if (local) {
        this.#localOverlay(local);
        return null;
      }
      return Effect.fail(new Error(sourceText("error.computerUse.markPosition")));
    }
    this.#userPointer = pointerClick(text) && this.#tracked ? null : pointer;
    if (pointerClick(text) && !this.#userPointer) {
      if (!this.#tracked) return Effect.fail(new Error(sourceText("error.computerUse.changed")));
      if (this.#tracked.button) return this.#clickPointer(this.#tracked, text);
      this.#target = this.#tracked.window;
      this.#following = false;
    }
    if (this.#following && source === "voice") {
      if (annotation) return this.#annotate(text, annotation, undefined, utteranceId, replyRequest);
      this.#source = source;
      let update = text;
      while (this.#queue[0]?.source === "voice" && !this.#queue[0].annotation && !this.#queue[0].replyRequest) {
        const joined = `${update}\n${this.#queue[0].text}`;
        if (joined.length > SCREEN_ASSISTANT_TEXT) break;
        update = joined;
        this.#queue.shift();
      }
      if (update !== text) this.#show({});
      return this.#recovered(this.#loop(update, false, utteranceId, replyRequest));
    }
    this.#following = false;
    const question = this.#pointQuestion;
    const overlay =
      (!question && !this.#pendingRequest ? localShapes(text, this.#options.surface, this.#view.marks) : null) ??
      quickReply(
        text,
        (this.#pendingRequest || question) && !/\bthe (?:text|reply)\b/iu.test(text) ? null : this.#view.reply,
        source === "voice" ? () => this.#options.translate("agent.screenAsk.live.heard") : undefined,
      );
    if (overlay) {
      this.#localOverlay(overlay);
      return null;
    }
    this.#dismissPointQuestion();
    const control = this.#options.sharing() && this.#options.desktop.available();
    if (annotation) {
      this.#source = source;
      return this.#annotate(text, annotation, undefined, utteranceId, replyRequest);
    }
    const command = control ? localCommand(text, !!this.#pendingRequest || !!question) : null;
    if (question && !command && !clickInstruction(text)) return this.#annotate(text, question.annotation, question);
    if (this.#request) {
      this.#record(`User: ${this.#request}`);
      if (this.#view.reply) this.#record(`Assistant: ${this.#view.reply.text}`);
    }
    this.#source = source;
    this.#request = text;
    this.#result = "";
    if (command) {
      this.#pendingRequest = null;
      this.#hidePointer();
      return this.#drive(command);
    }
    this.#watching = /^(?:watch|monitor|follow the action)\b/iu.test(text);
    return this.#recovered(this.#loop(null, false, utteranceId, replyRequest));
  }

  #decide(requestId: string, approved: boolean): void {
    const pending = this.#pending;
    if (!pending || pending.requestId !== requestId) return;
    this.#forgetApproval();
    if (!approved || !this.#options.sharing() || pending.expires <= Date.now()) {
      this.#queue.length = 0;
      this.#result = "Cancelled. No action was authorized.";
      this.#show({ busy: false, title: "", confirmation: null });
      return;
    }
    this.#start(
      this.#recovered(
        this.#approve(pending).pipe(
          Effect.andThen(() => {
            this.#result = `The user approved this exact step. Input sent: ${pending.plan.summary}`;
            this.#record(this.#result);
            return this.#loop(null, true);
          }),
        ),
        true,
      ),
    );
  }

  readonly #approve = Effect.fn("ScreenAssistant.approve")(function* (this: ScreenAssistant, pending: PendingAction) {
    if (pending.unchanged) {
      yield* this.#front(true);
      this.#observation.invalidate();
      if (!(yield* this.#withFrame((frame) => pending.unchanged?.(frame, false)))) {
        return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      }
    }
    return yield* this.#execute(pending.plan, pending.target, { confirmed: true, buttons: pending.buttons });
  });

  #recovered(task: Effect.Effect<void, Error>, verify = false, left = WINDOW_RECOVERIES): Effect.Effect<void, Error> {
    return task.pipe(
      Effect.catch((error) => {
        const refused = error instanceof DriverRefusal;
        if (
          left <= 0 ||
          !(refused || error.message === sourceText("error.computerUse.changed")) ||
          this.#pending ||
          !this.#options.sharing() ||
          this.#options.desktop.stopped()
        )
          return Effect.fail(error);
        logger.info("Glide looks again after an interrupted step.", { left, refused });
        this.#target = null;
        this.#previewAt(null);
        this.#observation.invalidate();
        this.#result = `${refused ? INPUT_REFUSED : WINDOW_CHANGED}${this.#undrawn}`;
        return this.#recovered(this.#loop(null, verify), verify, left - 1);
      }),
    );
  }

  #start(task: Effect.Effect<void, Error>, replacement?: AssistantPlan): void {
    this.#pace = null;
    this.#previewAt(null);
    this.#suppressPreview = false;
    this.#ink = null;
    this.#undrawn = "";
    const revision = ++this.#revision;
    const before = this.#active;
    const active = { ...this.#view, busy: true, error: null, confirmation: null, progress: null, title: "" };
    if (replacement) this.#localOverlay(replacement, active);
    else this.#show(active);
    const work = this.#drain(task, revision);
    const run = before ? Fiber.interrupt(before).pipe(Effect.andThen(work)) : work;
    const fiber = Effect.runFork(
      run.pipe(
        Effect.catchCause((cause) =>
          Effect.sync(() => {
            if (revision !== this.#revision || Cause.hasInterruptsOnly(cause)) return;
            const failure = Cause.findError(cause);
            logger.warn("A Glide task failed.", toLogValue(Cause.squash(cause)));
            const message =
              Result.isSuccess(failure) && isFixedSourceText(failure.success.message)
                ? failure.success.message
                : failed().message;
            this.#following = false;
            this.#queue.length = 0;
            this.#show({ error: message });
          }),
        ),
        Effect.ensuring(
          Effect.sync(() => {
            if (revision !== this.#revision) return;
            this.#active = null;
            this.#previewAt(null);
            this.#options.desktop.finish();
            this.#pace = null;
            this.#updates = "";
            this.#watching = false;
            if (!this.#pending) this.#target = null;
            this.#show({ busy: false, progress: null, title: this.#pending ? this.#view.title : "" });
          }),
        ),
      ),
    );
    if (revision === this.#revision && this.#view.busy) this.#active = fiber;
  }

  #step(...input: Parameters<ScreenAssistantOptions["step"]>) {
    return withoutTeardownWait(this.#options.step(...input));
  }

  readonly #drain = Effect.fn("ScreenAssistant.drain")(function* (
    this: ScreenAssistant,
    task: Effect.Effect<void, Error>,
    revision: number,
  ) {
    yield* task;
    while (revision === this.#revision && !this.#pending && this.#queue.length) {
      const request = this.#queue.shift();
      if (!request) return;
      this.#previewAt(null);
      this.#suppressPreview = false;
      this.#activity = this.#status(request);
      this.#show({ progress: null, title: "" });
      const next = this.#begin(request);
      if (next) yield* next;
    }
  });

  readonly #front = Effect.fn("ScreenAssistant.front")(function* (this: ScreenAssistant, check: boolean) {
    const current = yield* this.#options.desktop.front();
    if (check && this.#target && (!current || !sameAssistantWindow(this.#target, current)))
      return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
    this.#target = current;
    return current;
  });

  readonly #annotate = Effect.fn("ScreenAssistant.annotate")(function* (
    this: ScreenAssistant,
    text: string,
    annotation: ScreenAnnotation,
    previous?: PointQuestion,
    utteranceId?: number,
    replyRequest?: ReplyRequest | null,
  ) {
    const { surface, desktop, sharing } = this.#options;
    const cleared = this.#cleared;
    const hidden = this.#pointerHidden;
    const replyHidden = this.#replyHidden;
    const target =
      annotation.target === "last" || annotation.target === "pointer"
        ? previousPoint(this.#view.marks, annotation.target)
        : annotation.target;
    let spot = typeof target === "object" ? target : undefined;
    let trackWindow: AssistantTarget | null = null;
    let original: ReturnType<typeof screenTiles> | undefined;
    let trackButton: ScreenButton | undefined;
    if (target === "locate") {
      this.#hidePointer();
      if (!sharing()) return yield* Effect.fail(new Error(sourceText("error.computerUse.findTarget")));
      const window = desktop.available() ? yield* this.#front(true) : null;
      if (annotation.kind === "pointer" && this.#options.observe?.()) trackWindow = window;
      if (previous?.window && (!window || !sameAssistantWindow(previous.window, window)))
        return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      if (desktop.stopped()) return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
      let button: ScreenButton | undefined;
      if (window && annotation.label && !previous) {
        const prepared = this.#speech.controls.take(utteranceId, window, [annotation.label], (point) =>
          visiblePoint(surface, point),
        );
        if (!prepared) return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
        button = prepared[0] ?? namedButton(yield* desktop.buttons(window), annotation.label) ?? undefined;
      }
      if (window && button) {
        if (
          annotation.kind === "pointer" &&
          cleared === this.#cleared &&
          hidden === this.#pointerHidden &&
          !desktop.stopped()
        )
          this.#previewAt(button.center);
        const checked = yield* desktop.checkButton(window, button);
        if (!sharing() || desktop.stopped())
          return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
        spot = checked.center;
        if (trackWindow && localButtons([checked], [checked.name], (point) => visiblePoint(surface, point)).length)
          trackButton = checked;
      } else {
        const image = yield* this.#withFrame((frame) => {
          if (trackWindow) original = screenTiles(frame);
          return this.#options.encode(frame, new ScreenFrameHistory());
        });
        if (!sharing() || desktop.stopped())
          return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
        const request = previous?.request ?? text;
        const clarification = previous ? { question: previous.question, answer: text } : undefined;
        const answer = yield* this.#step(pointPrompt(request, image.size, clarification), image.jpeg);
        if (!sharing() || desktop.stopped())
          return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
        const plan = assistantPlan(redactSecrets(answer.text), image.size, "point");
        if (!plan) return yield* Effect.fail(failed());
        this.#show({ model: answer.model });
        if (plan.mode === "ask" && plan.reply) {
          this.#queue.length = 0;
          if (
            cleared !== this.#cleared ||
            replyHidden !== this.#replyHidden ||
            (annotation.kind === "pointer" && hidden !== this.#pointerHidden)
          )
            return;
          this.#following = false;
          this.#pendingRequest = null;
          this.#pointQuestion = { request, question: plan.reply, annotation, window };
          this.#show(renderPlan(this.#replyStyle, this.#view, { mode: "ask", reply: plan.reply }));
          return;
        }
        if (window) yield* this.#front(true);
        if (!sharing() || desktop.stopped())
          return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
        const mark = plan.marks?.[0];
        if (mark) {
          spot = { x: mark.x, y: mark.y };
          if (
            annotation.kind === "pointer" &&
            cleared === this.#cleared &&
            hidden === this.#pointerHidden &&
            !desktop.stopped()
          )
            this.#previewAt(spot);
        }
      }
    }
    if (cleared !== this.#cleared) return;
    if (!spot || !visiblePoint(surface, spot))
      return yield* Effect.fail(new Error(sourceText("error.computerUse.markPosition")));
    const marks = pointMarks(annotation, spot, surface.display, randomUUID()).filter(
      (mark) => mark.kind !== "pointer" || hidden === this.#pointerHidden,
    );
    if (annotation.question) {
      if (hidden !== this.#pointerHidden) return;
      return yield* this.#answerAt(text, annotation.question, spot, marks, replyRequest);
    }
    const next = renderPlan(this.#replyStyle, this.#view, { mode: "done", marks });
    if (!sharing()) {
      for (const mark of next.marks) if (marks.some((added) => added.id === mark.id)) this.#privateMarks.add(mark);
    }
    const mark = next.marks.find((entry) => entry.kind === "pointer");
    if (
      trackWindow &&
      mark &&
      hidden === this.#pointerHidden &&
      sharing() &&
      this.#options.observe?.() &&
      desktop.containsPoints([{ kind: "click", x: mark.x, y: mark.y }], trackWindow)
    ) {
      const check = original && visualCheck(original, [[mark]]);
      const tracker = yield* this.#withFrame((frame) => {
        if (check && !check(frame, false)) return false;
        const size = trackButton && {
          width: (trackButton.bounds.width * frame.width) / surface.display.width,
          height: (trackButton.bounds.height * frame.height) / surface.display.height,
        };
        return trackScreenTarget(frame, mark, size);
      });
      if (
        cleared !== this.#cleared ||
        hidden !== this.#pointerHidden ||
        !sharing() ||
        !this.#options.observe?.() ||
        desktop.stopped()
      ) {
        if (tracker) tracker.dispose();
        return;
      }
      if (tracker === false) {
        return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      }
      if (tracker) {
        this.#tracked = { tracker, mark, window: trackWindow, ...(trackButton ? { button: trackButton.name } : {}) };
        this.#observation.refresh();
      }
    }
    this.#show(next);
  });

  readonly #answerAt = Effect.fn("ScreenAssistant.answerAt")(function* (
    this: ScreenAssistant,
    text: string,
    question: string,
    spot: Point,
    marks: ScreenInkMark[],
    replyRequest?: ReplyRequest | null,
  ) {
    const { sharing, desktop, surface } = this.#options;
    const cleared = this.#cleared;
    const hidden = this.#pointerHidden;
    const replyHidden = this.#replyHidden;
    const requested = replyRequest ? replyLocation(replyRequest, this.#view.marks) : null;
    if (!sharing()) return yield* Effect.fail(new Error(sourceText("error.computerUse.findTarget")));
    const target = desktop.available() ? yield* this.#front(false) : null;
    if (!sharing() || desktop.stopped() || cleared !== this.#cleared || hidden !== this.#pointerHidden) return;
    const ink: PendingInk = { screen: true, target, marks };
    this.#ink = ink;
    this.#previewAt(spot);
    this.#show({});
    const live = () =>
      this.#ink === ink &&
      sharing() &&
      !desktop.stopped() &&
      hidden === this.#pointerHidden &&
      visiblePoint(surface, spot);
    const image = yield* this.#withFrame((frame) => ({
      ...this.#options.encode(frame, new ScreenFrameHistory()),
      regions: replyRegions(frame, surface.display),
    }));
    if (!live()) return;
    if (image.regions && marks.some((mark) => mark.kind === "ring")) {
      const regions = image.regions;
      ink.marks = marks.map((mark) => outlineSelection(surface, mark, regions));
      this.#show({});
    }
    const prompt = assistantPrompt(
      {
        request: question,
        source: this.#source,
        canvas: image.size,
        update: null,
        recent: this.#recent,
        memory: this.#memory,
        result:
          "Answer only about pointerTarget. Give one short sentence, usually 12 words or fewer. Keep the key value or effect. Glide will place the reply. Ask if the target is unclear.",
        front: target?.appName ?? null,
        screen: true,
        control: false,
        pointerTarget: {
          x: Math.round((spot.x * image.size.width) / 1000),
          y: Math.round((spot.y * image.size.height) / 1000),
        },
        view: this.#view,
      },
      0,
    );
    if (prompt.length > SCREEN_ASSISTANT_PROMPT_LIMIT) return yield* Effect.fail(failed());
    const answer = yield* this.#step(prompt, image.jpeg, {
      size: image.size,
      reply: (preview) => {
        if (!live() || replyHidden !== this.#replyHidden) return;
        if (preview) this.#previewAt(null);
        ink.preview = preview && {
          reply: preview.reply,
          ...screenReplyLayout(preview, image.regions, surface.display, requested, spot),
        };
        this.#show({});
      },
    });
    if (!live()) return;
    const plan = assistantPlan(redactSecrets(answer.text), image.size);
    if (!plan?.reply || (plan.mode !== "done" && plan.mode !== "ask") || plan.actions || plan.edits)
      return yield* Effect.fail(failed());
    if (target) yield* this.#front(true);
    if (!live()) return;
    this.#ink = null;
    const show = replyHidden === this.#replyHidden;
    this.#pendingRequest = show && plan.mode === "ask" ? { text } : null;
    this.#request = text;
    if (plan.mode === "ask") this.#queue.length = 0;
    this.#show(
      renderPlan(
        this.#replyStyle,
        { ...this.#view, model: answer.model },
        {
          mode: plan.mode,
          reply: show ? plan.reply : null,
          ...screenReplyLayout(plan, image.regions, surface.display, requested, spot),
          marks: ink.marks,
        },
      ),
    );
  });

  readonly #clickPointer = Effect.fn("ScreenAssistant.clickPointer")(function* (
    this: ScreenAssistant,
    tracked: TrackedPointer,
    text: string,
  ) {
    const { desktop, sharing, surface, observe } = this.#options;
    const changed = () => {
      if (this.#tracked === tracked) this.#hidePointer();
      return new Error(sourceText("error.computerUse.changed"));
    };
    if (!sharing() || !observe?.() || !desktop.available() || !tracked.button) return yield* Effect.fail(changed());
    const window = yield* this.#front(false);
    if (!window || !sameAssistantWindow(window, tracked.window)) return yield* Effect.fail(changed());
    const buttons = yield* desktop.buttons(window);
    const [button] = localButtons(buttons, [tracked.button], (point) => visiblePoint(surface, point));
    if (!button || this.#tracked !== tracked || !sharing() || !observe?.() || desktop.stopped())
      return yield* Effect.fail(changed());
    this.#observation.invalidate();
    const point = yield* this.#withFrame((frame) => this.#locatePointer(window, frame));
    if (!point || this.#tracked !== tracked) return yield* Effect.fail(changed());
    const actions = [{ kind: "click" as const, ...point }];
    const plan: AssistantPlan = { mode: "done", actions };
    if (
      bindButtons(buttons, actions, [button.name], surface.display)?.[0] !== button ||
      needsAssistantConfirmation(plan, text) ||
      needsAssistantConfirmation(plan, button.name)
    )
      return yield* Effect.fail(changed());
    this.#pendingRequest = null;
    yield* this.#execute(plan, window, { buttons: [button] });
  });

  readonly #drive = Effect.fn("ScreenAssistant.localCommand")(function* (this: ScreenAssistant, command: LocalCommand) {
    const target = yield* this.#front(true);
    if (!target) return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
    if (Array.isArray(command))
      return yield* this.#execute({ mode: "done", actions: command }, target, { shortcut: true }).pipe(Effect.asVoid);
    const action = scrollAction(command, this.#options.surface, target.bounds);
    if (!action) return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
    yield* this.#execute({ mode: "done", actions: [action] }, target, { shortcut: true });
  });

  #withFrame<A>(read: (image: ScreenAskImage) => A) {
    return this.#observation.read(this.#target, read);
  }

  readonly #checkResult = Effect.fn("ScreenAssistant.checkResult")(function* (
    this: ScreenAssistant,
    visible: (image: ScreenAskImage, expectChange: boolean) => boolean,
  ) {
    for (const delay of [0, 40, 80, 160, 240]) {
      if (delay) yield* Effect.sleep(delay);
      if (!this.#options.sharing() || this.#options.desktop.stopped())
        return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
      yield* this.#front(true);
      this.#observation.invalidate();
      if (yield* this.#withFrame((image) => visible(image, true))) return true;
    }
    return false;
  });

  readonly #sampleFrame = Effect.fn("ScreenAssistant.sampleFrame")(function* (
    this: ScreenAssistant,
    history: ScreenFrameHistory,
  ) {
    const { sharing, desktop } = this.#options;
    if (!sharing() || desktop.stopped())
      return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
    const front = desktop.available() ? yield* desktop.front() : null;
    if (this.#target && (!front || !sameAssistantWindow(front, this.#target)))
      return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
    yield* this.#observation.read(front, (image) => history.add(image));
  });

  readonly #sample = Effect.fn("ScreenAssistant.sample")(function* (
    this: ScreenAssistant,
    history: ScreenFrameHistory,
    immediate: boolean,
  ) {
    for (let count = 0; count < 6; count++) {
      if (count || !immediate) yield* this.#observation.waitForChange(WATCH_SAMPLE_MS);
      yield* this.#sampleFrame(history);
    }
    return yield* Effect.never;
  });

  readonly #loop = Effect.fn("ScreenAssistant.loop")(function* (
    this: ScreenAssistant,
    update: string | null,
    verify = false,
    utteranceId?: number,
    replyRequest?: ReplyRequest | null,
  ) {
    const options = this.#options;
    const requestedPosition = replyRequest ? replyLocation(replyRequest, this.#view.marks) : null;
    const replyHidden = this.#replyHidden;
    const desktop = options.desktop;
    const history = yield* Effect.acquireRelease(
      Effect.sync(() => new ScreenFrameHistory()),
      (frames) => Effect.sync(() => frames.clear()),
    );
    const drawings = drawingOnly(update ?? this.#request) || (this.#following && drawingOnly(this.#request));
    const cleared = this.#cleared;
    const hidden = this.#pointerHidden;
    let watching = false;
    let separateClick = false;
    let dragUnavailable = false;
    let checkWindow = true;
    let reviewPage: AssistantPlan | null = null;
    let refocused = 0;
    let covered = 0;
    let unreadable = false;
    for (let step = 0; step < MAX_STEPS; step++) {
      if (desktop.stopped()) return yield* Effect.fail(new Error(sourceText("error.computerUse.stoppedByUser")));
      const screen = options.sharing();
      const inspect = screen && desktop.available();
      const control = inspect && !verify && !drawings;
      const keepTarget = checkWindow || separateClick || dragUnavailable;
      if (keepTarget && !verify && this.#target && !inspect)
        return yield* Effect.fail(new Error(sourceText("error.computerUse.enable")));
      let target = inspect ? yield* this.#front(keepTarget && !verify) : null;
      const refers = !verify && step === 0 && pointerClick(update ?? this.#request) && !this.#userPointer;
      const reference = refers ? this.#tracked : null;
      if (refers && (!reference || !control || !target || !sameAssistantWindow(reference.window, target)))
        return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      const earlier = history.ages();
      const direct =
        control &&
        target &&
        !watching &&
        !update &&
        !this.#following &&
        !this.#result &&
        clickInstruction(this.#request);
      const outline =
        drawings && step === 0 && !update && !verify && !this.#following ? buttonOutline(this.#request) : null;
      const targets = direct && step === 0 ? clickTargets(this.#request, directClickCount(this.#request)) : [];
      const preparedButtons =
        targets.length && target
          ? this.#speech.controls.take(utteranceId, target, targets, (point) => visiblePoint(options.surface, point))
          : [];
      if (!preparedButtons) return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      const buttons = preparedButtons.length
        ? preparedButtons
        : (direct || outline) && target
          ? yield* desktop.buttons(target)
          : [];
      if (outline && target) {
        const button = namedButton(buttons, outline.label);
        if (button) {
          const current = yield* desktop.checkButton(target, button);
          if (cleared !== this.#cleared || !options.sharing() || desktop.stopped()) return;
          const mark = outlineMark(options.surface, current.bounds, outline, randomUUID());
          if (!mark) return yield* Effect.fail(new Error(sourceText("error.computerUse.markPosition")));
          this.#pendingRequest = null;
          this.#show(renderPlan(this.#replyStyle, this.#view, { mode: "done", marks: [mark] }));
          return;
        }
      }
      if (direct && buttons.length && step === 0) {
        const selected = preparedButtons.length
          ? preparedButtons
          : localButtons(buttons, targets, (point) => visiblePoint(options.surface, point));
        if (selected.length) {
          const local: AssistantPlan = {
            mode: "done",
            actions: selected.map((button) => ({ kind: "click", ...button.center })),
          };
          if (!needsAssistantConfirmation(local, this.#request)) {
            this.#pendingRequest = null;
            this.#hidePointer();
            yield* this.#execute(local, target, { buttons: selected });
            return;
          }
        }
      }
      if (reference) this.#observation.invalidate();
      const image = screen
        ? yield* this.#withFrame((frame) => {
            if (reference && target) this.#locatePointer(target, frame);
            const encoded = options.encode(frame, history);
            history.begin(frame);
            return {
              ...encoded,
              tiles: control ? screenTiles(frame) : undefined,
              regions: direct || verify || watching ? undefined : replyRegions(frame, options.surface.display),
            };
          })
        : undefined;
      if (screen !== options.sharing()) {
        this.#queue.length = 0;
        return;
      }
      if (reference && this.#tracked !== reference)
        return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      const selectedMark = reference?.mark;
      const canvas = image?.size ?? overlayCanvas(options.surface.display);
      const browser =
        control && (step === 0 || reviewPage) && !update && !this.#result && !this.#userPointer
          ? requestedLinkBrowser(this.#request, this.#pendingRequest?.browser, options.linkBrowser)
          : undefined;
      if (reviewPage && !browser?.answering) return;
      const checkOpen =
        !reviewPage &&
        browser?.answering &&
        this.#view.reply &&
        target &&
        target.appName.toLowerCase() !== browser.name.toLowerCase();
      const current: AssistantContext = {
        request: this.#request,
        source: this.#source,
        update,
        recent: this.#recent,
        memory: this.#memory,
        result: reviewPage
          ? "No input was sent. Check the original request and the answer again. Use only a single open action if clear and safe. Otherwise ask or explain the restriction."
          : verify
            ? `${this.#result} Report the visible result only. Do not retry or continue.`
            : this.#result,
        front: target?.appName ?? null,
        ...(browser && { linkBrowser: browser.name }),
        control,
        screen,
        view: screen
          ? this.#view
          : { ...this.#view, marks: this.#view.marks.filter((mark) => !this.#privateMarks.has(mark)) },
        canvas,
        ...(control && {
          letterWidth: Math.round((EDITOR_LETTER_WIDTH * 10 * canvas.width) / options.surface.display.width) / 10,
        }),
        ...(selectedMark
          ? {
              pointerTarget: {
                x: Math.round((selectedMark.x * canvas.width) / 1000),
                y: Math.round((selectedMark.y * canvas.height) / 1000),
              },
            }
          : {}),
        ...(this.#userPointer && image && !selectedMark
          ? {
              userPointer: {
                x: Math.round((this.#userPointer.x * canvas.width) / 1000),
                y: Math.round((this.#userPointer.y * canvas.height) / 1000),
              },
            }
          : {}),
        ...(image && target && control ? { window: windowPixels(options.surface, target, image.size) } : {}),
        ...(earlier.length ? { earlier } : {}),
        ...(this.#pendingRequest && this.#pendingRequest.text !== this.#request
          ? { pendingRequest: this.#pendingRequest.text.slice(0, 600) }
          : {}),
      };
      const { context, clicks, waiting } = reference
        ? { context: current, clicks: 1, waiting: [] }
        : groupClicks(current, separateClick ? [] : this.#queue);
      const requested = reference ? [] : clickTargets(context.request, clicks).map(buttonLabel);
      const { names: labels, positions } = image
        ? buttonSequence(buttons, context.request, clicks, requested, image.size, (spot) =>
            visiblePoint(options.surface, spot),
          )
        : { names: requested };
      const request = assistantPrompt(context, clicks, positions);
      const prompt = unreadable ? `${UNREADABLE_ANSWER}\n${request}` : request;
      if (prompt.length > SCREEN_ASSISTANT_PROMPT_LIMIT) return yield* Effect.fail(failed());
      const first = labels[0] && namedButton(buttons, labels[0]);
      if (first) this.#previewAt(first.center);
      const preparation =
        clicks && target && !buttons.length
          ? yield* desktop.prepareClick(target).pipe(Effect.result, Effect.forkChild)
          : null;
      const streamMarks = drawings || !screen;
      const streamReply = !clicks && step === 0 && !watching && !drawings;
      const ink: PendingInk | null =
        (streamMarks || streamReply) && !verify && cleared === this.#cleared ? { target, screen, marks: [] } : null;
      this.#ink = ink;
      const asked = performance.now();
      const decision = this.#step(
        prompt,
        image?.jpeg,
        ink
          ? {
              size: canvas,
              show: streamMarks
                ? (marks) => {
                    if (this.#ink !== ink || this.#closed || desktop.stopped()) return;
                    ink.marks = marks;
                    this.#show({});
                  }
                : undefined,
              reply:
                streamReply && !checkOpen
                  ? (preview) => {
                      if (this.#ink !== ink || this.#closed || desktop.stopped() || replyHidden !== this.#replyHidden)
                        return;
                      ink.preview = preview && {
                        reply: preview.reply,
                        ...screenReplyLayout(preview, image?.regions, options.surface.display, requestedPosition),
                      };
                      this.#show({});
                    }
                  : undefined,
            }
          : undefined,
      );
      const answer = yield* watching && screen ? Effect.raceFirst(decision, this.#sample(history, false)) : decision;
      const abandoned = ink && this.#ink !== ink;
      this.#ink = null;
      if (screen !== options.sharing()) {
        this.#queue.length = 0;
        return;
      }
      if (abandoned && cleared !== this.#cleared) return;
      if (ink) this.#view = { ...this.#view, model: answer.model };
      else this.#show({ model: answer.model });
      let plan = assistantPlan(redactSecrets(answer.text), canvas, clicks, positions, options.surface.display);
      logger.info("Glide planned a step.", {
        step,
        source: this.#source,
        update: update !== null,
        requestChars: context.request.length,
        screen,
        control,
        front: target?.appName ?? null,
        model: answer.model,
        ms: Math.round(performance.now() - asked),
        mode: plan?.mode ?? null,
        actions: plan?.actions?.map((action) => action.kind) ?? [],
        ...(logsRequestText
          ? {
              request: redactSecrets(update ?? context.request),
              clicks,
              state: redactSecrets(prompt.slice(prompt.lastIndexOf("\n") + 1)).slice(0, 4000),
              answer: redactSecrets(answer.text).slice(0, 800),
            }
          : {}),
      });
      if (!plan?.actions) this.#previewAt(null);
      if (!plan || (drawings && plan.actions) || (plan.mode === "ignore" && this.#source !== "voice")) {
        if (unreadable) return yield* Effect.fail(failed());
        unreadable = true;
        logger.info("Glide asks again after an unreadable answer.", { step });
        history.clear();
        this.#show({});
        step--;
        continue;
      }
      unreadable = false;
      if (target && plan.edits) yield* untilWindowReturns(this.#front(true));
      else if (target && abandoned) yield* this.#front(true);
      if (
        checkOpen &&
        plan.mode === "done" &&
        replyOnly(plan) &&
        replyHidden === this.#replyHidden &&
        cleared === this.#cleared
      ) {
        reviewPage = plan;
        continue;
      }
      if (reviewPage) {
        if (cleared !== this.#cleared || replyHidden !== this.#replyHidden || options.linkBrowser?.() !== browser?.name)
          return;
        const reply = replyOnly(plan) && (plan.mode === "ask" || plan.mode === "done");
        if (!opensOnePage(plan) && !reply) plan = reviewPage;
        reviewPage = null;
      }
      checkWindow = !plan.actions?.some((action) => action.kind !== "wait");
      if (drawings && target && plan.marks?.length) yield* this.#front(true);
      if (drawings && cleared !== this.#cleared) {
        if (plan.mode === "ask") this.#queue.length = 0;
        return;
      }
      this.#updates = "";
      this.#watching = plan.mode === "watch" && !verify;
      if (waiting.length && !plan.actions && plan.mode === "continue") {
        separateClick = true;
        history.clear();
        if (plan.nextMs) yield* Effect.sleep(plan.nextMs);
        continue;
      }
      if (plan.mode === "ask" || (verify && plan.mode !== "done") || (clicks && !plan.actions && plan.mode === "done"))
        this.#queue.length = 0;
      if (plan.mode === "ignore") {
        if (!update && !this.#following && !this.#result) this.#request = "";
        if (this.#following || !update) return;
        update = null;
        continue;
      }
      if (plan.mode === "follow" && !verify) this.#following = true;
      if (update) {
        if (this.#following) this.#record(`Narration: ${update}`);
        else {
          this.#record(`Earlier instructions: ${this.#request}`);
          this.#request = update;
        }
        update = null;
      }
      if (dragUnavailable && plan.actions?.some((action) => action.kind === "drag" || needsSystemPointer(action)))
        return yield* Effect.fail(new Error(sourceText("error.computerUse.backgroundDrag")));
      if (plan.actions && (!control || !desktop.available()))
        return yield* Effect.fail(new Error(sourceText("error.computerUse.enable")));
      const beside =
        target && plan.actions && !desktop.containsPoints(plan.actions, target)
          ? yield* desktop.besidePopover(plan.actions, target)
          : null;
      if (beside) {
        target = beside;
        this.#target = beside;
        this.#observation.invalidate();
      }
      const outside = target ? plan.actions?.find((action) => !desktop.containsPoints([action], target)) : undefined;
      if (outside && "x" in outside && refocused < WINDOW_RECOVERIES) {
        refocused++;
        this.#previewAt(null);
        const shown = yield* desktop.focusAt(outside.x, outside.y);
        if (shown) yield* this.#front(false);
        this.#observation.invalidate();
        history.clear();
        checkWindow = false;
        this.#result = shown
          ? `Your last step pointed at ${shown.appName}, which was not in front. Glide brought it to the front and sent no other input. Inspect this fresh picture and plan the step again in that window.`
          : "Your last step pointed outside the front window, so Glide sent no input. Act only inside the front window. To use another app, focus it in a separate step first.";
        logger.info("Glide focused the window under a step.", { app: shown?.appName ?? null });
        continue;
      }
      const editEnds: AssistantAction[] = plan.edits
        ? (plan.actions ?? []).flatMap((action) =>
            action.kind === "drag"
              ? [
                  { kind: "click", x: action.x, y: action.y },
                  { kind: "click", x: action.x2, y: action.y2 },
                ]
              : [],
          )
        : [];
      const candidates =
        (!direct || beside) && target && (editEnds.length || plan.actions?.some((action) => action.kind === "click"))
          ? yield* desktop.buttons(target)
          : buttons;
      const planned = plan.actions ?? [];
      const underPlan = (found: readonly ScreenButton[]) => {
        const bound = bindButtons(found, planned, labels, options.surface.display);
        const editEndButtons = bindButtons(found, editEnds, [], options.surface.display);
        const free = !!bound && !!editEndButtons && ![...bound, ...editEndButtons].some(Boolean);
        return { bound, editEndButtons, free };
      };
      let under = underPlan(candidates);
      let tiles = image?.tiles;
      if (plan.edits && target && !under.free && !covered && !needsAssistantConfirmation(plan, this.#request)) {
        const selectTool = planned.slice(0, 2);
        if (selectTool.every((action) => action.kind === "key")) {
          yield* this.#front(true);
          yield* this.#execute({ mode: "continue", actions: selectTool }, target, { drawing: true, shortcut: true });
          this.#show({ progress: null });
          yield* Effect.sleep(250);
          const cleared = underPlan(yield* desktop.buttons(target));
          if (cleared.free) {
            yield* this.#front(true);
            this.#observation.invalidate();
            tiles = yield* this.#withFrame((frame) => screenTiles(frame));
            under = cleared;
            logger.info("Glide removed the buttons under a drawing.", { step });
          }
        }
      }
      const { bound, editEndButtons } = under;
      if (plan.edits && target && !under.free && !needsAssistantConfirmation(plan, this.#request)) {
        covered++;
        const names = [...(bound ?? []), ...(editEndButtons ?? [])].flatMap((button) => (button ? [button.name] : []));
        logger.info("Glide found a button under a drawing.", { covered, buttons: names.length });
        this.#result =
          covered === 1
            ? DRAWING_COVERED
            : `Your drawing still starts, ends or writes on a button${names.length ? ` (${redactSecrets([...new Set(names)].join(", ")).slice(0, 120)})` : ""}, so Glide sent no input. Draw in an area without buttons.`;
        if (covered > WINDOW_RECOVERIES) {
          this.#queue.length = 0;
          this.#result =
            "Your drawing covers a button again, so Glide drew nothing. In one short sentence, ask the user to choose a free area for the drawing. No more inputs.";
          verify = true;
        }
        this.#observation.invalidate();
        history.clear();
        checkWindow = true;
        continue;
      }
      if (
        !bound ||
        !editEndButtons ||
        editEndButtons.some(Boolean) ||
        bound.some((button) => button && (plan.edits || !visiblePoint(options.surface, button.center)))
      )
        return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      const click = plan.actions?.[0];
      if (reference && click) {
        const location = current.pointerTarget;
        if (
          !target ||
          !location ||
          click.kind !== "click" ||
          !plainClick(click) ||
          Math.hypot((click.x * canvas.width) / 1000 - location.x, (click.y * canvas.height) / 1000 - location.y) > 8
        )
          return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
        const atPointer = bindButtons(
          candidates,
          [{ kind: "click", x: reference.mark.x, y: reference.mark.y }],
          [],
          options.surface.display,
        );
        if (!atPointer || atPointer[0] !== bound[0])
          return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
        yield* this.#front(true);
        this.#observation.invalidate();
        if (
          reference !== this.#tracked ||
          !options.sharing() ||
          desktop.stopped() ||
          !(yield* this.#withFrame((frame) => this.#locatePointer(target, frame))) ||
          this.#tracked !== reference ||
          selectedMark !== reference.mark
        )
          return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      }
      const pointer = plan.actions?.some(needsSystemPointer);
      const confirm = pointer || needsAssistantConfirmation(plan, waiting.length ? context.request : this.#request);
      if (!confirm && bound.some((button) => button && needsAssistantConfirmation(plan, button.name)))
        return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      if (confirm) {
        if (!target || !plan.summary || plan.actions?.length !== 1 || plan.repeat) return yield* Effect.fail(failed());
        const text = pointer
          ? options.translate("agent.screenAsk.live.usePointer", { action: plan.summary })
          : plan.summary;
        if (text.length > 300) return yield* Effect.fail(failed());
        this.#pendingRequest = null;
        this.#following = false;
        this.#hidePointer();
        const requestId = randomUUID();
        const unchanged =
          click?.kind === "click" && !bound[0] && image?.tiles ? visualCheck(image.tiles, [[click]]) : null;
        this.#pending = {
          requestId,
          plan,
          target,
          buttons: bound,
          expires: Date.now() + APPROVAL_MS,
          ...(unchanged ? { unchanged } : {}),
        };
        this.#expiry = setTimeout(() => this.#decide(requestId, false), APPROVAL_MS);
        this.#show({
          confirmation: { requestId, text },
          title: redactSecrets(target.appName).slice(0, 64),
        });
        return;
      }
      const samples = plan.edits ? editSamples(plan.edits.items, options.surface.display) : [];
      const check = tiles && (plan.edits || plan.check) ? visualCheck(tiles, samples, plan.check) : null;
      if (plan.edits || plan.check) {
        if (
          !check ||
          !target ||
          (plan.check && !visibleRegion(options.surface, target, plan.check)) ||
          samples.some((group) => group.some((point) => !visiblePoint(options.surface, point)))
        )
          return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
        yield* plan.edits ? untilWindowReturns(this.#front(true)) : this.#front(true);
        this.#observation.invalidate();
        if (!(yield* this.#withFrame((frame) => check(frame, false))))
          return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
      }
      const firstAction = plan.actions?.[0];
      if (plan.actions) this.#hidePointer();
      if (firstAction?.kind === "click") this.#previewAt(bound[0]?.center ?? firstAction);
      const prepared = plan.actions && preparation ? yield* Fiber.join(preparation) : null;
      if (prepared && Result.isFailure(prepared)) return yield* Effect.fail(prepared.failure);
      const outcome = yield* this.#execute(plan, target, {
        prepared: prepared?.success,
        waiting,
        buttons: bound,
        drawing: !!plan.edits,
        shortcut: !!plan.edits,
      }).pipe(Effect.result);
      if (Result.isFailure(outcome)) {
        if (
          dragUnavailable ||
          outcome.failure.message !== sourceText("error.computerUse.backgroundDrag") ||
          firstAction?.kind !== "drag" ||
          !target ||
          !options.sharing() ||
          desktop.stopped() ||
          (this.#view.progress && this.#view.progress.position > 1)
        ) {
          const position = this.#view.progress?.position;
          if (plan.edits && plan.actions && position) this.#undrawn = missingEdits(plan.actions, position - 1, canvas);
          return yield* Effect.fail(outcome.failure);
        }
        dragUnavailable = true;
        this.#previewAt(null);
        this.#show({ progress: null });
        yield* this.#front(true);
        this.#observation.invalidate();
        this.#result =
          "The driver refused the first drag without sending input. No background drag is available. Inspect this fresh screen. Use another safe method in this window that leaves the user's pointer alone, or ask. Do not retry the drag.";
        history.clear();
        continue;
      }
      if (!outcome.success) return;
      this.#undrawn = "";
      if (check && !(yield* this.#checkResult(check))) {
        this.#queue.length = 0;
        if (plan.edits) {
          if (plan.memory !== undefined) this.#memory = plan.memory;
          this.#record(
            `Unverified edits: ${plan.summary}. Glide sent them, but the picture did not change as expected. Check the latest picture before you draw again.`,
          );
        }
        this.#result = plan.edits
          ? `Glide sent these edits: ${plan.summary}. The picture near them did not change as expected. Look at this fresh picture. In one short sentence, say what is drawn now, then ask the user if you should draw the missing part again. No more inputs.`
          : "The expected area did not visibly change after the input. The result is uncertain. Explain what you can see and ask the user how to proceed. No more inputs.";
        verify = true;
        history.clear();
        continue;
      }
      if (waiting.length && plan.actions) this.#request = context.request;
      if (plan.memory !== undefined) this.#memory = plan.memory;
      const currentOverlay = cleared === this.#cleared;
      this.#pendingRequest =
        plan.edits ||
        (currentOverlay && replyHidden === this.#replyHidden && (plan.mode === "ask" || (plan.memory && plan.reply)))
          ? {
              text: this.#request,
              ...(plan.mode === "ask" && browser && !browser.answering && { browser: browser.name }),
            }
          : null;
      if (currentOverlay) {
        const visible =
          replyHidden !== this.#replyHidden || (plan.actions && plan.mode === "continue")
            ? { ...plan, reply: null }
            : plan.reply
              ? { ...plan, ...screenReplyLayout(plan, image?.regions, options.surface.display, requestedPosition) }
              : plan;
        this.#show(renderPlan(this.#replyStyle, this.#view, visible, hidden === this.#pointerHidden));
      }
      this.#result = plan.actions ? actionResult(plan.actions, plan.summary, Boolean(check)) : "Observed screen.";
      if (plan.actions) this.#record(this.#result);
      if (plan.mode !== "continue" && plan.mode !== "follow") this.#following = false;
      if ((clicks && plan.actions) || verify || (plan.mode !== "continue" && plan.mode !== "watch")) return;
      if (!screen) return yield* Effect.fail(new Error(sourceText("error.computerUse.enable")));
      if (browser && opensOnePage(plan)) verify = true;
      watching = plan.mode === "watch";
      if (watching && this.#queue.length) return;
      if (!watching || plan.actions) history.clear();
      if (!watching) {
        yield* Effect.sleep(Math.max(plan.actions ? 60 : 350, plan.nextMs ?? 250));
        continue;
      }
      const wait = plan.actions ? Math.max(60, plan.nextMs ?? 250) : (plan.nextMs ?? 0);
      if (wait) yield* Effect.raceFirst(Effect.sleep(wait), this.#sample(history, true));
      let delay = FIRST_WATCH_SAMPLE_MS;
      for (let idle = 0; !plan.actions && !history.changed && idle < UNCHANGED_SAMPLES; idle++) {
        yield* this.#sampleFrame(history);
        if (history.changed) break;
        yield* this.#observation.waitForChange(delay);
        delay = Math.min(delay * 2, WATCH_SAMPLE_MS);
      }
    }
    return yield* Effect.fail(new Error(sourceText("error.computerUse.limit")));
  }, Effect.scoped);

  readonly #execute = Effect.fn("ScreenAssistant.execute")(function* (
    this: ScreenAssistant,
    plan: AssistantPlan,
    target: AssistantTarget | null,
    {
      confirmed = false,
      drawing = false,
      shortcut = false,
      prepared,
      waiting = [],
      buttons = [],
    }: {
      confirmed?: boolean;
      drawing?: boolean;
      shortcut?: boolean;
      prepared?: PreparedClick | undefined;
      waiting?: readonly AssistantRequest[];
      buttons?: readonly (ScreenButton | undefined)[];
    } = {},
  ) {
    const pace = plan.repeat ? { intervalMs: plan.repeat.intervalMs, changed: Deferred.makeUnsafe<void>() } : null;
    this.#pace = pace;
    let last = performance.now();
    const count = plan.repeat?.count ?? 1;
    const actions = plan.actions ?? [];
    const total = actions.length * count;
    const usesPointer = (action: AssistantAction) =>
      action.kind === "click" || action.kind === "scroll" || action.kind === "drag";
    const repeatedPoint = actions.filter(usesPointer).length > 1;
    const desktop = this.#options.desktop;
    const activeKeys =
      shortcut &&
      !!target &&
      actions.every(navigationKey) &&
      (actions.length === 1 || (yield* desktop.navigationWithoutField(target)));
    const visible = (action: AssistantAction, index: number) => {
      if (!usesPointer(action)) return true;
      const surface = this.#options.surface;
      const start = action.kind === "click" && plainClick(action) ? (buttons[index]?.center ?? action) : action;
      return (
        visiblePoint(surface, start) &&
        (action.kind !== "drag" || visiblePoint(surface, { x: action.x2, y: action.y2 }))
      );
    };
    if (actions.length > 1 && (!desktop.containsPoints(actions, target) || !actions.every(visible)))
      return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
    for (let i = 0; i < count; i++) {
      if (i && pace) {
        for (;;) {
          const wait = pace.changed;
          yield* Effect.raceFirst(
            Effect.sleep(Math.max(20, last + pace.intervalMs - performance.now())),
            Deferred.await(wait),
          );
          if (wait === pace.changed) break;
        }
        last = performance.now();
      }
      let keyTarget = target;
      for (const [index, action] of actions.entries()) {
        if (!this.#options.sharing() || !desktop.available())
          return yield* Effect.fail(new Error(sourceText("error.computerUse.enable")));
        if (index && waiting.length) {
          if (this.#queue[0] !== waiting[index - 1]) return false;
          this.#queue.shift();
        }
        if (total > 1) this.#show({ progress: { position: i * actions.length + index + 1, total } });
        const button = buttons[index];
        if (!visible(action, index)) return yield* Effect.fail(new Error(sourceText("error.computerUse.changed")));
        if (usesPointer(action)) this.#canvasCursor = drawing;
        this.#previewAt(button?.center ?? (action.kind === "click" || action.kind === "scroll" ? action : null));
        if (!button && !prepared && target && repeatedPoint && usesPointer(action))
          prepared = yield* desktop.prepareClick(target);
        const next = actions[index + 1];
        const waitForChange =
          confirmed || (!drawing && !!next && next.kind !== "wait" && !inputFollowsInOrder(action, next));
        const follow = keyboardFollow(actions[index - 1], action);
        const used = yield* desktop.perform(action, follow ? keyTarget : target, {
          follow,
          windowReturns: drawing,
          waitForChange,
          allowSystemPointer: confirmed && needsSystemPointer(action),
          shortcut,
          activeKeys,
          prepared,
          ...(button ? { button } : {}),
        });
        this.#observation.invalidate();
        keyTarget = used ?? target;
        if (next?.kind !== "click") this.#previewAt(null);
      }
    }
    this.#pace = null;
    if (total > 1) this.#show({ progress: null });
    return true;
  });

  stop(): Effect.Effect<void> {
    this.#revision++;
    this.#ink = null;
    this.#pendingRequest = null;
    this.#dismissPointQuestion();
    this.#canvasCursor = false;
    this.#previewAt(null);
    this.#suppressPreview = true;
    this.#following = false;
    this.#pace = null;
    this.#updates = "";
    this.#forgetApproval();
    const running = this.#active;
    const preparing = this.#preparing;
    this.#preparing = null;
    const previous = this.#stopping;
    const stopped = Deferred.makeUnsafe<void>();
    this.#stopping = stopped;
    this.#active = null;
    this.#queue.length = 0;
    this.#target = null;
    this.#watching = false;
    this.#show({
      busy: false,
      progress: null,
      title: "",
      confirmation: null,
      error: null,
      marks: this.#view.marks.filter((mark) => mark.kind !== "pointer"),
    });
    return Effect.all(
      [
        this.#speech.stop(),
        this.#observation.stop(),
        preparing ? Fiber.interrupt(preparing) : Effect.void,
        running ? Fiber.interrupt(running) : Effect.void,
        previous ? Deferred.await(previous) : this.#options.desktop.stop(),
      ],
      {
        concurrency: "unbounded",
        discard: true,
      },
    ).pipe(
      Effect.ensuring(
        Effect.sync(() => {
          if (this.#stopping === stopped) this.#stopping = null;
          Deferred.doneUnsafe(stopped, Effect.void);
        }),
      ),
    );
  }

  close(): void {
    if (this.#closed) return;
    this.#closed = true;
    this.#options.dispose();
    Effect.runFork(this.stop());
    this.#view = initialView();
    this.#request = "";
    this.#recent = [];
    this.#memory = "";
    this.#result = "";
  }
}

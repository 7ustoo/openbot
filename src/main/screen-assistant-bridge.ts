import { randomUUID } from "node:crypto";
import { avatarHeadColor } from "@openbot/brand/bloub-avatar";
import {
  GLIDE_AGENT_MODEL,
  type GlidePreferences,
  IPC_ENDPOINTS,
  LOCAL_SERVER_ID,
  SCREEN_INK_LIMIT,
  type ScreenAskImage,
  type ScreenAskWorkspace,
  type ScreenAssistantView,
  type ScreenInkMark,
} from "@openbot/contracts/ipc";
import {
  decodeScreenAssistantAnswer,
  SCREEN_ASSISTANT_CAPABILITY,
  SCREEN_ASSISTANT_IMAGE_LIMIT,
  SCREEN_ASSISTANT_INK_CAPABILITY,
  SCREEN_ASSISTANT_INK_ROUTE,
  SCREEN_ASSISTANT_PREPARE_CAPABILITY,
  SCREEN_ASSISTANT_PREPARE_ROUTE,
  SCREEN_ASSISTANT_REPLY_CAPABILITY,
  SCREEN_ASSISTANT_ROUTE,
  type ScreenAssistantPreviewEvent,
  type ScreenAssistantStep,
} from "@openbot/contracts/team-protocol/screen-assistant-v1";
import type { AppTranslate } from "@openbot/i18n";
import { isFixedSourceText, sourceText } from "@openbot/i18n/source";
import { redactSecrets } from "@openbot/logging";
import { Effect } from "effect";
import { type BrowserWindow, nativeImage, type Point, type Rectangle } from "electron";
import { screenInkSnapshot } from "../backend/agent/screen-assistant-ink";
import type { AgentService } from "../backend/agent-service";
import type { RemoteComputerUse } from "./client-computer-use";
import { acceptEmpty } from "./remote-host-decoding";
import type { RemoteServerManager } from "./remote-server-manager";
import { sendToRenderer } from "./renderer-ipc";
import { ScreenAssistant } from "./screen-assistant";
import { ScreenAssistantDesktop } from "./screen-assistant-desktop";
import type { ScreenFrameHistory } from "./screen-assistant-frames";
import { observeInk, safeReplyPreview } from "./screen-assistant-ink-stream";

export interface AssistantPanel {
  workspace: ScreenAskWorkspace;
  display: Rectangle;
  workArea: Rectangle;
  panel: BrowserWindow;
  cursor: () => Point;
  capture: () => Effect.Effect<ScreenAskImage, Error>;
  published: (view: ScreenAssistantView) => void;
  sharing: () => boolean;
}

interface AssistantBridgeOptions extends AssistantPanel {
  observe: () => boolean;
  service: Pick<AgentService, "prepareScreenAssistant" | "screenAssistantStep">;
  remote: Pick<RemoteServerManager, "supportsCapability" | "request" | "on" | "off">;
  driver: RemoteComputerUse;
  windows: () => Effect.Effect<unknown, unknown>;
  toDesktop: (rect: Rectangle) => Rectangle;
  coveringWindows: () => Set<number>;
  translate: AppTranslate;
  createInk: (bounds: Rectangle) => BrowserWindow;
  loadInk: (window: BrowserWindow) => Promise<void>;
  openPage: (url: string) => Effect.Effect<void, unknown>;
}

function encodeDisplay(image: ScreenAskImage, history: ScreenFrameHistory) {
  const { bgra, width, height } = history.appendTo(image);
  try {
    const source = nativeImage.createFromBitmap(Buffer.from(bgra.buffer, bgra.byteOffset, bgra.byteLength), {
      width,
      height,
    });
    for (const [limit, quality] of [
      [1440, 75],
      [1280, 56],
      [960, 42],
    ] as const) {
      const resize = width > height ? { width: limit } : { height: limit };
      const scaled = Math.max(width, height) > limit ? source.resize({ ...resize, quality: "good" }) : source;
      const bytes = scaled.toJPEG(quality);
      if (bytes.length > 0 && bytes.length * 4 <= SCREEN_ASSISTANT_IMAGE_LIMIT * 3) {
        const size = scaled.getSize();
        return {
          jpeg: bytes.toString("base64"),
          size: { width: size.width, height: Math.round((size.height * image.height) / height) },
        };
      }
    }
    throw new Error(sourceText("error.agent.screenCaptureFailed"));
  } finally {
    if (image.bgra !== bgra) bgra.fill(0);
  }
}

function publicFailure({ cause }: { cause: unknown }): Error {
  return cause instanceof Error && isFixedSourceText(cause.message)
    ? cause
    : new Error(sourceText("error.computerUse.assistantFailed"));
}

export interface AssistantSession extends Pick<ScreenAssistant, "command" | "close" | "stop" | "prepareOverlay"> {
  readonly inkRendererId: number | undefined;
  readonly cursor?: { agentId: string; onInk: boolean };
  takeInk(): ScreenAssistantView;
}

export function createScreenAssistant(options: AssistantBridgeOptions): AssistantSession {
  const { workspace, display, panel, driver, windows, toDesktop, sharing, remote } = options;
  const { serverId, serverName, agentId } = workspace;
  const agent = workspace.agents.find((entry) => entry.id === agentId);
  const agentColor = agent ? avatarHeadColor(agent.avatarSeed, agent.avatarHue, agent.avatarColor) : null;
  const modelChoice = glideModelChoice(workspace.glide);
  const coveringWindows = () => {
    const ids = options.coveringWindows();
    if (!panel.isDestroyed()) ids.delete(Number(panel.getMediaSourceId().split(":")[1]));
    return ids;
  };
  const desktop = new ScreenAssistantDesktop({
    driver,
    windows,
    toDesktop,
    display,
    coveringWindows,
    target: { serverId, agentId },
    serverName,
    agentName: agent?.name ?? "",
    agentColor,
    permitted: sharing,
    openPage: options.openPage,
  });
  let ink: BrowserWindow | null = null;
  let latest: ScreenAssistantView | null = null;
  let preview: ScreenInkMark | null = null;
  let previousMarks: ScreenAssistantView["marks"] | undefined;
  let loaded = false;
  const closeInk = () => {
    if (ink && !ink.isDestroyed()) ink.destroy();
    ink = null;
    latest = null;
    preview = null;
    previousMarks = undefined;
  };
  const inkView = (source: ScreenAssistantView) => {
    const view = preview
      ? {
          ...source,
          marks: [...source.marks.filter((mark) => mark.kind !== "pointer"), preview].slice(-SCREEN_INK_LIMIT),
        }
      : source;
    if (!view.reply || panel.isDestroyed()) return view;
    const { x, y, width, height } = panel.getBounds();
    return {
      ...view,
      replyLayout: {
        panel: { x: Math.max(0, x - display.x), y: Math.max(0, y - display.y), width, height },
        workArea: options.workArea,
      },
    };
  };
  const paint = () => {
    if (!loaded || !ink || ink.isDestroyed() || !latest) return;
    if (!preview && !latest.reply && !latest.marks.length) {
      sendToRenderer(ink, IPC_ENDPOINTS.screenAsk.assistantView, latest);
      ink.hide();
      return;
    }
    if (!ink.isVisible()) ink.showInactive();
    sendToRenderer(ink, IPC_ENDPOINTS.screenAsk.assistantView, inkView(latest));
  };
  const reposition = () => {
    if (latest?.reply) paint();
  };
  panel.on("resize", reposition);
  panel.on("move", reposition);
  const assistant = new ScreenAssistant({
    desktop,
    surface: { display, cursor: options.cursor, panel: () => panel.getBounds() },
    translate: options.translate,
    sharing,
    observe: options.observe,
    ...(workspace.glide && { replyStyle: { size: workspace.glide.replySize, color: workspace.glide.replyColor } }),
    dispose: () => {
      panel.off("resize", reposition);
      panel.off("move", reposition);
      closeInk();
    },
    capture: options.capture,
    encode: encodeDisplay,
    preview: (spot) => {
      preview = spot
        ? {
            id: "target",
            kind: "pointer",
            ...spot,
            ...(agent && agentColor ? { text: agent.name.slice(0, 360), color: agentColor } : {}),
          }
        : null;
      paint();
    },
    prepare: () => {
      if (serverId === LOCAL_SERVER_ID) return options.service.prepareScreenAssistant({ agentId, ...modelChoice });
      if (!remote.supportsCapability(serverId, SCREEN_ASSISTANT_PREPARE_CAPABILITY)) return Effect.void;
      return remote
        .request(serverId, SCREEN_ASSISTANT_PREPARE_ROUTE, acceptEmpty, {
          method: "POST",
          body: { agentId, ...modelChoice },
          timeoutMs: 5_000,
        })
        .pipe(Effect.ignore);
    },
    step: (prompt, image, drawing) => {
      const input = { agentId, prompt, ...(image ? { image } : {}), ...modelChoice };
      if (serverId === LOCAL_SERVER_ID)
        return options.service
          .screenAssistantStep(input, drawing ? observeInk(drawing) : undefined)
          .pipe(Effect.mapError(publicFailure));
      if (!remote.supportsCapability(serverId, SCREEN_ASSISTANT_CAPABILITY))
        return Effect.fail(new Error(sourceText("error.team.hostUpdateRequired")));
      const replies = drawing?.reply && remote.supportsCapability(serverId, SCREEN_ASSISTANT_REPLY_CAPABILITY);
      if (
        drawing &&
        (drawing.show || replies) &&
        remote.supportsCapability(serverId, SCREEN_ASSISTANT_INK_CAPABILITY)
      ) {
        const requestId = randomUUID();
        const receive = observeInk({ size: { width: 1000, height: 1000 }, show: drawing.show });
        let sequence = 0;
        const onInk = (source: string, event: ScreenAssistantPreviewEvent) => {
          if (source !== serverId || event.requestId !== requestId || event.sequence <= sequence) return;
          if (event.type === "screen-assistant-reply") {
            if (!replies) return;
            sequence = event.sequence;
            drawing.reply?.(safeReplyPreview(event.preview, redactSecrets));
          } else {
            sequence = event.sequence;
            receive(screenInkSnapshot(event.text, redactSecrets), redactSecrets);
          }
        };
        return Effect.acquireUseRelease(
          Effect.sync(() => remote.on("screenInk", onInk)),
          () =>
            remote.request(serverId, SCREEN_ASSISTANT_INK_ROUTE, decodeScreenAssistantAnswer, {
              method: "POST",
              body: { step: input, requestId, ...drawing.size },
              timeoutMs: 130_000,
            }),
          () => Effect.sync(() => remote.off("screenInk", onInk)),
        ).pipe(Effect.mapError(publicFailure));
      }
      return remote
        .request(serverId, SCREEN_ASSISTANT_ROUTE, decodeScreenAssistantAnswer, {
          method: "POST",
          body: input,
          timeoutMs: 130_000,
        })
        .pipe(Effect.mapError(publicFailure));
    },
    publish: (view, prepare = false) => {
      if (panel.isDestroyed() || !panel.isVisible() || (prepare && ink)) return;
      if (!prepare) {
        sendToRenderer(panel, IPC_ENDPOINTS.screenAsk.assistantView, view);
        options.published(view);
      }
      if (ink && view.marks === previousMarks && latest?.reply === view.reply) return;
      previousMarks = view.marks;
      const marks = view.marks.map((mark) =>
        mark.kind === "pointer" && agent && agentColor
          ? { ...mark, text: agent.name.slice(0, 360), color: agentColor }
          : mark,
      );
      latest = { ...view, marks, confirmation: null, error: null, queued: 0, progress: null };
      if (!ink && (prepare || view.busy || view.reply || view.marks.length)) {
        const window = options.createInk(display);
        if (process.platform === "darwin" && sharing()) window.setContentProtection(true);
        loaded = false;
        ink = window;
        window.once("closed", () => {
          if (ink === window) ink = null;
        });
        void options
          .loadInk(window)
          .then(() => {
            if (ink !== window) return;
            loaded = true;
            paint();
          })
          .catch(() => {
            if (ink === window) closeInk();
          });
      } else paint();
    },
  });
  return {
    command: (command) => assistant.command(command),
    prepareOverlay: () => assistant.prepareOverlay(),
    stop: () => assistant.stop(),
    close: () => assistant.close(),
    get cursor() {
      const visible = loaded && ink && !ink.isDestroyed() && ink.isVisible();
      const onInk =
        assistant.usesCanvasCursor ||
        Boolean(visible && (preview || latest?.marks.some((mark) => mark.kind === "pointer")));
      return { agentId: desktop.cursorAgentId, onInk };
    },
    get inkRendererId() {
      return ink && !ink.isDestroyed() ? ink.webContents.id : undefined;
    },
    takeInk: () => {
      if (!latest) throw new Error(sourceText("error.backend.windowUnavailable"));
      return inkView(latest);
    },
  };
}

function glideModelChoice(glide: GlidePreferences | undefined): Pick<ScreenAssistantStep, "model" | "fastMode"> {
  if (!glide) return {};
  return { ...(glide.model === GLIDE_AGENT_MODEL ? {} : { model: glide.model }), fastMode: glide.fastMode };
}

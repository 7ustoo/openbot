import {
  isGlobalShortcutKey,
  isScreenAskChat,
  isScreenAskDraft,
  isScreenAskReplies,
  isScreenAskSession,
  isScreenAskWorkspace,
  isScreenAssistantCommand,
  isScreenAssistantLiveStart,
  type MicrophoneAccess,
} from "@openbot/contracts/ipc";
import { Effect } from "effect";
import type { IpcMainInvokeEvent } from "electron";
import type { ScreenAskWindowController } from "../screen-ask-window";
import { parseChatWindowTarget } from "./app-inputs";
import { authorizedHandler, eventHandler, type IpcGroupHandlers } from "./define-ipc-group";
import { parseVoiceLiveStop } from "./voice-inputs";

export interface ScreenAskIpcDependencies {
  screenAsk: Pick<
    ScreenAskWindowController,
    | "rendererId"
    | "configure"
    | "previewShortcut"
    | "open"
    | "openMode"
    | "setIncludeScreen"
    | "assistantCommand"
    | "startLive"
    | "stopLive"
    | "takeInk"
    | "takeSnapshot"
    | "ready"
    | "startSession"
    | "captureSession"
    | "setCompact"
    | "stopControl"
    | "rememberDraft"
    | "setSending"
    | "showChat"
    | "openMainChat"
    | "publishReplies"
  >;
  mainRendererIds: () => ReadonlySet<number>;
  dockRendererIds: () => ReadonlySet<number>;
  microphone: { status: () => MicrophoneAccess; request: () => Promise<MicrophoneAccess> };
}

function mainFrame(event: IpcMainInvokeEvent): boolean {
  return event.senderFrame !== null && event.senderFrame === event.sender.mainFrame;
}

export function screenAskIpcHandlers({
  screenAsk,
  mainRendererIds,
  dockRendererIds,
  microphone,
}: ScreenAskIpcDependencies): Pick<IpcGroupHandlers, "screenAsk"> {
  const fromMain = (event: IpcMainInvokeEvent) => {
    if (!mainFrame(event) || !mainRendererIds().has(event.sender.id)) throw new Error("Expected the main window.");
  };
  const fromLauncher = (event: IpcMainInvokeEvent) => {
    if (!mainFrame(event) || !(mainRendererIds().has(event.sender.id) || dockRendererIds().has(event.sender.id))) {
      throw new Error("Expected the main window or agent dock.");
    }
  };
  const fromSelection = (event: IpcMainInvokeEvent) => {
    if (!mainFrame(event) || event.sender.id !== screenAsk.rendererId)
      throw new Error("Expected the screen selection window.");
  };
  return {
    screenAsk: {
      configure: authorizedHandler(
        fromMain,
        (value) => {
          if (value === null || isScreenAskWorkspace(value)) return value;
          throw new Error("Invalid screen selection workspace.");
        },
        (_event, workspace) => screenAsk.configure(workspace),
      ),
      previewShortcut: authorizedHandler(
        fromSelection,
        (value) => {
          if (value === null || isGlobalShortcutKey(value)) return value;
          throw new Error("Invalid screen selection shortcut.");
        },
        (_event, shortcut) => screenAsk.previewShortcut(shortcut),
      ),
      open: authorizedHandler(fromLauncher, parseChatWindowTarget, (_event, target) => screenAsk.open(target)),
      openMode: authorizedHandler(fromLauncher, parseChatWindowTarget, (_event, target) => screenAsk.openMode(target)),
      takeInk: eventHandler((event) => {
        if (!mainFrame(event)) throw new Error("Expected the drawing window.");
        return screenAsk.takeInk(event.sender.id);
      }),
      assistantCommand: authorizedHandler(
        fromSelection,
        (value) => {
          if (isScreenAssistantCommand(value)) return value;
          throw new Error("Invalid screen assistant command.");
        },
        (_event, command) => screenAsk.assistantCommand(command),
      ),
      startLive: authorizedHandler(
        fromSelection,
        (value) => {
          if (isScreenAssistantLiveStart(value)) return value;
          throw new Error("Invalid Glide live voice start.");
        },
        (_event, { sdp }) => Effect.runPromise(screenAsk.startLive(sdp)),
      ),
      stopLive: authorizedHandler(fromSelection, parseVoiceLiveStop, (_event, { sessionId }) =>
        Effect.runPromise(screenAsk.stopLive(sessionId)),
      ),
      setIncludeScreen: authorizedHandler(
        fromSelection,
        (value) => {
          if (typeof value !== "boolean") throw new Error("Invalid screen sharing preference.");
          return value;
        },
        (_event, enabled) => Effect.runPromise(screenAsk.setIncludeScreen(enabled)),
      ),
      takeSnapshot: eventHandler((event) => {
        fromSelection(event);
        return Effect.runPromise(screenAsk.takeSnapshot());
      }),
      ready: eventHandler((event) => {
        fromSelection(event);
        screenAsk.ready();
      }),
      startSession: authorizedHandler(
        fromSelection,
        (value) => {
          if (isScreenAskSession(value)) return value;
          throw new Error("Invalid screen session.");
        },
        (_event, input) => Effect.runPromise(screenAsk.startSession(input)),
      ),
      captureSession: eventHandler((event) => {
        fromSelection(event);
        return Effect.runPromise(screenAsk.captureSession());
      }),
      setCompact: authorizedHandler(
        fromSelection,
        (value) => {
          if (typeof value !== "boolean") throw new Error("Invalid screen session size.");
          return value;
        },
        (_event, compact) => screenAsk.setCompact(compact),
      ),
      stopControl: eventHandler((event) => {
        fromSelection(event);
        return Effect.runPromise(screenAsk.stopControl());
      }),
      rememberDraft: authorizedHandler(
        fromSelection,
        (value) => {
          if (isScreenAskDraft(value)) return value;
          throw new Error("Invalid screen question draft.");
        },
        (_event, draft) => screenAsk.rememberDraft(draft),
      ),
      setSending: authorizedHandler(
        fromSelection,
        (value) => {
          if (typeof value === "boolean") return value;
          throw new Error("Invalid screen question send state.");
        },
        (_event, sending) => screenAsk.setSending(sending),
      ),
      openMainChat: eventHandler((event) => {
        fromSelection(event);
        screenAsk.openMainChat();
      }),
      showChat: authorizedHandler(
        fromSelection,
        (value) => {
          if (isScreenAskChat(value)) return value;
          throw new Error("Invalid screen question.");
        },
        (_event, chat) => screenAsk.showChat(chat),
      ),
      publishReplies: authorizedHandler(
        fromMain,
        (value) => {
          if (isScreenAskReplies(value)) return value;
          throw new Error("Invalid screen question replies.");
        },
        (_event, replies) => screenAsk.publishReplies(replies),
      ),
      microphoneAccess: eventHandler((event) => {
        fromMain(event);
        return microphone.status();
      }),
      requestMicrophone: eventHandler((event) => {
        fromMain(event);
        return microphone.request();
      }),
    },
  };
}

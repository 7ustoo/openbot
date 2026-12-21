import {
  SCREEN_ASSISTANT_QUEUE_LIMIT,
  SCREEN_ASSISTANT_TEXT,
  type ScreenAskWorkspace,
  type ScreenAssistantCommand,
  type ScreenAssistantView,
} from "@openbot/contracts/ipc";
import { ArrowUp, Button, Hand, Input, Keyboard, Layers, Mic, MicOff, Plus, Progress, Trash2, X } from "@openbot/ui";
import { createScrollFades } from "@openbot/ui/components/createScrollFades";
import { AgentAvatar } from "@openbot/ui/features/agents/AgentAvatar";
import { StopIcon } from "@openbot/ui/features/conversation/ConversationIcons";
import { VoiceWaveform } from "@openbot/ui/features/conversation/VoiceRecordingMorph";
import { useText } from "@openbot/ui/text";
import { createEffect, createSignal, createStore, flush, onSettled, Show } from "solid-js";
import { type CodexLivePort, createCodexLiveConversation } from "../conversation/stores/codex-live-conversation-store";
import { createVoiceConversation } from "../conversation/stores/voice-conversation-store";
import { screenAskPort } from "./screen-ask-port";
import { screenEndCommand, screenStopCommand } from "./screen-session";

type GlideVoice = Pick<
  ReturnType<typeof createVoiceConversation>,
  "dispose" | "interrupt" | "toggleMute" | "muted" | "phase" | "error" | "levels" | "downloadProgress"
>;

export function ScreenAssistantPanel(props: { workspace: ScreenAskWorkspace; shown: boolean; onClose: () => void }) {
  const { t, format, errorMessage } = useText();
  const port = screenAskPort();
  const consentFades = createScrollFades();
  const [view, setView] = createSignal<ScreenAssistantView | null>(null);
  const [state, setState] = createStore({
    sharing: false,
    confirming: false,
    typing: false,
    sending: false,
    dispatching: 0,
    draft: "",
    error: "",
    started: false,
    stopping: false,
  });
  let input: HTMLInputElement | undefined;
  let closeAfterWork = false;
  let lastView: ScreenAssistantView | undefined;
  const liveVoice = props.workspace.glide?.liveVoice === true;
  async function heard(text: string, utteranceId?: number) {
    if (/^(?:uh+|um+|h+m+|erm+|er+)[.!?,…]?$/iu.test(text.trim())) return false;
    if (screenStopCommand(text, t("agent.screenAsk.live.stopWord"))) {
      await stop();
      return false;
    }
    if (
      screenEndCommand(text, t("agent.screenAsk.live.end")) ||
      /^(?:hang up|end (?:the )?call|end screen mode)[.!?]?$/iu.test(text.trim())
    ) {
      close();
      return false;
    }
    return command({ kind: "say", text, voice: true, ...(state.sharing && utteranceId ? { utteranceId } : {}) });
  }
  const livePort: CodexLivePort = {
    startLive: (input) => port.screenAsk.startLive({ sdp: input.sdp }),
    stopLive: (input) => port.screenAsk.stopLive(input),
    onLiveEvent: (listener) =>
      port.screenAsk.onLiveEvent((event) => {
        if (event.type === "ended") listener(event);
      }),
  };
  const voice: GlideVoice = liveVoice
    ? createCodexLiveConversation({
        agentId: props.workspace.agentId,
        serverId: props.workspace.serverId,
        port: livePort,
        startMuted: true,
        inlineErrors: true,
      })
    : createVoiceConversation({
        agentId: props.workspace.agentId,
        serverId: props.workspace.serverId,
        voice: port.voice,
        serverOnline: () => true,
        quick: true,
        screenUtterance: (phase, utteranceId) => {
          if (!state.sharing || state.confirming || state.stopping) return;
          void port.screenAsk.assistantCommand({ kind: "speech", phase, utteranceId }).catch(() => {});
        },
        screenCommand: heard,
      });
  const confirmation = () => view()?.confirmation;
  const busy = () => Boolean(view()?.busy || confirmation());
  const queued = () => view()?.queued ?? 0;
  const waiting = () => t("channel.conversation.waitingCount", { count: queued() });
  const clearQueue = () => [waiting(), t("agent.screenAsk.live.clearQueue")].join(" · ");
  const placeholder = () => (busy() ? t("agent.screenAsk.live.queue") : t("agent.screenAsk.live.type"));
  const submitLabel = () => (busy() ? t("agent.screenAsk.live.queue") : t("agent.dock.send"));
  const progress = () => view()?.progress;
  const percent = () => {
    const step = progress();
    return step ? (100 * step.position) / step.total : 0;
  };
  const error = () => {
    const message = view()?.error;
    return (
      state.error ||
      voice.error() ||
      (message && errorMessage(new Error(message), t("error.computerUse.assistantFailed")))
    );
  };
  const expanded = () => Boolean(state.typing || confirmation() || error());
  const agent = () => props.workspace.agents.find((row) => row.id === props.workspace.agentId);
  const name = () => agent()?.name ?? props.workspace.serverName;
  const context = () => [props.workspace.serverName, view()?.model].filter(Boolean).join(" · ");
  const canStart = () => !state.started && !state.sharing;
  const listening = () => !voice.muted() && (voice.phase() === "listening" || voice.phase() === "thinking");
  const working = () => state.dispatching > 0 || busy() || (!voice.muted() && voice.phase() === "thinking");
  const mood = () => {
    if (error()) return "failed";
    if (working() && !confirmation()) return "working";
    if (view()?.reply) return "responded";
    return "idle";
  };
  const microphone = () => (voice.muted() ? t("conversation.voice.talkMode.open") : t("conversation.voice.mute"));
  const talkLabel = () => (canStart() ? t("agent.screenAsk.live.quickHint") : microphone());
  const live = () => !voice.muted();
  const talkPressed = () => (canStart() ? undefined : pressed(!voice.muted()));
  const shareLabel = () => (state.sharing ? t("agent.screenAsk.live.unshare") : t("agent.screenAsk.live.include"));
  const pressed = (value: boolean): "true" | "false" => (value ? "true" : "false");
  const status = () => {
    if (state.confirming) return t("common.connecting");
    if (confirmation()) return view()?.title || t("chat.marker.status.needsAttention");
    const step = progress();
    if (step)
      return t("composer.upload.progress", { sent: format.number(step.position), total: format.number(step.total) });
    if (busy() || state.dispatching) return view()?.title || t("conversation.tasks.section.working");
    if (canStart()) return t("agent.screenAsk.live.title");
    if (voice.muted()) return t("conversation.voice.phase.muted");
    if (voice.phase() === "starting") {
      const progress = voice.downloadProgress();
      return progress === null
        ? t("common.connecting")
        : t("conversation.voice.downloading", { progress: format.number(progress) });
    }
    if (voice.phase() === "thinking") return t("composer.voice.transcribing");
    return t("conversation.voice.phase.listening");
  };
  const fail = (cause: unknown) => {
    setState((next) => {
      next.error = errorMessage(cause, t("error.computerUse.assistantFailed"));
    });
  };
  async function command(next: ScreenAssistantCommand) {
    if (state.confirming || state.stopping) return false;
    setState((draft) => {
      draft.error = "";
      if (next.kind !== "prepare") draft.started = true;
      if (next.kind === "say") draft.dispatching++;
    });
    try {
      const response = port.screenAsk.assistantCommand(next);
      if (next.kind === "say") flush();
      await response;
      return true;
    } catch (cause) {
      fail(cause);
      return false;
    } finally {
      if (next.kind === "say")
        setState((draft) => {
          draft.dispatching--;
        });
    }
  }
  function close() {
    voice.dispose();
    props.onClose();
  }
  async function stop() {
    if (state.stopping) return;
    voice.interrupt();
    setState((next) => {
      next.stopping = true;
      next.error = "";
    });
    try {
      await port.screenAsk.stopControl();
    } catch (cause) {
      fail(cause);
    } finally {
      setState((next) => {
        next.stopping = false;
      });
    }
  }
  async function toggleShare() {
    if (state.confirming) return false;
    const previous = state.sharing;
    const resumeMicrophone = !voice.muted();
    if (resumeMicrophone) voice.toggleMute();
    setState((next) => {
      next.confirming = true;
      next.error = "";
    });
    try {
      const enabled = await port.screenAsk.setIncludeScreen(!previous);
      if (previous !== enabled) {
        closeAfterWork = false;
        lastView = undefined;
        setView(null);
      }
      setState((next) => {
        next.sharing = enabled;
      });
      return enabled;
    } catch (cause) {
      fail(cause);
      return false;
    } finally {
      setState((next) => {
        next.confirming = false;
      });
      if (resumeMicrophone && voice.muted()) voice.toggleMute();
    }
  }
  function prepare() {
    if (state.confirming || state.stopping) return;
    void port.screenAsk.assistantCommand({ kind: "prepare" }).catch(() => {});
  }
  function microphoneToggle() {
    if (voice.muted()) prepare();
    setState((next) => {
      next.started = true;
      next.error = "";
    });
    voice.toggleMute();
  }
  async function start() {
    if (state.confirming) return;
    if (state.started || state.sharing || (await toggleShare())) microphoneToggle();
  }
  function startAsSaved() {
    const glide = props.workspace.glide;
    if (glide?.microphone && voice.muted()) microphoneToggle();
    if (glide?.screen && !state.sharing) void toggleShare();
  }
  function typeRequest() {
    closeAfterWork = false;
    setState((next) => {
      next.typing = !next.typing;
    });
    flush();
    if (state.typing) {
      input?.focus();
      prepare();
    }
  }
  async function send() {
    const text = state.draft.trim();
    if (!text || state.sending) return;
    const before = lastView;
    setState((next) => {
      next.sending = true;
    });
    const sent = await command({ kind: "say", text });
    const settled = lastView !== before && !lastView?.busy && !lastView?.confirmation;
    setState((next) => {
      next.sending = false;
      if (!sent || text !== next.draft.trim()) return;
      next.draft = "";
      closeAfterWork = !settled;
      if (settled) next.typing = false;
    });
  }
  let startedAsSaved = false;
  createEffect(
    () => props.shown,
    (shown) => {
      if (!shown || startedAsSaved) return;
      startedAsSaved = true;
      startAsSaved();
    },
  );
  let wasExpanded = false;
  createEffect(expanded, (open) => {
    if (wasExpanded === open) return;
    wasExpanded = open;
    void port.screenAsk.setCompact(!open).catch(fail);
  });
  onSettled(() => {
    const unlisten = port.screenAsk.onAssistantView((next) => {
      if (!liveVoice && next.confirmation && next.confirmation.requestId !== lastView?.confirmation?.requestId)
        voice.interrupt();
      if (lastView?.queued === SCREEN_ASSISTANT_QUEUE_LIMIT && next.queued !== SCREEN_ASSISTANT_QUEUE_LIMIT) {
        setState((draft) => {
          if (draft.error === t("error.computerUse.queueFull")) draft.error = "";
        });
      }
      lastView = next;
      setView(next);
      if (closeAfterWork && !next.busy && !next.confirmation) {
        closeAfterWork = false;
        setState((draft) => {
          if (!draft.draft && !draft.sending) draft.typing = false;
        });
      }
    });
    const key = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return;
      if (event.key === "Escape") {
        event.preventDefault();
        if (working()) void stop();
        else if (state.typing) typeRequest();
        else close();
      }
    };
    window.addEventListener("keydown", key);
    const unlistenLive = liveVoice
      ? port.screenAsk.onLiveEvent((event) => {
          if (event.type === "request") void heard(event.text);
        })
      : undefined;
    return () => {
      unlisten();
      unlistenLive?.();
      consentFades.stop();
      window.removeEventListener("keydown", key);
    };
  });
  return (
    <section
      class="screen-assistant"
      data-expanded={expanded() ? "" : undefined}
      aria-label={t("agent.screenAsk.live.title")}
    >
      <div class="screen-assistant-head">
        <span class="screen-assistant-identity" role="img" aria-label={name()} title={[name(), context()].join(" · ")}>
          <AgentAvatar class="screen-assistant-avatar" agent={agent()} mood={mood()} motion="idle" workingFaces />
        </span>
        <Button
          class="screen-assistant-talk"
          variant="ghost"
          aria-label={talkLabel()}
          title={talkLabel()}
          aria-pressed={talkPressed()}
          aria-busy={pressed(working())}
          data-live={live() ? "" : undefined}
          disabled={state.confirming}
          onClick={() => (canStart() ? void start() : microphoneToggle())}
        >
          <span class="screen-assistant-disc">
            <Show when={state.started && voice.muted()} fallback={<Mic aria-hidden="true" />}>
              <MicOff aria-hidden="true" />
            </Show>
          </span>
          <Show
            when={listening() && !working()}
            fallback={
              <span class="screen-assistant-status" role="status">
                {status()}
              </span>
            }
          >
            <span class="screen-assistant-listening" role="status" aria-label={status()}>
              <VoiceWaveform levels={voice.levels()} class="screen-assistant-wave" />
            </span>
          </Show>
        </Button>
        <div class="screen-assistant-modes">
          <Button
            size="icon-sm"
            aria-label={t("agent.screenAsk.live.type")}
            title={t("agent.screenAsk.live.type")}
            variant="ghost"
            aria-pressed={pressed(state.typing)}
            onClick={typeRequest}
          >
            <Keyboard aria-hidden="true" />
          </Button>
          <Button
            size="icon-sm"
            aria-label={shareLabel()}
            title={shareLabel()}
            variant="ghost"
            aria-pressed={pressed(state.sharing)}
            disabled={state.confirming}
            onClick={() => void toggleShare()}
          >
            <Hand aria-hidden="true" />
          </Button>
        </div>
        <div class="screen-assistant-tools">
          <Show when={view()?.reply || view()?.marks.length}>
            <Button
              size="icon-sm"
              aria-label={t("agent.screenAsk.live.clear")}
              title={t("agent.screenAsk.live.clear")}
              variant="ghost"
              onClick={() => void command({ kind: "clear" })}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </Show>
          <Show when={queued() > 0}>
            <Button
              size="sm"
              class="screen-assistant-queue"
              aria-label={clearQueue()}
              title={clearQueue()}
              variant="ghost"
              onClick={() => void command({ kind: "clearQueue" })}
            >
              <Layers class="screen-assistant-layers" aria-hidden="true" />
              <X class="screen-assistant-remove" aria-hidden="true" />
              {format.number(queued())}
            </Button>
          </Show>
          <Button
            size="icon-sm"
            variant="ghost"
            class="screen-assistant-stop"
            aria-label={t("chat.awaiting.stop")}
            title={t("chat.awaiting.stop")}
            disabled={!working() || state.stopping}
            onClick={() => void stop()}
          >
            <StopIcon />
          </Button>
          <Button
            size="icon-sm"
            aria-label={t("agent.screenAsk.live.end")}
            title={t("agent.screenAsk.live.end")}
            variant="ghost"
            onClick={close}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        <Show when={progress()}>
          <Progress
            class="screen-assistant-progress"
            value={percent()}
            aria-label={t("conversation.tasks.section.working")}
          />
        </Show>
      </div>
      <Show when={confirmation()}>
        {(request) => (
          <section class="screen-assistant-consent" aria-labelledby="screen-assistant-request">
            <strong
              id="screen-assistant-request"
              role="alert"
              ref={consentFades.bind}
              class={consentFades.classes()}
              onScroll={consentFades.measure}
            >
              {request().text}
            </strong>
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void command({ kind: "dismiss", requestId: request().requestId })}
              >
                {t("common.cancel")}
              </Button>
              <Button size="sm" onClick={() => void command({ kind: "accept", requestId: request().requestId })}>
                {t("agent.screenAsk.live.approve")}
              </Button>
            </div>
          </section>
        )}
      </Show>
      <Show when={!confirmation() && state.typing}>
        <form
          class="screen-assistant-entry"
          onSubmit={(event) => {
            event.preventDefault();
            input?.focus();
            void send();
          }}
        >
          <div class="screen-assistant-field">
            <Input
              ref={input}
              value={state.draft}
              maxlength={SCREEN_ASSISTANT_TEXT}
              placeholder={placeholder()}
              aria-label={t("agent.screenAsk.live.type")}
              onValueChange={(value) =>
                setState((next) => {
                  next.draft = value;
                })
              }
            />
            <Button
              size="icon-sm"
              type="submit"
              aria-label={submitLabel()}
              title={submitLabel()}
              disabled={!state.draft.trim() || state.confirming || state.sending}
            >
              <Show when={busy()} fallback={<ArrowUp aria-hidden="true" />}>
                <Plus aria-hidden="true" />
              </Show>
            </Button>
          </div>
        </form>
      </Show>
      <Show when={!confirmation() && error()}>
        {(message) => (
          <p role="alert" class="screen-assistant-error">
            {message()}
          </p>
        )}
      </Show>
    </section>
  );
}

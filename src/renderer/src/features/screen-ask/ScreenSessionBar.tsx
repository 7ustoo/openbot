import type { ChatWindowTarget } from "@openbot/contracts/ipc";
import { Button, IconButton, Mic, MicOff, Stop } from "@openbot/ui";
import { VoiceWaveform } from "@openbot/ui/features/conversation/VoiceRecordingMorph";
import { useText } from "@openbot/ui/text";
import { createEffect, Show } from "solid-js";
import { createVoiceConversation } from "../conversation/stores/voice-conversation-store";
import { screenAskPort } from "./screen-ask-port";
import { screenEndCommand, screenStopCommand } from "./screen-session";

export function ScreenSessionBar(props: {
  session: ChatWindowTarget;
  stopping: boolean;
  onCommand: (text: string) => Promise<boolean>;
  onStop: () => Promise<void>;
  onClose: () => void;
  onError: () => void;
}) {
  const { t, format } = useText();
  const voice = createVoiceConversation({
    agentId: props.session.agentId,
    serverId: props.session.serverId,
    voice: screenAskPort().voice,
    serverOnline: () => true,
    screenCommand: async (text) => {
      if (screenEndCommand(text, t("agent.screenAsk.live.end"))) {
        props.onClose();
        return false;
      }
      if (!screenStopCommand(text, t("agent.screenAsk.live.stopWord"))) return props.onCommand(text);
      await stop();
      return false;
    },
  });
  createEffect(voice.error, (error) => {
    if (error) props.onError();
  });
  function toggleMute() {
    voice.toggleMute();
  }
  async function stop() {
    if (!voice.muted()) toggleMute();
    await props.onStop();
  }
  const status = () => {
    if (voice.muted()) return t("conversation.voice.phase.muted");
    if (voice.phase() === "starting") {
      const progress = voice.downloadProgress();
      return progress === null
        ? t("conversation.voice.phase.starting")
        : t("conversation.voice.downloading", { progress: format.number(progress) });
    }
    if (voice.phase() === "thinking") return t("composer.voice.transcribing");
    return t("conversation.voice.phase.listening");
  };
  const microphone = () => (voice.muted() ? t("conversation.voice.talkMode.open") : t("conversation.voice.mute"));
  return (
    <>
      <Show when={voice.error()}>
        {(error) => (
          <p role="alert" class="agent-dock-error">
            {error()}
          </p>
        )}
      </Show>
      <div class="screen-session-bar" data-muted={voice.muted() ? "" : undefined}>
        <IconButton
          label={microphone()}
          tooltip={microphone()}
          variant="ghost"
          disabled={props.stopping}
          onClick={toggleMute}
        >
          <Show when={voice.muted()} fallback={<Mic aria-hidden="true" />}>
            <MicOff aria-hidden="true" />
          </Show>
        </IconButton>
        <span role="status">{status()}</span>
        <VoiceWaveform levels={voice.levels().slice(-14)} class="screen-session-wave" />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={props.stopping}
          title={t("composer.send.stop")}
          onClick={() => void stop()}
        >
          <Stop aria-hidden="true" />
          {t("chat.awaiting.stop")}
        </Button>
      </div>
    </>
  );
}

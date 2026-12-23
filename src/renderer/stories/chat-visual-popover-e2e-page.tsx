import { ChatVisual } from "@openbot/ui/features/conversation/ChatVisual";
import { render } from "@solidjs/web";
import "../../../packages/ui/src/features/conversation/styles/chat-visual.css";

declare global {
  interface Window {
    showChatVisual: (page: { html: string; height?: number | undefined; runs: boolean }) => void;
  }
}

window.showChatVisual = ({ html, height, runs }) => {
  render(
    () => (
      <main style={{ width: "656px" }}>
        <ChatVisual html={html} title="Report" height={height} remoteContent={runs} onOpenLink={() => undefined} />
        <p>Next message in the chat</p>
      </main>
    ),
    document.body,
  );
};

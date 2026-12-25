import type { AgentSummary } from "@openbot/contracts/ipc";
import { redactPostText, redactText } from "@openbot/logging";

type ProfileText = Pick<AgentSummary, "title" | "description">;

const MASK = "[redacted]";

export function readAgentText(payload: ProfileText & Pick<AgentSummary, "id">): string {
  const { title, description, ...setup } = payload;
  const profile = JSON.stringify({ title: redactPostText(title), description: redactPostText(description) });
  const maskedSetup = redactText(JSON.stringify(setup));
  return maskedSetup.startsWith("{") ? `${profile.slice(0, -1)},${maskedSetup.slice(1)}` : maskedSetup;
}

export function maskSavedOverProfile(
  saved: ProfileText,
  next: { [Field in keyof ProfileText]?: string | undefined },
): keyof ProfileText | null {
  if (savesReadMask(saved.description, next.description)) return "description";
  return savesReadMask(saved.title, next.title) ? "title" : null;
}

function savesReadMask(saved: string, next: string | undefined): boolean {
  return next !== undefined && maskCount(next) > 0 && hiddenSecretCount(next) < hiddenSecretCount(saved);
}

function hiddenSecretCount(text: string): number {
  return maskCount(redactPostText(text)) - maskCount(text);
}

function maskCount(text: string): number {
  return text.split(MASK).length - 1;
}

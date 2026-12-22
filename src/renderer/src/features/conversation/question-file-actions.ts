import type { AgentThreadViewProps } from "@openbot/ui/features/conversation/threads/AgentThreadView";

export type OpenQuestionFile = NonNullable<AgentThreadViewProps["onOpenFile"]>;

type OpenFilePath = (path: string, asWritten?: string) => void;

export interface QuestionFileActions {
  onOpenSharedFile?: OpenFilePath | undefined;
  onOpenWorkspaceFile?: OpenFilePath | undefined;
}

export function questionFileActions(
  open: OpenQuestionFile | undefined,
  agentId: string | undefined,
): QuestionFileActions {
  if (!open) return {};
  return {
    onOpenSharedFile: (path, asWritten) => open("shared", agentId, path, asWritten),
    onOpenWorkspaceFile: agentId ? (path, asWritten) => open("workspace", agentId, path, asWritten) : undefined,
  };
}

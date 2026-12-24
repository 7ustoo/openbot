import type { AgentApproval, AgentPromptQuestion } from "@openbot/contracts/ipc";
import type { AgentProfile } from "../../data";
import type { MediaApprovalControls } from "../conversation/MediaApprovalCard";
import type { SendShortcut } from "../conversation/send-shortcut";

interface SidebarOpenRequestBase {
  id: string;
  agent: AgentProfile;
  requestId: string | number;
  threadId: string | null;
  place: string | null;
  detail: string | null;
  askedAt: string | null;
  answerable: boolean;
}

export type SidebarOpenRequest = SidebarOpenRequestBase &
  (
    | { kind: "question"; questions: AgentPromptQuestion[] }
    | { kind: "approval"; approval: AgentApproval }
    | { kind: "takeover" }
  );

export type SidebarOpenQuestion = Extract<SidebarOpenRequest, { kind: "question" }>;
export type SidebarOpenApproval = Extract<SidebarOpenRequest, { kind: "approval" }>;

export interface SidebarOpenRequests {
  items: readonly SidebarOpenRequest[];
  media?: MediaApprovalControls | undefined;
  sendShortcut?: SendShortcut | undefined;
  onAnswer: (request: SidebarOpenQuestion, answers: Record<string, string[]>) => Promise<boolean>;
  onRespond: (request: SidebarOpenApproval, decision: "accept" | "decline") => Promise<boolean>;
  onOpen: (request: SidebarOpenRequest) => void;
  onOpenLink: (url: string) => void;
}

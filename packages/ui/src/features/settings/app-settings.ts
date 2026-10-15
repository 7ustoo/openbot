export type ExternalLinkTarget = "Default browser" | "OpenBot";

import { type AgentMemoryLimit, type BusyMessageMode, DEFAULT_AGENT_MEMORY_LIMIT } from "@openbot/contracts/ipc";
/** The sound materials of sound feedback, by their cuelume theme names. */
export const SOUND_THEMES = ["default", "mech", "bubble", "press"] as const;
export type SoundTheme = (typeof SOUND_THEMES)[number];
/** What the sound picker shows: no sounds, or sounds in one theme. */
export type SoundChoice = "off" | SoundTheme;

export interface GeneralSettingsValue {
  launchAtLogin: boolean;
  keepRunningInBackground: boolean;
  restoreLastWorkspace: boolean;
  externalLinkTarget: ExternalLinkTarget;
  desktopNotifications: boolean;
  /** Notifications show the start of the agent's reply, question or command. */
  notificationPreview: boolean;
  macBookNotch: boolean;
  macBookNotchHaptics: boolean;
  macBookNotchIdle: boolean;
  macBookNotchAdditionalDisplays: boolean;
  /** The compact Dynamic Island size, as percents of the default. */
  macBookNotchWidthPercent: number;
  macBookNotchHeightPercent: number;
  /** The user's choice for each server, by server id. A server with no choice uses `macBookNotchNewServers`. */
  macBookNotchServers: Record<string, boolean>;
  /** Whether the island shows a server with no choice of its own, such as a server added later. */
  macBookNotchNewServers: boolean;
  taskCompletionSound: boolean;
  /** What a message sent to a busy agent does, unless the agent or the message sets its own. */
  busyMessageMode: BusyMessageMode;
  /** How many memories one agent on this computer can hold. */
  agentMemoryLimit: AgentMemoryLimit;
  /** Short sounds that confirm the user's own actions, such as a click or a sent message. */
  soundFeedback: boolean;
  soundTheme: SoundTheme;
  /**
   * Turbo mode. Agents run commands and change files without asking. Permission grants and site
   * publishing still ask, so this is not the same as "no boundary at all".
   */
  turboMode: boolean;
  autoDownloadUpdates: boolean;
  /** Owners and admins of a joined server can start an update of this computer. */
  allowRemoteUpdates: boolean;
  /** Restart into a downloaded update when no work runs. */
  autoInstallUpdates: boolean;
  productAnalytics: boolean;
}

export const DEFAULT_GENERAL_SETTINGS: GeneralSettingsValue = {
  launchAtLogin: true,
  keepRunningInBackground: false,
  restoreLastWorkspace: true,
  externalLinkTarget: "Default browser",
  desktopNotifications: true,
  notificationPreview: true,
  macBookNotch: true,
  macBookNotchHaptics: true,
  macBookNotchIdle: true,
  macBookNotchAdditionalDisplays: true,
  macBookNotchWidthPercent: 100,
  macBookNotchHeightPercent: 100,
  macBookNotchServers: {},
  macBookNotchNewServers: true,
  taskCompletionSound: true,
  busyMessageMode: "queue",
  agentMemoryLimit: DEFAULT_AGENT_MEMORY_LIMIT,
  soundFeedback: false,
  soundTheme: "default",
  turboMode: false,
  autoDownloadUpdates: true,
  allowRemoteUpdates: true,
  autoInstallUpdates: false,
  productAnalytics: true,
};

// An InstanceTransferService for the e2e scripts that move transfer files: an empty instance, or
// agents that have only workspace files. Every other boundary call fails.

import { dirname, join } from "node:path";
import { Effect } from "effect";
import { type InstanceTransferOptions, InstanceTransferService } from "../src/main/instance-transfer-service";
import { LocalSkillFailure } from "../src/main/local-skill-library";
import { SkillMarketplaceFailure } from "../src/main/skill-marketplace-service";

function unexpected(operation: string): Error {
  return new Error(`Unexpected boundary call: ${operation}`);
}

type AgentSummary = ReturnType<InstanceTransferOptions["agents"]["listAgents"]>[number];

export function emptyInstanceTransferService(
  uploadDirectory: string,
  /** Agents with no routines, memories or avatar, that an export reads. */
  exported: readonly AgentSummary[] = [],
): InstanceTransferService {
  /** An empty answer for an agent of `exported`; any other agent is a boundary call that must not happen. */
  const forExported =
    <T>(operation: string, value: T) =>
    (agentId: string): T => {
      if (exported.some((agent) => agent.id === agentId)) return value;
      throw unexpected(operation);
    };
  const agents: InstanceTransferOptions["agents"] = {
    listAgents: () => [...exported],
    listRoutines: forExported("listRoutines", []),
    listMemories: forExported("listMemories", []),
    getMemorySelection: forExported("getMemorySelection", { selections: [] }),
    setMemoryInclusion: (_input) => {
      throw unexpected("setMemoryInclusion");
    },
    resolveAvatar: forExported("resolveAvatar", null),
    setAgentHidden: (_input) => Effect.fail(unexpected("setAgentHidden")),
    readTransferHistory: (_agentId) => {
      throw unexpected("readTransferHistory");
    },
    resolveTransferFile: (_attachmentId) => Effect.die(unexpected("resolveTransferFile")),
    importTransferHistory: (_input, _readerId) => Effect.die(unexpected("importTransferHistory")),
    channels: {
      store: {
        ids: () => [],
        get: (_channelId) => {
          throw unexpected("channels.get");
        },
        messages: (_channelId) => {
          throw unexpected("channels.messages");
        },
        update: (_channel, _changes) => {
          throw unexpected("channels.update");
        },
      },
      images: {
        resolve: (_channel) => {
          throw unexpected("channels.images.resolve");
        },
      },
      command: (_command, _actor) => Effect.fail(unexpected("channels.command")),
      setImage: (_channelId, _image) => Effect.fail(unexpected("channels.setImage")),
    },
    listChannelMemories: (_channelId) => {
      throw unexpected("listChannelMemories");
    },
    listChannelRoutines: (_channelId) => {
      throw unexpected("listChannelRoutines");
    },
    createChannelMemory: (_input) => {
      throw unexpected("createChannelMemory");
    },
    createChannelRoutine: (_input) => {
      throw unexpected("createChannelRoutine");
    },
    deleteChannel: (_channelId) => Effect.fail(unexpected("deleteChannel")),
  };
    channelActor: () => ({ id: "local", name: "You" }),
    sharedRoot: join(dirname(uploadDirectory), "shared"),
    appVersion: "e2e",
    agents,
    skills,
    settings,
    timezone: () => "UTC",
  };
  return new InstanceTransferService(options);
}

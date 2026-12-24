import { type AgentSummary, workspaceAccessEnforced } from "@openbot/contracts/ipc";
import type { DynamicRecord } from "@openbot/contracts/runtime-values";
import { createOpenBotLogger } from "@openbot/logging";
import { Effect } from "effect";
import type { AgentClient } from "../agent-client";
import { providerCheckTimeoutMs } from "../disk-restore";
import { decodeRecordResponse, getRecord, getString } from "../protocol";

const logger = createOpenBotLogger("codex-windows-sandbox");

const READINESS_TIMEOUT_MS = 5_000;

export type CodexWindowsSandboxConfig = { "windows.sandbox"?: "unelevated" };

export const codexWindowsSandboxConfig = Effect.fn("Agent.codexWindowsSandboxConfig")(function* (
  agent: Pick<AgentSummary, "access">,
  client: AgentClient,
  ownConfig: DynamicRecord | null,
): Effect.fn.Return<CodexWindowsSandboxConfig> {
  if (process.platform !== "win32" || !workspaceAccessEnforced(agent)) return {};
  const readiness = yield* readReadiness(client);
  if (!needsUnelevatedSandbox(readiness, ownConfig)) return {};
  logger.info("Codex has no ready Windows sandbox. OpenBot uses the one that needs no administrator.", { readiness });
  return { "windows.sandbox": "unelevated" };
});

function readReadiness(client: AgentClient): Effect.Effect<string | null> {
  return client
    .request("windowsSandbox/readiness", undefined, decodeRecordResponse, providerCheckTimeoutMs(READINESS_TIMEOUT_MS))
    .pipe(
      Effect.map((response) => getString(response, "status")),
      Effect.catch((failure) =>
        Effect.sync(() => {
          logger.warn("Codex did not say if its Windows sandbox is ready. OpenBot does not change it.", {
            message: failure.cause instanceof Error ? failure.cause.message : String(failure.cause),
          });
          return null;
        }),
      ),
    );
}

function needsUnelevatedSandbox(readiness: string | null, ownConfig: DynamicRecord | null): boolean {
  const currentMode = getString(getRecord(getRecord(ownConfig, "config"), "windows"), "sandbox");
  if (readiness === "updateRequired") return currentMode === null || currentMode === "elevated";
  return readiness === "notConfigured" && ownConfig !== null && currentMode === null;
}

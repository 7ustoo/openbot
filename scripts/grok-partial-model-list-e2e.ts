import { AGENT_PROVIDERS } from "@openbot/contracts/ipc";
const FALLBACK = "grok-4.6";
  toolCanUseTab: () => false,
  await waitFor("the restart to end", async () => {
    const row = agents.getStatus().providers?.find((provider) => provider.id === "grok");
    return row !== undefined && !row.restartPending;
  });
  assert.equal(report.restartWithoutModel.model, FALLBACK, "A model that every list lacks still moves.");

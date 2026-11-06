//   3. Control: after a restart whose lists all lack the model, the agent moves to the first built-in model.
import { AGENT_PROVIDERS } from "@openbot/contracts/ipc";
// The short list lacks the Grok default (`grok-4.7`), so an agent moves to its first model.
const FALLBACK = "grok-4.6";
/**
 * returns when the restart is done: a restart while one is still pending does nothing.
 */
  await waitFor("the restart to end", async () => {
    const row = agents.getStatus().providers?.find((provider) => provider.id === "grok");
    return row !== undefined && !row.restartPending;
  });
  // 3. Control: every list lacks the model. The agent moves to the first built-in model, after a second list.
  assert.equal(report.restartWithoutModel.model, FALLBACK, "A model that every list lacks still moves.");

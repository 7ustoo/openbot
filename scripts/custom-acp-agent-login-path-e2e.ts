// this is the normal macOS setup. Both ways the agent starts must work: Check agent, and the `acp`
// provider driver that lists its models. `bun run test:custom-agents:login-path`; exit 0 = both
// worked. Writes .openbot-build/custom-acp-agent-login-path-e2e/report.json.
import { Effect } from "effect";
import { createCustomAgentChanges } from "../src/main/custom-agent-changes";
import { stopClients, xorCipher } from "./provider-fakes/host";
const report: { passed: boolean; check?: unknown; models?: unknown; error?: string } = { passed: false };
  const store = new CustomAgentStore({ path: join(root, "custom-agents.json"), cipher: xorCipher });
  await runCauseEffect(
    store.save({ id: "alpha", name: "Alpha", command: executable, args: [], env: [], usagePrompt: null }),
  );
  // Check agent, before the user saves an agent. Only the store's environment check is used.
  const unused = () => Effect.die(new Error("Check agent changes no agent."));
  const changes = createCustomAgentChanges({
    service: {
      saveCustomAgent: unused,
      removeCustomAgent: unused,
      reloadCustomAgents: unused,
      customAgentUsage: unused,
    },
    customAgents: store,
  });
  const check = await runCauseEffect(changes.check({ command: executable, args: [], env: [] }));
  report.check = check;
  assert.equal(check.agentName, "fake", "Check agent starts the agent.");

  await stopClients(clients);

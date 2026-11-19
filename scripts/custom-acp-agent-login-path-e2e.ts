import { Effect } from "effect";
import { createCustomAgentChanges } from "../src/main/custom-agent-changes";
import { stopClients, xorCipher } from "./provider-fakes/host";
const report: { passed: boolean; check?: unknown; models?: unknown; error?: string } = { passed: false };
  const store = new CustomAgentStore({ path: join(root, "custom-agents.json"), cipher: xorCipher });
  await runCauseEffect(
    store.save({ id: "alpha", name: "Alpha", command: executable, args: [], env: [], usagePrompt: null }),
  );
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

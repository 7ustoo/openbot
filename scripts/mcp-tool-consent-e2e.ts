      const tool = called ? undefined : namespace?.tools?.find((entry) => entry.name === toolName);
        tool && namespace?.name
              name: tool.name,
  // Moving the agent from Ask first to Full access answers for it at once.
  await runCauseEffect(policy.set({ agentId: "manual", autoApprove: true }));
  record("Full access: no card", await rig.call("manual", "other/echo_b"), (o) => {
  await runCauseEffect(policy.set({ agentId: "manual", autoApprove: false }));
  record("Ask first again: card", await rig.call("manual", "other/echo_b", allowOnce), (o) => {

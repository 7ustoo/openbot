      const tool = called ? undefined : namespace?.tools?.find((entry) => entry.name === toolName);
        tool && namespace?.name
              name: tool.name,
/** The user's answer to a card. Null leaves the card waiting. */
type Choose = (card: Card) => Record<string, string[]> | null;
  readonly #unsubscribe: () => void;
    // The application answers waiting requests when a grant changes (`AgentService.notifyAgentsChanged`).
    this.#unsubscribe = setup.policy.subscribe(() => this.#registry.answerGrantedRequests());
      const answers = this.#choose(card);
      if (!answers) return;
      runCauseEffect(this.#registry.respondToPrompt({ requestId: event.requestId, answers })).catch((error: unknown) =>
        this.#errors.push(String(error)),
    this.#unsubscribe();
  // Moving the agent from Ask first to Full access answers for it at once.
  await runCauseEffect(policy.set({ agentId: "manual", autoApprove: true }));
  record("Full access: no card", await rig.call("manual", "other/echo_b"), (o) => {
  await runCauseEffect(policy.set({ agentId: "manual", autoApprove: false }));
  record("Ask first again: card", await rig.call("manual", "other/echo_b", allowOnce), (o) => {
  // A card that waits when the agent moves to Full access is answered without the user.
  const grantWhileWaiting: Choose = (card) => {
    void runCauseEffect(policy.set({ agentId: card.agentId, autoApprove: true }));
    return null;
  };
  record(
    "card waits, then Full access: answered once",
    await rig.call("manual", "other/echo_a", grantWhileWaiting),
    (o) => {
      oneCard(o);
      ran(o, "other/echo_a");
      assert.deepEqual(o.responses, [{ action: "accept", persist: null, contentKeys: [] }]);
      assert.deepEqual(o.errors, []);
    },
  );
  await runCauseEffect(policy.set({ agentId: "manual", autoApprove: false }));
  // A tool that the user set to ask every time: Codex offers no Always allow for it. Full access still
  // answers it, and Ask first keeps its card.
    "tool set to ask every time, auto approve on: no card, accepted once",
    },
  );
  assert.doesNotMatch(
    await savedApprovals(restricted),
    /approval_mode = "approve"/,
    "auto approve saved a tool approval",
  );
  record(
    "tool set to ask every time, auto approve off: card without Always allow",
    await rig.call("manual", "probe/echo_a", deny),
  // Full access covers Computer Use too; Ask first still shows its card.
  record("Computer Use tool, auto approve on: no card", await rig.call("auto", "computer_use/echo_a"), (o) => {
    noCard(o);
  record(
    "Computer Use tool, auto approve off: card",
    await rig.call("manual", "computer_use/echo_b", allowOnce),
    (o) => {
      oneCard(o);
      ran(o, "computer_use/echo_b");
    },
  );
  record(
    "Computer Use tool, auto approve on but Workspace only: card",
    await rig.call("boxed", "computer_use/echo_a", allowOnce),
    (o) => {
      oneCard(o);
      ran(o, "computer_use/echo_a");
    },
  );

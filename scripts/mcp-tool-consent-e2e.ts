  ask_http: async () => {
    const reply = await ask({ mode: "url", message: "Sign in", url: "http://example.com/login", elicitationId: "e2" });
    return "http:" + reply.action;
  },
      const tool = called ? undefined : namespace?.tools?.find((entry) => entry.name === toolName);
        tool && namespace?.name
              name: tool.name,
type Choose = (card: Card) => Record<string, string[]> | null;
  readonly #unsubscribe: () => void;
      browser: {
        listTabs: () => [],
        toolCanUseTab: () => false,
        beginTakeover: () => Effect.succeed(false),
        endTakeover: () => {},
      },
      routines: { markNeedsAttention: () => {}, markRunningForTurn: () => {}, runsTurn: () => false },
    this.#unsubscribe = setup.policy.subscribe(() => this.#registry.answerGrantedRequests());
      const answers = this.#choose(card);
      if (!answers) return;
      runCauseEffect(this.#registry.respondToPrompt({ requestId: event.requestId, answers })).catch((error: unknown) =>
        this.#errors.push(String(error)),
    this.#unsubscribe();
  await runCauseEffect(policy.set({ agentId: "manual", autoApprove: true }));
  record("Full access: no card", await rig.call("manual", "other/echo_b"), (o) => {
  await runCauseEffect(policy.set({ agentId: "manual", autoApprove: false }));
  record("Ask first again: card", await rig.call("manual", "other/echo_b", allowOnce), (o) => {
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
  record(
    "HTTPS sign-in requires a decision even with auto approval",
    await rig.call("auto", "probe/ask_url", () => ({ [DECISION]: ["Don't sign in"] })),
    (o) => {
      oneCard(o);
      assert.deepEqual(
        o.cards[0]?.questions[0]?.options?.map((option) => option.label),
        ["Continue", "Don't sign in"],
      );
      assert.equal(o.toolText, "probe/ask_url:url:decline");
      assert.deepEqual(o.errors, []);
    },
  );
  record("HTTP sign-in is declined with a notice and no card", await rig.call("auto", "probe/ask_http"), (o) => {
    assert.equal(o.toolText, "probe/ask_http:http:decline");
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

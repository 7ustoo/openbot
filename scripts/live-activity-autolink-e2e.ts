  "packages/team-client/src/message-summary.ts",
        listAgents: () => [],
    assert.equal(
      service.showsEvent("fixture-session", { agentId: "fixture-agent", kind: "reply" }, null, Date.now()),
      true,
    );
        result.cleanup.registrationRemoved = !service.showsEvent(
          "fixture-session",
          { agentId: "fixture-agent", kind: "reply" },
          null,
          Date.now(),
        );

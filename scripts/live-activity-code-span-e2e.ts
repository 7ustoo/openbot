  "packages/team-client/src/message-summary.ts",
    assert.equal(service.showsEvent("fixture-session", { agentId: "fixture-agent", kind: "reply" }, null, null), true);
        result.cleanup.registrationRemoved = !service.showsEvent(
          "fixture-session",
          { agentId: "fixture-agent", kind: "reply" },
          null,
          null,
        );

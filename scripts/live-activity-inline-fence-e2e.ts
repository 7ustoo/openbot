  { name: "backtick-fence", input: "```js\nconst x = 1;\n```\nDone.", expected: "Done." },
  { name: "tilde-fence-info-backtick", input: "~~~ uses `tick`\nx\n~~~\nDone.", expected: "Done." },
  { name: "backtick-fence-only", input: "```js\nconst x = 1;\n```", expected: "`const x = 1;`" },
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

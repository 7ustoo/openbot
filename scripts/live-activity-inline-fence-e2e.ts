  // The detail shows the lead of a reply, so a code block gives way to the prose after it.
  { name: "backtick-fence", input: "```js\nconst x = 1;\n```\nDone.", expected: "Done." },
  { name: "tilde-fence-info-backtick", input: "~~~ uses `tick`\nx\n~~~\nDone.", expected: "Done." },
  // A reply with no prose shows its code.
  { name: "backtick-fence-only", input: "```js\nconst x = 1;\n```", expected: "`const x = 1;`" },
  "packages/team-client/src/message-summary.ts",
    assert.equal(service.showsEvent("fixture-session", { agentId: "fixture-agent", kind: "reply" }, null, null), true);
        result.cleanup.registrationRemoved = !service.showsEvent(
          "fixture-session",
          { agentId: "fixture-agent", kind: "reply" },
          null,
          null,
        );

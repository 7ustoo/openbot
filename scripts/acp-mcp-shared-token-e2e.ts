/**
 * 2.1.4 names the calling session in `_meta`.
 */
async function whoami(session: LocalMcpSession, caller?: string): Promise<string> {
    const result = await client.callTool({
      name: "whoami",
      arguments: {},
      ...(caller === undefined ? {} : { _meta: { "ai.opencode/sessionID": caller } }),
    });

  // Both chats in a turn at once: the session that OpenCode names gets the call.
  assert.equal(await whoami(first, "thread-second"), "thread-second", "The named session gets the call.");
  assert.equal(await whoami(second, "thread-first"), "thread-first", "The named session gets the call.");

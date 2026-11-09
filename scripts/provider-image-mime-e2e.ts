// bun scripts/provider-image-mime-e2e.ts
// Each image must reach the protocol child with its correct MIME type and unchanged bytes.
const out = resolve(import.meta.dirname, "../.openbot-build/provider-image-mime-e2e");
    if (mode === "acp") {
      send({ jsonrpc: "2.0", method: "session/update", params: { sessionId: params.sessionId,
        update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "OK" } } } });
      reply({ stopReason: "end_turn" });
    }
              { id: "image-fixture", name: "Image fixture", command: executable, args: [], env: [], usagePrompt: null },

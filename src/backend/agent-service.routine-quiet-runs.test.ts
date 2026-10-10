import { ROUTINE_NO_UPDATE_MARKER, ROUTINE_NO_UPDATE_TOOL } from "./agent/routine-quiet-runs";
  callOpenBotTool,
  notification,
  openBotToolPayload,
import { type AppServerNotification, getRecord, getString } from "./protocol";
  toolStatus: unknown;
 * resumes, so the test needs no clock. With `noUpdateTool`, the agent calls the no-update tool
 * before it answers.
async function runRoutine(options: {
  output: string;
  kind: "scheduled" | "manual";
  noUpdateTool?: boolean;
}): Promise<RoutineRunResult> {
  let toolStatus: unknown;
  const answerAfterTool = async (client: FakeAgentClient, threadId: string, turnId: string) => {
    await waitFor(() => mailbox.findDeliveriesByTurn(agent.id, turnId).length > 0);
    const { result } = await callOpenBotTool(client, threadId, ROUTINE_NO_UPDATE_TOOL, {}, turnId);
    toolStatus = openBotToolPayload(result).status;
    const item = { id: `${turnId}:assistant`, type: "agentMessage", text: options.output };
    client.emit("notification", notification("item/completed", { threadId, turnId, item }));
    client.emit(
      "notification",
      notification("turn/completed", { threadId, turn: { id: turnId, status: "completed" } }),
    );
  };
        const client = new FakeAgentClient(provider, options.output, !options.noUpdateTool);
        client.on("notification", (event: AppServerNotification) => {
          const threadId = getString(event.params, "threadId");
          const turnId = getString(getRecord(event.params, "turn"), "id");
          if (options.noUpdateTool && event.method === "turn/started" && threadId && turnId)
            void answerAfterTool(client, threadId, turnId);
        });
    toolStatus,

  it("posts nothing for a scheduled run that calls the no-update tool and still writes a sentence", async () => {
    const result = await runRoutine({
      output: "Nada acionável nesta varredura.",
      kind: "scheduled",
      noUpdateTool: true,
    });

    expect(result.prompt).toContain(ROUTINE_NO_UPDATE_TOOL);
    expect(result.toolStatus).toBe("quiet");
    expect(result.assistantTexts).toEqual([]);
    expect(result.runs).toEqual([expect.objectContaining({ kind: "scheduled", status: "succeeded" })]);
    expect(result.unreadCount).toBe(0);
    expect(result.completed).toMatchObject({ status: "completed", origin: "routine", quiet: true });
    expect(result.preview).toBe(PREVIEW_BEFORE);
  });

  it("shows the answer of a Test run that calls the no-update tool", async () => {
    const result = await runRoutine({ output: "Nothing new.", kind: "manual", noUpdateTool: true });

    expect(result.toolStatus).toBe("shown");
    expect(result.assistantTexts).toEqual(["Nothing new."]);
    expect(result.unreadCount).toBe(1);
    expect(result.completed.quiet).toBeUndefined();
  });

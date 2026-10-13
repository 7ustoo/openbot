import {
  type AgentEvent,
  ROUTINE_QUIET_ANSWER_ITEM_TYPE,
  type Routine,
  routineRunConversationEvent,
} from "@openbot/contracts/ipc";
import { ROUTINE_NO_UPDATE_MARKER, ROUTINE_NO_UPDATE_TOOL } from "./agent/routine-quiet-runs";
  callOpenBotTool,
  notification,
  openBotToolPayload,
import { type AppServerNotification, getRecord, getString } from "./protocol";
  quietAnswers: string[];
  toolStatus: unknown;
 * completion and the run marker. A scheduled or script run is left pending before a restart, which the
 * start resumes, so the test needs no clock. With `noUpdateTool`, the agent calls the no-update tool
 * before it answers.
async function runRoutine(options: {
  output: string;
  kind: "scheduled" | "script" | "test";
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
  if (options.kind !== "test") {
      options.kind === "scheduled" ? routine.trigger.id : null,
      options.kind,
      .filter((message) => message.author === "assistant" && message.itemType !== ROUTINE_QUIET_ANSWER_ITEM_TYPE)
      .map((message) => message.text),
    quietAnswers: conversation.messages
      .filter((message) => message.itemType === ROUTINE_QUIET_ANSWER_ITEM_TYPE)
    toolStatus,
    const result = await runRoutine({ output: ROUTINE_NO_UPDATE_MARKER, kind: "test" });

  it("posts nothing for a scheduled run that calls the no-update tool and still writes a sentence", async () => {
    const result = await runRoutine({
      output: "Nada acionável nesta varredura.",
      kind: "scheduled",
      noUpdateTool: true,
    });

    expect(result.prompt).toContain(ROUTINE_NO_UPDATE_TOOL);
    expect(result.toolStatus).toBe("quiet");
    expect(result.assistantTexts).toEqual([]);
    // The chat keeps the sentence inside the collapsed run.
    expect(result.quietAnswers).toEqual(["Nada acionável nesta varredura."]);
    expect(result.runs).toEqual([expect.objectContaining({ kind: "scheduled", status: "succeeded" })]);
    expect(result.unreadCount).toBe(0);
    expect(result.completed).toMatchObject({ status: "completed", origin: "routine", quiet: true });
    expect(result.preview).toBe(PREVIEW_BEFORE);
  });

  it("posts nothing for a script run that calls the no-update tool", async () => {
    const result = await runRoutine({ output: "Nothing new.", kind: "script", noUpdateTool: true });

    expect(result.prompt).toContain(`This is a script run. Follow the notification conditions`);
    expect(result.toolStatus).toBe("quiet");
    expect(result.assistantTexts).toEqual([]);
    expect(result.quietAnswers).toEqual(["Nothing new."]);
    expect(result.runs).toEqual([expect.objectContaining({ kind: "manual", source: "script", status: "succeeded" })]);
    expect(result.unreadCount).toBe(0);
    expect(result.completed).toMatchObject({ status: "completed", origin: "routine", quiet: true });
    expect(result.preview).toBe(PREVIEW_BEFORE);
  });

  it("shows the answer of a Test run that calls the no-update tool", async () => {
    const result = await runRoutine({ output: "Nothing new.", kind: "test", noUpdateTool: true });

    expect(result.toolStatus).toBe("shown");
    expect(result.assistantTexts).toEqual(["Nothing new."]);
    expect(result.unreadCount).toBe(1);
    expect(result.completed.quiet).toBeUndefined();
  });

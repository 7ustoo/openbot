import { bridgedToolName, getString, type ThreadItem } from "../protocol";
/**
 * The OpenBot tool that a scheduled routine run calls when it has nothing to report. A model often
 * writes a short sentence instead of the exact marker; a tool call does not depend on the wording or
 * the language. It has no arguments, so the provider history shows the decision by the tool name.
 */
export const ROUTINE_NO_UPDATE_TOOL = "routine_no_update";

/**
 * A call to the no-update tool in provider history: a Codex, Pi or Muse tool item names the tool,
 * and a Claude item names it `mcp__openbot__<tool>`. A call through the `tool_call` bridge names it
 * in its arguments.
 */
export function isNoUpdateToolCall(item: ThreadItem): boolean {
  if (bridgedToolName(item) === `openbot.${ROUTINE_NO_UPDATE_TOOL}`) return true;
  if (item.type === "toolCall") return getString(item, "name") === `mcp__openbot__${ROUTINE_NO_UPDATE_TOOL}`;
  return (
    (item.type === "dynamicToolCall" || item.type === "mcpToolCall") &&
    getString(item, "tool") === ROUTINE_NO_UPDATE_TOOL
  );
}

 * the marker goes: the user never needs to see it. After a call to the no-update tool, each text answer
 * goes. When nothing else in the turn tells the user anything, the turn is quiet, and its thinking and
 * plan go too, so the run leaves only its run marker. A file, an image or a question is a report, also
 * after the tool call. Returns whether the turn is quiet.
export function settleQuietRoutineTurn(
  snapshot: ConversationSnapshot,
  turnId: string,
  noUpdateCalled: boolean,
): boolean {
  const markers = new Set(
    turnMessages.filter((message) => isTextAnswer(message) && (noUpdateCalled || isNoUpdateAnswer(message.text))),
  );
  if (markers.size === 0 && !noUpdateCalled) return false;
/** An answer that is text alone: no file, image or question. */
export function isTextAnswer(message: ConversationMessage): boolean {
    !message.imageGeneration

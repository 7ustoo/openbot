import { type MarkdownListEdit, markdownListLineBreak } from "@openbot/contracts/markdown-lists";

export function markdownListReturn(previous: string, next: string, caret: number): MarkdownListEdit | null {
  if (caret < 0 || next !== `${previous.slice(0, caret)}\n${previous.slice(caret)}`) return null;
  return markdownListLineBreak(previous, caret);
}
  if (edit.caret <= caret) return editMentionDraft(result, edit.text);

import { blockChatMath, inlineChatMath } from "@openbot/contracts/chat-math";
import type { AppTranslate } from "@openbot/i18n";
import type { AgentMessage } from "@openbot/ui/data";
import { codeLanguageLabel } from "@openbot/ui/features/conversation/CodeBlock";

const CODE_FENCE = /^[^\S\n]*(?:(?:>|[-*+]|\d+[.)])[^\S\n]*)*(?:```+|~~~+)[^\S\n]*([^\s`]*)/gmu;
const INDENTED_CODE = /^(?: {4}|\t)/mu;
const HTML_ENTITY = /&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);/iu;
const MATH_START = /\$|\\[([]/gu;
const ENCODED_TAG = /@\[[^\]\n]*\]\([a-z]+\+uri:/u;

function fenceLanguages(body: string): string[] {
  return [...body.matchAll(CODE_FENCE)].map((fence) => fence[1] ?? "");
}

function drawsMath(body: string): boolean {
  return [...body.matchAll(MATH_START)].some(({ index }) => {
    const source = body.slice(index);
    return inlineChatMath(source) !== null || blockChatMath(source) !== null;
  });
}

export function threadRowText(
  message: AgentMessage,
  quoted: { name: string; body: string } | undefined,
  t: AppTranslate,
): string {
  const { body } = message;
  const languages = fenceLanguages(body);
  if (languages.length === 0 && INDENTED_CODE.test(body)) languages.push("");
  const labels = languages.map((language) => codeLanguageLabel(language, t));
  if (labels.length > 0 || body.includes("|")) labels.push(t("common.copy"), t("common.copied"));
  if (body.includes("|")) labels.push(t("chat.table.copyMarkdown"), t("chat.table.copyCsv"));
  const citations = (message.citations ?? []).flatMap((citation) => [
    String(citation.number),
    citation.label,
    citation.host ?? "",
    citation.url,
  ]);
  return [
    body,
    message.meetSpeaker ?? "",
    quoted?.name ?? "",
    quoted ? quoted.body || t("chat.message.attachment") : "",
    ...labels,
    ...citations,
    t("chat.message.showFull"),
    t("chat.message.showLess"),
  ].join(" ");
}

export function drawsOtherText(body: string, previewKind: (language: string) => unknown): boolean {
  return (
    HTML_ENTITY.test(body) ||
    body.includes("![") ||
    ENCODED_TAG.test(body) ||
    drawsMath(body) ||
    fenceLanguages(body).some((language) => previewKind(language) !== null)
  );
}

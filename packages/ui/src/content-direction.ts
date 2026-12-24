const RTL_LETTER = /[֐-ࣿיִ-﷿ﹰ-ﻼ\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;
const LETTER = /\p{L}/u;
const NON_PROSE = /@\[[^\]\r\n]*\]\([^)\r\n]*\)|`[^`\n]*`|https?:\/\/\S+/gu;

export type TextDirection = "ltr" | "rtl";

export function textDirection(text: string): TextDirection | undefined {
  const letter = LETTER.exec(text)?.[0];
  if (!letter) return undefined;
  return RTL_LETTER.test(letter) ? "rtl" : "ltr";
}

const LABEL_END = /[:：]$/u;

function latinFirstLineReadsRightToLeft(line: string): boolean {
  let rightToLeftWords = 0;
  let latinWords = 0;
  for (const word of line.split(/\s+/u)) {
    const direction = textDirection(word);
    if (direction === "rtl") rightToLeftWords += 1;
    else if (direction === "ltr") {
      if (rightToLeftWords === 0 && LABEL_END.test(word)) return false;
      latinWords += 1;
    }
  }
  return rightToLeftWords > latinWords;
}

const SYMBOL = /\p{So}/u;

function startsWithSymbol(line: string): boolean {
  const firstLetter = LETTER.exec(line);
  return firstLetter !== null && SYMBOL.test(line.slice(0, firstLetter.index));
}

export function blockDirectionOverride(text: string): "rtl" | undefined {
  let needsOverride = false;
  for (const line of text.split("\n")) {
    const direction = textDirection(line);
    if (direction === "rtl" && startsWithSymbol(line)) needsOverride = true;
    if (direction !== "ltr") continue;
    if (!latinFirstLineReadsRightToLeft(line)) return undefined;
    needsOverride = true;
  }
  return needsOverride ? "rtl" : undefined;
}

const LOWERCASE_START = /^\P{L}*\p{Ll}/u;
const SENTENCE_LOWERCASE_WORDS = 2;
const OPENING_MARK = /^["'([«“‘„]/u;

function splitAtRightToLeft(line: string): { lowercaseWordsBefore: number; rest: string[] } {
  const words = line.split(/\s+/u).filter((word) => textDirection(word) !== undefined);
  const firstRightToLeft = words.findIndex((word) => textDirection(word) === "rtl");
  if (firstRightToLeft === -1) return { lowercaseWordsBefore: 0, rest: [] };
  return {
    lowercaseWordsBefore: words.slice(1, firstRightToLeft).filter((word) => LOWERCASE_START.test(word)).length,
    rest: words.slice(firstRightToLeft),
  };
}

function readsAsLatinSentence(line: string): boolean {
  const { lowercaseWordsBefore, rest } = splitAtRightToLeft(line);
  const rightToLeftWords = rest.filter((word) => textDirection(word) === "rtl").length;
  return lowercaseWordsBefore >= SENTENCE_LOWERCASE_WORDS || rest.length - rightToLeftWords >= rightToLeftWords;
}

function canBecomeLatinSentence(line: string): boolean {
  const { lowercaseWordsBefore, rest } = splitAtRightToLeft(line);
  return lowercaseWordsBefore > 0 || OPENING_MARK.test(rest[0] ?? "");
}

function hasUnclearDirection(text: string): boolean {
  return (
    textDirection(text) === "ltr" &&
    blockDirectionOverride(text) === undefined &&
    text.split("\n").every((line) => textDirection(line) !== "ltr" || !readsAsLatinSentence(line))
  );
}

export function clearTextDirection(text: string): TextDirection | undefined {
  if (hasUnclearDirection(text)) return undefined;
  return blockDirectionOverride(text) ?? textDirection(text);
}

export function surroundingDirectionOverride(
  text: string,
  surroundings: TextDirection | undefined,
  beingWritten: boolean,
): "rtl" | undefined {
  if (surroundings !== "rtl" || !hasUnclearDirection(text)) return undefined;
  return beingWritten && canBecomeLatinSentence(text.split("\n").at(-1) ?? "") ? undefined : "rtl";
}

export function majorityDirection(directions: Iterable<TextDirection | undefined>): TextDirection | undefined {
  let balance = 0;
  for (const direction of directions) {
    if (direction === "rtl") balance += 1;
    else if (direction === "ltr") balance -= 1;
  }
  if (balance === 0) return undefined;
  return balance > 0 ? "rtl" : "ltr";
}

function proseLine(line: string): string | undefined {
  const prose = line.replace(NON_PROSE, " ");
  return textDirection(prose) || !textDirection(line) ? prose : undefined;
}

export function plainTextDirectionOverride(text: string): "rtl" | undefined {
  const lines = text.split("\n").map(proseLine);
  if (!lines.every((line): line is string => line !== undefined)) return undefined;
  return blockDirectionOverride(lines.join("\n"));
}

export function hasRightToLeftCharacter(text: string): boolean {
  return RTL_LETTER.test(text);
}

export function hasRightToLeftLetter(text: string): boolean {
  for (const character of text) if (LETTER.test(character) && RTL_LETTER.test(character)) return true;
  return false;
}

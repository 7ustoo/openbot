const PARTIAL_ESCAPE = /^\\(?:u[0-9A-Fa-f]{0,3})?$/u;
const TRAILING_COMMA = /,\s*$/u;
const SCALAR_CHARACTER = /[-+.\w]/u;

interface CutPoint {
  openings: number[];
  stringStart: number | null;
  escapeStart: number;
}

type JsonField = string | number | boolean | object | null;

interface NamedValue {
  name?: JsonField;
  value?: JsonField;
}

function findCutPoint(text: string): CutPoint | null {
  const openings: number[] = [];
  let stringStart: number | null = null;
  let escapeStart = -1;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (stringStart !== null) {
      if (char === "\\") {
        escapeStart = index;
        index += 1;
      } else if (char === '"') stringStart = null;
      continue;
    }
    if (char === '"') stringStart = index;
    else if (char === "{" || char === "[") openings.push(index);
    else if (char === "}" || char === "]") {
      openings.pop();
      if (openings.length === 0) return null;
    }
  }
  return openings.length === 0 ? null : { openings, stringStart, escapeStart };
}

function withoutTrailingScalar(text: string): string {
  let end = text.trimEnd().length;
  while (end > 0 && SCALAR_CHARACTER.test(text.charAt(end - 1))) end -= 1;
  return text.slice(0, end);
}

function parses(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

function completeAt(text: string, cut: CutPoint): string | null {
  const closers = cut.openings.map((opening) => (text[opening] === "{" ? "}" : "]")).reverse();
  let head = text;
  let cutKey = `${text}:null`;
  if (cut.stringStart !== null) {
    const partialEscape = cut.escapeStart > cut.stringStart && PARTIAL_ESCAPE.test(text.slice(cut.escapeStart));
    const string = partialEscape ? text.slice(0, cut.escapeStart) : text;
    head = `${string}"`;
    cutKey = `${string}…":null`;
  }
  const endings = [head, cutKey, `${head}null`, head.replace(TRAILING_COMMA, ""), `${withoutTrailingScalar(head)}null`];
  return endings.map((ending) => ending + closers.join("")).find(parses) ?? null;
}

function isUnnamedValue(objectText: string): boolean {
  const fields: NamedValue = JSON.parse(objectText);
  return Object.hasOwn(fields, "value") && typeof fields.name !== "string";
}

export function completeCutJson(text: string): string | null {
  const cut = findCutPoint(text);
  return cut && completeAt(text, cut);
}

export function findUnnamedValueObject(text: string): number | null {
  const cut = findCutPoint(text);
  if (!cut) return null;
  const settled = cut.stringStart === null ? text : text.slice(0, cut.stringStart);
  const completed = completeAt(settled, { ...cut, stringStart: null });
  if (completed === null) return 0;
  const unnamed = cut.openings.find(
    (opening, depth) => text[opening] === "{" && isUnnamedValue(completed.slice(opening, completed.length - depth)),
  );
  return unnamed ?? null;
}

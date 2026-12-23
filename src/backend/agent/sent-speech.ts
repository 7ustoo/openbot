interface SpokenCallLine {
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly fromAnswer?: boolean;
}

export type LiveVoiceRepeat = "sent-part" | "late-words" | null;

export const requestWords = (text: string) =>
  text
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export function saysMoreThan(text: string, other: string): boolean {
  const said = requestWords(other);
  return requestWords(text)
    .split(" ")
    .some((word) => !said.includes(word));
}

export function isMostlyFrom(text: string, source: string): boolean {
  const known = requestWords(source);
  const words = requestWords(text).split(" ");
  return words.filter((word) => known.includes(word)).length * 2 > words.length;
}

export class SentSpeech {
  #userLines: string[] = [];
  #requests: string[] = [];
  #awaitsWordsOf: string | null = null;

  send(request: string, heard: readonly SpokenCallLine[]): LiveVoiceRepeat {
    if (heard.some((line) => line.fromAnswer)) {
      this.#userLines = [];
      this.#requests = [];
    }
    const newLines = heard.filter((line) => line.role === "user").map((line) => line.text);
    const part = this.#isSentPart(request, newLines);
    const repeat = part ? "sent-part" : this.#startsWithLateWords(heard) ? "late-words" : null;
    const awaitsWords = !part && newLines.every((line) => saysMoreThan(request, line));
    this.#awaitsWordsOf = awaitsWords ? request : null;
    this.#userLines.push(...newLines);
    this.#requests.push(request);
    return repeat;
  }

  #startsWithLateWords(heard: readonly SpokenCallLine[]): boolean {
    const first = heard.find((line) => line.role === "user" || line.fromAnswer);
    return this.#awaitsWordsOf !== null && first?.role === "user" && !saysMoreThan(this.#awaitsWordsOf, first.text);
  }

  #isSentPart(request: string, newLines: readonly string[]): boolean {
    if (this.#userLines.every((line) => saysMoreThan(request, line))) return false;
    return [...this.#requests, ...newLines].every((line) => saysMoreThan(request, line));
  }
}

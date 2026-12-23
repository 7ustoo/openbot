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
  const known = new Set(requestWords(source).split(" "));
  const words = requestWords(text).split(" ");
  return words.filter((word) => known.has(word)).length * 2 > words.length;
}

export class SentSpeech {
  #userLines: string[] = [];
  #requests: string[] = [];
  #awaitingWords: string[] = [];

  send(request: string, heard: readonly SpokenCallLine[]): LiveVoiceRepeat {
    const late = this.#startsWithLateWords(heard);
    if (heard.some((line) => line.fromAnswer)) {
      this.#userLines = [];
      this.#requests = [];
      this.#awaitingWords = [];
    }
    const newLines = heard.filter((line) => line.role === "user").map((line) => line.text);
    const part = this.#isSentPart(request, newLines);
    this.#awaitingWords = (part ? this.#awaitingWords : [...this.#awaitingWords, request]).filter((waiting) =>
      newLines.every((line) => saysMoreThan(waiting, line)),
    );
    this.#userLines.push(...newLines);
    this.#requests.push(request);
    if (part) return "sent-part";
    return late ? "late-words" : null;
  }

  #startsWithLateWords(heard: readonly SpokenCallLine[]): boolean {
    const first = heard.find((line) => line.role === "user" || line.fromAnswer);
    return first?.role === "user" && this.#awaitingWords.some((waiting) => !saysMoreThan(waiting, first.text));
  }

  #isSentPart(request: string, newLines: readonly string[]): boolean {
    if (saysMoreThan(request, this.#userLines.join(" "))) return false;
    return [...this.#requests, ...newLines].every((line) => saysMoreThan(request, line));
  }
}

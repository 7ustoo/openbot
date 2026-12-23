interface SpokenCallLine {
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly fromAgent?: boolean;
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

export class SentSpeech {
  #userLines: string[] = [];
  #requests: string[] = [];
  #awaitsWordsOf: string | null = null;

  send(request: string, heard: readonly SpokenCallLine[], agentFinished: boolean): LiveVoiceRepeat {
    if (agentFinished && heard.some((line) => line.fromAgent)) {
      this.#userLines = [];
      this.#requests = [];
    }
    const newLines = heard.filter((line) => line.role === "user").map((line) => line.text);
    const part = this.#isSentPart(request, newLines);
    const repeat = part ? "sent-part" : this.#startsWithLateWords(heard) ? "late-words" : null;
    const awaitsWords = !part && heard.at(-1)?.role !== "user" && saysMoreThan(request, newLines.at(-1) ?? "");
    this.#awaitsWordsOf = awaitsWords ? request : null;
    this.#userLines.push(...newLines);
    this.#requests.push(request);
    return repeat;
  }

  #startsWithLateWords(heard: readonly SpokenCallLine[]): boolean {
    const first = heard.find((line) => line.role === "user" || line.fromAgent);
    return this.#awaitsWordsOf !== null && first?.role === "user" && !saysMoreThan(this.#awaitsWordsOf, first.text);
  }

  #isSentPart(request: string, newLines: readonly string[]): boolean {
    if (this.#userLines.every((line) => saysMoreThan(request, line))) return false;
    return [...this.#requests, ...newLines].every((line) => saysMoreThan(request, line));
  }
}

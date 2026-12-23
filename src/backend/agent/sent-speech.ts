interface SpokenCallLine {
  readonly role: "user" | "assistant";
  readonly text: string;
}

export type LiveVoiceRepeat = "sentence-part" | "late-words" | null;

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
  readonly #requests: string[] = [];
  #openSentence: string | null = null;
  #awaitsWordsOf: string | null = null;

  send(request: string, heard: readonly SpokenCallLine[]): LiveVoiceRepeat {
    const userLines = heard.filter((line) => line.role === "user").map((line) => line.text);
    const part = this.#isSentencePart(request, userLines);
    const repeat = part ? "sentence-part" : this.#startsWithLateWords(heard) ? "late-words" : null;
    const sentence = userLines.at(-1);
    if (!part) this.#openSentence = sentence && saysMoreThan(sentence, request) ? sentence : null;
    const awaitsWords = !part && heard.at(-1)?.role !== "user" && saysMoreThan(request, sentence ?? "");
    this.#awaitsWordsOf = awaitsWords ? request : null;
    this.#requests.push(request);
    return repeat;
  }

  #startsWithLateWords([first]: readonly SpokenCallLine[]): boolean {
    return this.#awaitsWordsOf !== null && first?.role === "user" && !saysMoreThan(this.#awaitsWordsOf, first.text);
  }

  #isSentencePart(request: string, newLines: readonly string[]): boolean {
    if (!this.#openSentence || saysMoreThan(request, this.#openSentence)) return false;
    return [...this.#requests, ...newLines].every((line) => saysMoreThan(request, line));
  }
}

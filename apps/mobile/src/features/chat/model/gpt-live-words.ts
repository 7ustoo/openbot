import type { ConversationMessage } from "@openbot/contracts/ipc";
import type { LiveVoiceEvent } from "@openbot/contracts/team-protocol/live-voice-v1";
import { voiceCallEnding } from "@openbot/contracts/voice-call-ending";

const LAST_WORDS_WAIT_MS = 2_000;
const HOST_LINE_LIMIT = 980;
const HOST_CALL_LIMIT = 4_000;
const HOST_USER_LINES = 10;
const SPEAKER_LENGTH = 20;

const WORD = /[\p{L}\p{M}\p{N}]+/gu;
const SINGLE_QUESTION = /^[^.!?。！？؟]*[?？؟]$/u;

interface SpokenWordsPage {
  messages: readonly Pick<ConversationMessage, "id" | "author" | "text">[];
  activeTurnId: string | null;
  detached?: unknown;
}

export interface SpokenWordsChat {
  read: () => SpokenWordsPage | undefined;
  watch: (listener: () => void) => () => void;
}

interface SpokenLine {
  text: string;
  requested: boolean;
  voiceLength: number;
}

interface SentMessage {
  words: readonly string[];
  matched: number;
}

export interface SpokenWords {
  requestStarted: () => void;
  finish: (stop: () => void, wait: boolean, finished: () => void) => void;
  finishNow: () => void;
}

function wordsOf(text: string): string[] {
  return (text.match(WORD) ?? []).map((word) => word.toLocaleLowerCase());
}

function withoutFirstWords(text: string, count: number): string {
  const next = [...text.matchAll(WORD)][count];
  return next ? text.slice(next.index) : "";
}

function hostLength(text: string): number {
  return Math.min(text.length, HOST_LINE_LIMIT) + SPEAKER_LENGTH;
}

function linesHostLeftOut(earlier: readonly SpokenLine[], request: string): SpokenLine[] {
  const kept: SpokenLine[] = [];
  let length = hostLength(request);
  for (const [index, line] of [...earlier].reverse().entries()) {
    length += line.voiceLength + hostLength(line.text);
    const given =
      line.requested && line.text.length <= HOST_LINE_LIMIT && length <= HOST_CALL_LIMIT && index < HOST_USER_LINES - 1;
    if (!given) kept.unshift({ ...line, requested: false });
  }
  return kept;
}

function matchSentWords(
  said: readonly string[],
  sent: readonly SentMessage[],
): { count: number; startsMessage: boolean } | null {
  for (const message of sent) {
    for (let start = message.matched; start < message.words.length; start += 1) {
      const length = Math.min(said.length, message.words.length - start);
      if (length < said.length && start !== message.matched) break;
      if (!said.slice(0, length).every((word, index) => word === message.words[start + index])) continue;
      message.matched = start + length;
      return { count: length, startsMessage: start === 0 };
    }
  }
  return null;
}

export function createSpokenWords({
  chat,
  sessionId,
  agentName,
  listen,
  keep,
}: {
  chat: SpokenWordsChat;
  sessionId: string;
  agentName: () => string;
  listen: (listener: (event: LiveVoiceEvent) => void) => () => void;
  keep: (words: string) => void;
}): SpokenWords {
  let lines: SpokenLine[] = [];
  let openLine: SpokenLine | null = null;
  let seenMessages: Set<string> | null = null;
  const sent: SentMessage[] = [];
  let hostEnded = false;
  let agentWordsHeard = newestAgentMessage();
  let finishing: { stop: () => void; finished: () => void; timer: ReturnType<typeof setTimeout> } | null = null;
  let finished = false;

  function newestAgentMessage(): string | null {
    return chat.read()?.messages.findLast((message) => message.author === "assistant")?.id ?? null;
  }

  function readSentMessages(): void {
    const page = chat.read();
    if (!page || page.detached) return;
    if (!seenMessages) {
      seenMessages = new Set(page.messages.map(({ id }) => id));
      return;
    }
    const seen = seenMessages;
    const firstSeen = page.messages.findIndex(({ id }) => seen.has(id));
    for (const [index, { id, author, text }] of page.messages.entries()) {
      if (seen.has(id)) continue;
      seen.add(id);
      if (author === "user" && index > firstSeen) sent.push({ words: wordsOf(text), matched: 0 });
    }
  }

  function dropSentLines(): void {
    readSentMessages();
    let unsent: SpokenLine[] = [];
    for (const line of lines) {
      let rest = line;
      let said = wordsOf(rest.text);
      while (said.length > 0) {
        const match = matchSentWords(said, sent);
        if (!match) break;
        if (match.startsMessage) unsent = linesHostLeftOut(unsent, line.text);
        rest = { ...rest, text: withoutFirstWords(rest.text, match.count), requested: false };
        said = wordsOf(rest.text);
      }
      if (said.length > 0) unsent.push(rest);
    }
    lines = unsent;
  }

  function dropAnsweredQuestions(): void {
    const working = Boolean(chat.read()?.activeTurnId);
    const newest = newestAgentMessage();
    const agentMaySpeak = working || newest !== agentWordsHeard;
    if (!working) agentWordsHeard = newest;
    if (agentMaySpeak) return;
    lines = lines.filter(({ text, requested }) => requested || !SINGLE_QUESTION.test(text));
  }

  function closeLine(): void {
    if (!openLine) return;
    lines.push({ ...openLine, text: openLine.text.trim() });
    openLine = null;
  }

  function onEvent(event: LiveVoiceEvent): void {
    if (event.sessionId !== sessionId) return;
    if (event.kind === "ended") hostEnded = true;
    else if (event.role === "assistant") {
      if (event.final) {
        const lastLine = lines.at(-1);
        if (lastLine) lastLine.voiceLength += hostLength(event.text);
        dropAnsweredQuestions();
      }
    } else {
      openLine = {
        text: event.final ? event.text : (openLine?.text ?? "") + event.text,
        requested: openLine?.requested ?? false,
        voiceLength: 0,
      };
      if (event.final) {
        closeLine();
        dropSentLines();
      }
    }
    finishWhenSettled();
  }

  function finishWhenSettled(): void {
    if (!finishing) return;
    const hearing = openLine !== null && !hostEnded;
    if (!hearing && !lines.some(({ requested }) => requested) && !openLine?.requested) finishNow();
  }

  function finishNow(): void {
    if (finished || !finishing) return;
    finished = true;
    clearTimeout(finishing.timer);
    closeLine();
    dropSentLines();
    stopListening();
    stopWatching();
    const unsent = lines.map(({ text }) => text).filter((text) => !voiceCallEnding(text, agentName()));
    if (!hostEnded) finishing.stop();
    if (unsent.length > 0) keep(unsent.join(" "));
    finishing.finished();
  }

  readSentMessages();
  const stopListening = listen(onEvent);
  const stopWatching = chat.watch(() => {
    if (!seenMessages || lines.length > 0 || openLine) dropSentLines();
    finishWhenSettled();
  });

  return {
    requestStarted() {
      for (const line of lines) line.requested = true;
      if (openLine) openLine.requested = true;
    },
    finish(stop, wait, onFinished) {
      if (finishing) return;
      finishing = { stop, finished: onFinished, timer: setTimeout(finishNow, LAST_WORDS_WAIT_MS) };
      dropSentLines();
      if (wait) finishWhenSettled();
      else finishNow();
    },
    finishNow,
  };
}

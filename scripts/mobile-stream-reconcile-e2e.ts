import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { AgentEvent, ConversationMessage, ConversationPage } from "@openbot/contracts/ipc";
import { sourceText } from "@openbot/i18n/source";
import { createOpenBotLogger } from "@openbot/logging";
import { projectChatMessages } from "../apps/mobile/src/features/chat/model/chat-messages";
import { replyCatchUpStep } from "../apps/mobile/src/features/chat/model/reply-catch-up";
import { savedChatWorks } from "../apps/mobile/src/features/chat/model/reply-reveal";
import { createStreamRevealPool } from "../apps/mobile/src/features/chat/model/stream-reveal-pool";
import { runningTurnProof } from "../apps/mobile/src/features/chat/model/turn-thinking";
import { decodeConversationPage } from "../apps/mobile/src/features/workspace/model/conversation";
import { gapPageReader } from "../apps/mobile/src/features/workspace/model/conversation-gap";
import { MobileConversationStore } from "../apps/mobile/src/features/workspace/model/conversation-store";

type Delta = Extract<AgentEvent, { type: "conversation-delta" }>;

const ROOT = resolve(import.meta.dirname, "..");
const OUT = join(ROOT, ".openbot-build", "mobile-stream-reconcile-e2e");
const AGENT = "agent-1";
const THREAD = "thread-1";
const NEW_THREAD = "thread-2";
const TURN = "turn-1";
const REPLY = "reply-1";
const CREATED_AT = "2026-11-27T10:00:00.000Z";
const REVEAL_STEP_MS = 32;
const REVEAL_BURST_LIMIT_MS = 900;
const CATCH_UP_LIMIT_MS = 450;

const checks: { name: string; passed: boolean; detail?: unknown }[] = [];
function check(name: string, passed: boolean, detail?: unknown) {
  checks.push({ name, passed, ...(detail === undefined ? {} : { detail }) });
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function createFrames() {
  let pending: (() => void) | null = null;
  return {
    schedule(flush: () => void) {
      pending = flush;
      return () => {
        if (pending === flush) pending = null;
      };
    },
    run() {
      const flush = pending;
      pending = null;
      flush?.();
    },
  };
}

const userMessage: ConversationMessage = {
  id: "user-1",
  turnId: TURN,
  author: "user",
  source: "user",
  text: "Tell me a story.",
  createdAt: CREATED_AT,
  status: "completed",
};

function toolMessage(): ConversationMessage {
  return {
    id: "tool-1",
    turnId: TURN,
    author: "assistant",
    source: "assistant",
    itemType: "tool",
    text: "Read notes.md",
    createdAt: CREATED_AT,
    status: "completed",
  };
}

function page(revision: number, messages: ConversationMessage[], threadId = THREAD): ConversationPage {
  return {
    agentId: AGENT,
    threadId,
    activeTurnId: TURN,
    revision,
    messages,
    references: {},
    pageInfo: { hasOlder: false, olderCursor: null },
  };
}

function delta(revision: number, text: string, threadId = THREAD): Delta {
  return {
    type: "conversation-delta",
    agentId: AGENT,
    threadId,
    turnId: TURN,
    messageId: REPLY,
    delta: text,
    createdAt: CREATED_AT,
    revision,
  };
}

function replyText(store: MobileConversationStore) {
  return store.get(AGENT)?.messages.find((message) => message.id === REPLY)?.text ?? "";
}

function replyMessage(text: string): ConversationMessage {
  return {
    id: REPLY,
    turnId: TURN,
    author: "assistant",
    source: "assistant",
    text,
    createdAt: CREATED_AT,
    status: "streaming",
  };
}

function words(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, index) => ({ revision: from + index, text: `w${from + index} ` }));
}

function invalidationLoads(store: MobileConversationStore, revision: number, start: () => void) {
  if (store.get(AGENT) && !store.holdsRevision(AGENT, revision) && store.invalidate(AGENT)) start();
}

async function streamWithInvalidation() {
  const frames = createFrames();
  const store = new MobileConversationStore(frames.schedule);
  store.applyPage(page(10, [userMessage]));
  const unsubscribe = store.subscribe(AGENT, () => {});
  const before = words(11, 15);
  for (const word of before) {
    store.enqueue(delta(word.revision, word.text));
    frames.run();
  }
  const fetched = deferred<ConversationPage>();
  let fetches = 0;
  let load: Promise<ConversationPage> | undefined;
  invalidationLoads(store, 16, () => {
    load = store.loadLatest(
      AGENT,
      () => {
        fetches += 1;
        return fetched.promise;
      },
      () => true,
      true,
    );
  });
  await Promise.resolve();
  const during = words(17, 25);
  const timeline: { revision: number; shownBeforePage: boolean; text: string }[] = [];
  let expected = before.map((word) => word.text).join("");
  for (const word of during) {
    store.enqueue(delta(word.revision, word.text));
    frames.run();
    expected += word.text;
    const text = replyText(store);
    timeline.push({ revision: word.revision, shownBeforePage: text === expected, text });
  }
  const pageText = [...before, ...words(17, 20)].map((word) => word.text).join("");
  fetched.resolve(page(20, [userMessage, toolMessage(), replyMessage(pageText)]));
  await load;
  const afterPage = replyText(store);
  const after = words(26, 28);
  for (const word of after) {
    store.enqueue(delta(word.revision, word.text));
    frames.run();
  }
  const entry = store.get(AGENT);
  const finalText = replyText(store);
  const fullText = [...before, ...during, ...after].map((word) => word.text).join("");
  const order = finalText
    .trim()
    .split(/\s+/u)
    .map((part) => Number(part.slice(1)));
  unsubscribe();
  check("stream: the invalidation starts one fetch", fetches === 1, { fetches });
  check(
    "stream: each delta shows while the fetch runs",
    timeline.every((item) => item.shownBeforePage),
    timeline,
  );
  check("stream: the page keeps the deltas that are newer than it", afterPage === expected, { afterPage, expected });
  check("stream: the text has each word once and in order", finalText === fullText, { finalText, fullText });
  check(
    "stream: the order of the words is strictly increasing",
    order.every((value, index) => index === 0 || value > (order[index - 1] ?? 0)),
    order,
  );
  check("stream: the tool message from the page is kept", Boolean(entry?.messages.some((m) => m.id === "tool-1")), {
    ids: entry?.messages.map((message) => message.id),
  });
  check("stream: the revision is the newest delta", entry?.revision === 28, { revision: entry?.revision });
  return { fetches, timeline, afterPage, finalText, order, revision: entry?.revision };
}

async function newerPageDropsOldDeltas() {
  const frames = createFrames();
  const store = new MobileConversationStore(frames.schedule);
  store.applyPage(page(10, [userMessage]));
  const unsubscribe = store.subscribe(AGENT, () => {});
  const fetched = deferred<ConversationPage>();
  const load = store.loadLatest(
    AGENT,
    () => fetched.promise,
    () => true,
    true,
  );
  await Promise.resolve();
  for (const word of words(11, 13)) {
    store.enqueue(delta(word.revision, word.text));
    frames.run();
  }
  for (const word of words(14, 15)) store.enqueue(delta(word.revision, word.text));
  const pageText = words(11, 15)
    .map((word) => word.text)
    .join("");
  fetched.resolve(page(15, [userMessage, replyMessage(pageText)]));
  await load;
  frames.run();
  const text = replyText(store);
  unsubscribe();
  check("newer page: deltas at or below the page revision are dropped", text === pageText, { text, pageText });
  return { text, revision: store.get(AGENT)?.revision };
}

async function threadSwitchDuringLoad() {
  const frames = createFrames();
  const store = new MobileConversationStore(frames.schedule);
  store.applyPage(page(10, [userMessage]));
  const unsubscribe = store.subscribe(AGENT, () => {});
  const fetched = deferred<ConversationPage>();
  const load = store.loadLatest(
    AGENT,
    () => fetched.promise,
    () => true,
    true,
  );
  await Promise.resolve();
  const streamed = words(11, 15);
  for (const word of streamed) {
    store.enqueue(delta(word.revision, word.text, NEW_THREAD));
    frames.run();
  }
  fetched.resolve(page(10, [userMessage], NEW_THREAD));
  await load;
  const entry = store.get(AGENT);
  const text = replyText(store);
  const expected = streamed.map((word) => word.text).join("");
  unsubscribe();
  check("thread switch: the page of the new thread keeps the deltas of that thread", text === expected, {
    text,
    expected,
    threadId: entry?.threadId,
  });
  check("thread switch: the revision is the newest delta", entry?.revision === 15, { revision: entry?.revision });
  return { text, threadId: entry?.threadId, revision: entry?.revision };
}

function readStateInvalidation() {
  const frames = createFrames();
  const store = new MobileConversationStore(frames.schedule);
  store.applyPage(page(10, [userMessage]));
  const unsubscribe = store.subscribe(AGENT, () => {});
  for (const word of words(11, 14)) store.enqueue(delta(word.revision, word.text));
  let loads = 0;
  invalidationLoads(store, 14, () => {
    loads += 1;
  });
  frames.run();
  invalidationLoads(store, 14, () => {
    loads += 1;
  });
  invalidationLoads(store, 15, () => {
    loads += 1;
  });
  unsubscribe();
  check("read state: an invalidation that a queued delta holds starts no fetch", loads === 1, {
    loads,
    expected: "only revision 15 fetches",
  });
  return { loads };
}

async function revealBurst() {
  const pool = createStreamRevealPool();
  const started: number[] = [];
  let skipped = 0;
  const done = deferred<void>();
  const total = 40;
  const begin = performance.now();
  for (let index = 0; index < total; index += 1) {
    pool.add({
      start: (finish) => {
        started.push(performance.now() - begin);
        setTimeout(finish, 150);
        if (started.length === total) done.resolve();
      },
      skip: () => {
        skipped += 1;
      },
    });
  }
  await Promise.race([done.promise, new Promise((wait) => setTimeout(wait, 5_000))]);
  pool.clear();
  const lastStartMs = Math.round(started.at(-1) ?? Number.POSITIVE_INFINITY);
  check("reveal: a burst of 40 words skips no waiting word", started.length === total, {
    started: started.length,
    skippedBeforeStart: total - started.length,
  });
  check("reveal: a burst of 40 words starts within the limit", lastStartMs <= REVEAL_BURST_LIMIT_MS, {
    lastStartMs,
    limitMs: REVEAL_BURST_LIMIT_MS,
  });
  const slow = createStreamRevealPool();
  const slowStarts: number[] = [];
  const slowDone = deferred<void>();
  const slowBegin = performance.now();
  for (let index = 0; index < 3; index += 1) {
    slow.add({
      start: (finish) => {
        slowStarts.push(performance.now() - slowBegin);
        finish();
        if (slowStarts.length === 3) slowDone.resolve();
      },
      skip: () => {},
    });
  }
  await slowDone.promise;
  slow.clear();
  const gaps = slowStarts.slice(1).map((value, index) => Math.round(value - (slowStarts[index] ?? 0)));
  check(
    "reveal: a short queue keeps one word per step",
    gaps.every((gap) => gap >= REVEAL_STEP_MS - 8),
    { gaps },
  );
  return { startedMs: started.map(Math.round), skipped, slowGapsMs: gaps };
}

function catchUp() {
  const rows = [5, 40, 200, 2_000].map((remaining) => {
    const step = replyCatchUpStep(remaining);
    const steps = Math.ceil(remaining / step);
    return { remaining, step, steps, durationMs: steps * REVEAL_STEP_MS };
  });
  check(
    "playback: the catch-up at the end of a reply is bounded",
    rows.every((row) => row.durationMs <= CATCH_UP_LIMIT_MS),
    rows,
  );
  check(
    "playback: the catch-up uses more than one frame for a long tail",
    rows.filter((row) => row.remaining >= 40).every((row) => row.steps > 1),
    rows,
  );
  return rows;
}

async function commentaryDeltaDuringLoad() {
  const frames = createFrames();
  const store = new MobileConversationStore(frames.schedule);
  store.applyPage(page(1, [userMessage]));
  const unsubscribe = store.subscribe(AGENT, () => {});
  const fetchPage = deferred<ConversationPage>();
  const load = store.loadLatest(
    AGENT,
    () => fetchPage.promise,
    () => true,
    true,
  );
  store.enqueue({
    type: "conversation-delta",
    agentId: AGENT,
    threadId: THREAD,
    turnId: TURN,
    messageId: `${TURN}:reasoning`,
    delta: "Checking the steps first.",
    createdAt: CREATED_AT,
    revision: 2,
    itemType: "commentary",
  });
  frames.run();
  const duringLoad = store.get(AGENT)?.messages.find((item) => item.id === `${TURN}:reasoning`);
  check("commentary delta: keeps itemType while the page loads", duringLoad?.itemType === "commentary", {
    duringLoad,
  });
  fetchPage.resolve(
    page(2, [
      userMessage,
      {
        id: `${TURN}:reasoning`,
        turnId: TURN,
        author: "assistant",
        source: "assistant",
        itemType: "commentary",
        text: "Checking the steps first.",
        createdAt: CREATED_AT,
        status: "streaming",
      },
    ]),
  );
  await load;
  unsubscribe();
  return { itemTypeDuringLoad: duringLoad?.itemType ?? null };
}

async function refreshSavedHistory() {
  const store = new MobileConversationStore(createFrames().schedule);
  const first = { ...userMessage, id: "first" };
  const last = { ...userMessage, id: "last" };
  const next = { ...userMessage, id: "next" };
  const older = { ...userMessage, id: "older" };
  const ids = () =>
    store
      .get(AGENT)
      ?.messages.map((message) => message.id)
      .join(",");
  store.restore({ ...page(1, [first, last]), references: { first } });
  const leave = store.subscribe(AGENT, () => {});
  await store.loadLatest(
    AGENT,
    async () => page(2, [last]),
    () => true,
  );
  check(
    "a complete refresh removes the first deleted message and its reference",
    ids() === "last" && !store.cachedPage(AGENT)?.references.first,
  );
  const partial = (revision: number, olderCount: number) =>
    decodeConversationPage({
      ...page(revision, [next]),
      pageInfo: { hasOlder: true, olderCount, olderCursor: `cursor-${revision}` },
    });
  store.applyPage(partial(3, 2));
  await store.loadOlder(
    AGENT,
    async () => page(3, [first, last]),
    () => true,
  );
  store.applyPage(partial(4, 2));
  check("a refresh keeps the loaded prefix when the host still has it", ids() === "first,last,next");
  store.applyPage(partial(5, 1));
  check("a smaller count discards an obsolete prefix", ids() === "next");
  store.applyAround(page(5, [older]));
  const cached = store.cachedPage(AGENT);
  const restart = new MobileConversationStore(createFrames().schedule);
  if (cached) restart.restore(decodeConversationPage(cached));
  check(
    "a restart while reading an older message keeps the recent page",
    restart.get(AGENT)?.messages[0]?.id === next.id,
  );
  const incoming = { ...userMessage, id: "incoming" };
  store.applyPage({ ...partial(6, 1), messages: [next, incoming], references: { next } });
  check("a new recent page does not move the reader", ids() === "older");
  store.applyPage(page(5, [last]));
  check(
    "a late response does not replace newer saved history",
    store.cachedPage(AGENT)?.revision === 6 && ids() === "older",
  );
  store.removeMessage(AGENT, next.id);
  const updated = store.cachedPage(AGENT);
  check(
    "a deletion also updates the saved page while the reader is elsewhere",
    updated?.messages.length === 1 && updated.messages[0]?.id === incoming.id && !updated.references.next,
  );
  leave();
  check("leaving the older message restores the new page", ids() === "incoming");
  const previous = new MobileConversationStore(createFrames().schedule);
  const saved = Array.from({ length: 50 }, (_, index) => ({ ...userMessage, id: String(index + 51) }));
  previous.restore({ ...page(7, saved), pageInfo: { hasOlder: true, olderCursor: "51" } });
  await previous.loadLatest(
    AGENT,
    async () => ({ ...page(8, saved.slice(-24)), pageInfo: { hasOlder: true, olderCursor: "77", olderCount: 75 } }),
    () => true,
  );
  check(
    "a shorter refresh cannot restore a deleted row from a cache without counts",
    previous.cachedPage(AGENT)?.messages[0]?.id === "77",
  );
  const long = new MobileConversationStore(createFrames().schedule);
  const closeLong = long.subscribe(AGENT, () => {});
  const recent = Array.from({ length: 40 }, (_, index) => ({ ...userMessage, id: `recent-${index}` }));
  const past = Array.from({ length: 40 }, (_, index) => ({ ...userMessage, id: `past-${index}` }));
  const [quoted, oldQuoted] = ["quoted", "old-quoted"].map((id) => ({ ...userMessage, id }));
  if (!quoted || !oldQuoted) throw new Error("The replied messages are missing.");
  long.applyPage(
    decodeConversationPage({
      ...page(1, [{ ...userMessage, id: "reply", replyToMessageId: quoted.id }, ...recent]),
      references: { quoted },
      pageInfo: { hasOlder: true, olderCount: 41, olderCursor: "older" },
    }),
  );
  await long.loadOlder(
    AGENT,
    async () => ({
      ...page(1, [{ ...userMessage, id: "old-reply", replyToMessageId: oldQuoted.id }, ...past]),
      references: { "old-quoted": oldQuoted },
    }),
    () => true,
  );
  const openReferences = Object.keys(long.get(AGENT)?.references ?? {}).sort();
  closeLong();
  const closedReferences = Object.keys(long.get(AGENT)?.references ?? {});
  check(
    "a closed long chat keeps only the replied messages that its kept rows show",
    openReferences.join(",") === "old-quoted,quoted" &&
      closedReferences.join(",") === "quoted" &&
      long.get(AGENT)?.messages.length === 41,
    { openReferences, closedReferences },
  );
}

async function failedLoads() {
  const seen: { saved: boolean; live: string; shown: string | null; reads: number }[] = [];
  const newest = (store: MobileConversationStore) => store.get(AGENT)?.messages.at(-1)?.id ?? null;
  const row = (id: string): ConversationMessage => ({ ...userMessage, id });
  for (const saved of [true, false]) {
    for (const live of ["during", "after", "never"]) {
      const store = new MobileConversationStore(createFrames().schedule);
      if (saved) store.restore(page(10, [row("old")]));
      const unsubscribe = store.subscribe(AGENT, () => {});
      const http = deferred<ConversationPage>();
      let livePage: ConversationPage | null = null;
      let reads = 0;
      const readLive = async () => livePage;
      const load = () =>
        store
          .loadLatest(
            AGENT,
            async () => {
              if (livePage) return livePage;
              reads += 1;
              await http.promise;
              throw new Error("The desktop request timed out.");
            },
            () => true,
            true,
            false,
            readLive,
          )
          .then(
            () => true,
            () => false,
          );
      const liveChange = async (next: ConversationPage) => {
        livePage = next;
        return store.acceptsLiveChange(AGENT) ? load() : false;
      };
      const first = load();
      await Promise.resolve();
      const during = live === "during" ? liveChange(page(20, [row("old"), row("new")])) : null;
      http.resolve(page(0, []));
      const loaded = await first;
      await during;
      if (live === "after") await liveChange(page(20, [row("old"), row("new")]));
      const shown = newest(store);
      seen.push({ saved, live, shown, reads });
      const expected = live === "never" ? (saved ? "old" : null) : "new";
      check(
        `failed load: saved copy ${saved}, live update ${live}`,
        shown === expected && reads === 1 && loaded === (live === "during"),
        { shown, expected, reads, loaded },
      );
      unsubscribe();
    }
  }
  return seen;
}

async function failedLoadReadsLiveAfterAJoin() {
  const store = new MobileConversationStore(createFrames().schedule);
  store.restore(page(10, [userMessage]));
  const unsubscribe = store.subscribe(AGENT, () => {});
  const firstLive = deferred<ConversationPage>();
  let httpReads = 0;
  let liveReads = 0;
  const load = store.loadLatest(
    AGENT,
    async () => {
      httpReads += 1;
      throw new Error("The desktop request timed out.");
    },
    () => true,
    true,
    false,
    async () => {
      liveReads += 1;
      return liveReads === 1 ? firstLive.promise : page(30, [userMessage, replyMessage("newer")]);
    },
  );
  while (liveReads === 0) await Promise.resolve();
  const joined = store.loadLatest(
    AGENT,
    async () => page(30, []),
    () => true,
    true,
  );
  firstLive.resolve(page(20, [userMessage, replyMessage("new")]));
  await Promise.allSettled([load, joined]);
  const text = replyText(store);
  check(
    "failed load: a live change that joins after the failure reads the live log, not the desktop",
    text === "newer" && httpReads === 1 && liveReads === 2,
    { text, httpReads, liveReads },
  );
  unsubscribe();
}

async function failedLoadKeepsDeltas() {
  const frames = createFrames();
  const store = new MobileConversationStore(frames.schedule);
  const unsubscribe = store.subscribe(AGENT, () => {});
  const http = deferred<ConversationPage>();
  const load = store.loadLatest(
    AGENT,
    async () => {
      await http.promise;
      throw new Error("The desktop request timed out.");
    },
    () => true,
    true,
    false,
    async () => page(12, [userMessage, replyMessage("w11 w12 ")]),
  );
  await Promise.resolve();
  for (const word of words(11, 14)) store.enqueue(delta(word.revision, word.text));
  http.resolve(page(0, []));
  await load;
  frames.run();
  const text = replyText(store);
  check("failed load: the live page keeps the deltas that are newer than it", text === "w11 w12 w13 w14 ", { text });
  unsubscribe();
}

async function failedLoadOfAnEndedConnection() {
  const store = new MobileConversationStore(createFrames().schedule);
  store.restore(page(10, [userMessage]));
  const unsubscribe = store.subscribe(AGENT, () => {});
  let current = true;
  let liveReads = 0;
  const failed = await store
    .loadLatest(
      AGENT,
      async () => {
        current = false;
        throw new Error("The server disconnected.");
      },
      () => current,
      true,
      false,
      async () => {
        liveReads += 1;
        return page(20, [userMessage, replyMessage("new")]);
      },
    )
    .then(
      () => false,
      () => true,
    );
  check("failed load: an ended connection applies no live page", failed && liveReads === 0 && !replyText(store), {
    failed,
    liveReads,
  });
  const closed = new MobileConversationStore(createFrames().schedule);
  check("live change: a closed chat with no saved copy starts no load", !closed.acceptsLiveChange(AGENT));
  unsubscribe();
}

async function reconnectWithAGap() {
  const row = (index: number): ConversationMessage => ({ ...userMessage, id: `row-${index}`, text: `Row ${index}` });
  const rows = (from: number, to: number) => Array.from({ length: to - from }, (_, index) => row(from + index));
  const hostPage = (revision: number, from: number, to: number, counted = true): ConversationPage => ({
    ...page(revision, rows(from, to)),
    pageInfo: {
      hasOlder: from > 0,
      olderCursor: from > 0 ? String(from) : null,
      ...(counted && from > 0 ? { olderCount: from } : {}),
    },
  });
  const seen: { name: string; first: string | undefined; count: number; reads: number; publishes: number }[] = [];
  const reconnect = async (
    name: string,
    end: number,
    options: {
      counted?: boolean;
      readsOlder?: boolean;
      attach?: boolean;
      timeLimit?: () => Promise<void>;
      older?: (from: number, to: number, store: MobileConversationStore) => Promise<ConversationPage>;
      before?: (store: MobileConversationStore) => void;
    } = {},
  ) => {
    const {
      counted = true,
      readsOlder = true,
      attach = false,
      timeLimit = () => new Promise<void>(() => {}),
    } = options;
    const frames = createFrames();
    const store = new MobileConversationStore(frames.schedule);
    let publishes = 0;
    const leave = store.subscribe(AGENT, () => {});
    const latest = hostPage(100, 76, 100, counted);
    await store.loadLatest(
      AGENT,
      async () => latest,
      () => true,
    );
    await store.loadOlder(
      AGENT,
      async () => hostPage(100, 26, 76, counted),
      () => true,
    );
    store.setReadsOlder(AGENT, readsOlder);
    store.markStale();
    options.before?.(store);
    frames.run();
    let shown = store.get(AGENT)?.messages;
    const stopWatching = store.subscribe(AGENT, () => {
      const next = store.get(AGENT)?.messages;
      if (next !== shown) publishes += 1;
      shown = next;
    });
    let reads = 0;
    const loaded = await store
      .loadLatest(
        AGENT,
        async () => hostPage(200, end - 24, end, counted),
        () => true,
        true,
        attach,
        undefined,
        gapPageReader(async (cursor) => {
          reads += 1;
          const to = Number(cursor);
          const from = Math.max(to - 50, 0);
          return options.older ? options.older(from, to, store) : hostPage(200, from, to, counted);
        }, timeLimit),
      )
      .then(
        () => true,
        () => false,
      );
    frames.run();
    const messages = store.get(AGENT)?.messages ?? [];
    const ids = messages.map((message) => message.id);
    const kept = ids.includes("row-30");
    const whole = ids.every((id, index) => id === `row-${26 + index}`) && ids.length === end - 26;
    seen.push({ name, first: ids[0], count: ids.length, reads, publishes });
    return { store, ids, kept, whole, reads, publishes, loaded, leave, stopWatching };
  };

  for (const counted of [true, false]) {
    const filled = await reconnect("filled", 200, { counted });
    check(
      `gap: the reader keeps the place and gets each message once (message counts ${counted})`,
      filled.whole && filled.reads === 2 && filled.publishes === 1 && filled.loaded,
      seen.at(-1),
    );
    check(
      "gap: the chat has the revision and the turn of the newest page",
      filled.store.get(AGENT)?.revision === 200 && filled.store.get(AGENT)?.activeTurnId === TURN,
    );
    filled.stopWatching();
    filled.leave();
    const closed = filled.store.get(AGENT)?.messages ?? [];
    check(
      "gap: a closed chat keeps only the newest page",
      closed.length === 24 && closed[0]?.id === "row-176",
      closed.length,
    );
  }
  const touching = await reconnect("no gap", 110);
  check("gap: a page that touches the loaded messages needs no more reads", touching.whole && touching.reads === 0);

  const liveRow = (store: MobileConversationStore) =>
    store.enqueue({ ...delta(150, "live"), messageId: "row-199", turnId: TURN });
  const live = await reconnect("live message first", 200, { before: liveRow });
  check("gap: a live message is not the place where the pages meet", live.whole && live.reads === 2, seen.at(-1));

  const streaming = await reconnect("live text during the reads", 200, {
    older: async (from, to, store) => {
      if (to === 176) {
        store.enqueue({ ...delta(201, "!"), messageId: "row-150" });
        store.enqueue({ ...delta(202, " more"), messageId: "row-199" });
        store.enqueue({ ...delta(203, " later"), messageId: "row-150" });
      }
      const older = hostPage(201, from, to);
      return {
        ...older,
        messages: older.messages.map((message) =>
          message.id === "row-150" ? { ...message, text: "Row 150!" } : message,
        ),
      };
    },
  });
  const textOf = (id: string) => streaming.store.get(AGENT)?.messages.find((message) => message.id === id)?.text;
  check(
    "gap: live text shows once",
    streaming.kept && textOf("row-150") === "Row 150! later" && textOf("row-199") === "Row 199 more",
    { gapRow: textOf("row-150"), newestRow: textOf("row-199") },
  );

  const far = await reconnect("too far, counted", 1_000);
  check("gap: a known large gap shows the newest page with no more reads", !far.kept && far.reads === 0, seen.at(-1));
  const farUncounted = await reconnect("too far, not counted", 1_000, { counted: false });
  check(
    "gap: the reads stop at the page limit and the newest page shows",
    !farUncounted.kept && farUncounted.reads === 4 && farUncounted.ids.length === 24,
    seen.at(-1),
  );
  const refused = await reconnect("failed read", 200, {
    older: async () => {
      throw new Error("The host could not read the page.");
    },
  });
  check("gap: a failed read shows the newest page", refused.loaded && refused.ids[0] === "row-176", seen.at(-1));
  const slow = await reconnect("time limit", 200, {
    older: () => new Promise<ConversationPage>(() => {}),
    timeLimit: () => Promise.resolve(),
  });
  check("gap: the time limit shows the newest page", slow.loaded && slow.ids[0] === "row-176", seen.at(-1));
  const dropped = await reconnect("connection ended", 200, {
    older: async () => {
      throw new Error(sourceText("error.remote.serverDisconnected"));
    },
  });
  check(
    "gap: an ended connection keeps the loaded messages and the read counts as failed",
    !dropped.loaded && dropped.kept && dropped.ids.at(-1) === "row-99" && dropped.store.missedLatest(AGENT),
    seen.at(-1),
  );
  const moved = await reconnect("other thread", 200, {
    older: async (from, to) => ({ ...hostPage(200, from, to), threadId: NEW_THREAD }),
  });
  check("gap: a page of another thread is not joined", !moved.kept && moved.ids[0] === "row-176", seen.at(-1));
  const atEnd = await reconnect("at the end", 200, { readsOlder: false });
  check(
    "gap: a person at the end of the chat gets the newest page with no more reads",
    atEnd.loaded && atEnd.reads === 0 && atEnd.ids[0] === "row-176",
    seen.at(-1),
  );
  for (const [end, whole] of [
    [323, true],
    [324, false],
  ] as const) {
    const edge = await reconnect(`gap of ${end - 124}`, end);
    check(
      `gap: ${end - 124} missing messages ${whole ? "keep the place" : "need no reads that cannot help"}`,
      edge.whole === whole && edge.reads === (whole ? 4 : 0),
      seen.at(-1),
    );
  }
  const never = new Promise<ConversationPage>(() => {});
  const returned = await reconnect("return to the end", 200, {
    older: (_from, _to, store) => {
      queueMicrotask(() => store.setReadsOlder(AGENT, false));
      return never;
    },
  });
  check("gap: a return to the end stops the reads", returned.loaded && returned.ids[0] === "row-176", seen.at(-1));
  const asked = await reconnect("newest asked", 200, {
    older: (_from, _to, store) => {
      queueMicrotask(
        () =>
          void store.loadLatest(
            AGENT,
            () => never,
            () => true,
            false,
            true,
          ),
      );
      return never;
    },
  });
  check("gap: a request for the newest messages stops the reads", asked.loaded && !asked.kept, seen.at(-1));
  const jumped = await reconnect("jump to an old message", 200, {
    older: async (from, to, store) => {
      store.applyAround(hostPage(150, 0, 5));
      return hostPage(200, from, to);
    },
  });
  check(
    "gap: a jump to an old message saves only the newest page",
    jumped.store.get(AGENT)?.detached === true && jumped.store.cachedPage(AGENT)?.messages.length === 24,
    { saved: jumped.store.cachedPage(AGENT)?.messages.length },
  );
  const arrow = await reconnect("down arrow", 200, { attach: true });
  check("gap: the down arrow shows the newest page at once", arrow.reads === 0 && !arrow.kept, seen.at(-1));
  return seen;
}

function notificationCopies() {
  const reply: ConversationMessage = {
    id: REPLY,
    turnId: TURN,
    author: "assistant",
    source: "assistant",
    text: "Once upon a time there was a fox.",
    createdAt: CREATED_AT,
    status: "completed",
  };
  const saved = (activeTurnId: string | null, messages: ConversationMessage[]) => {
    const store = new MobileConversationStore(createFrames().schedule);
    store.restore(
      decodeConversationPage({
        agentId: AGENT,
        threadId: THREAD,
        revision: 1,
        activeTurnId,
        messages,
        references: {},
        pageInfo: { hasOlder: false, olderCursor: null },
      }),
    );
    return store;
  };
  const notify = (store: MobileConversationStore, truncated: boolean) =>
    store.applyPushPreview({
      agentId: AGENT,
      threadId: THREAD,
      messageId: REPLY,
      text: "Once upon a time…",
      createdAt: CREATED_AT,
      ...(truncated ? { truncated } : {}),
    });
  const shown = (store: MobileConversationStore) => {
    const conversation = store.get(AGENT);
    const rows = projectChatMessages(conversation?.messages ?? []);
    const last = rows.at(-1);
    return {
      works: savedChatWorks(rows, conversation?.activeTurnId ?? null),
      body: last?.kind === "message" ? last.body : null,
      streaming: last?.kind === "message" && last.streaming,
    };
  };

  for (const activeTurnId of [null, TURN]) {
    const store = saved(activeTurnId, [userMessage]);
    notify(store, true);
    const copy = shown(store);
    const name = activeTurnId ? "a chat saved during the turn" : "a saved chat";
    check(`notification copy: a shortened reply in ${name} shows no work`, !copy.works, copy);
    check(`notification copy: a shortened reply in ${name} stays incomplete`, copy.streaming, copy);
    check(
      `notification copy: the saved page of ${name} does not keep the copy`,
      store.cachedPage(AGENT)?.messages.length === 1,
    );
    store.applyPage({
      agentId: AGENT,
      threadId: THREAD,
      revision: 2,
      activeTurnId: null,
      messages: [userMessage, reply],
      references: {},
      pageInfo: { hasOlder: false, olderCursor: null },
    });
    const loaded = shown(store);
    check(
      `notification copy: the full reply replaces the copy in ${name}`,
      loaded.body === reply.text && !loaded.streaming && !loaded.works,
      loaded,
    );
  }
  const whole = saved(null, [userMessage]);
  notify(whole, false);
  check("notification copy: a whole reply is complete", !shown(whole).works && !shown(whole).streaming);
  check(
    "a chat saved during a reply still shows work",
    shown(saved(TURN, [userMessage, { ...reply, status: "streaming" }])).works,
  );
  check("a chat saved before the first word still shows work", shown(saved(TURN, [userMessage])).works);
}

async function oldCopyIsNotLive() {
  const store = new MobileConversationStore(createFrames().schedule);
  store.restore(page(10, [userMessage]));
  const proof = (connected: boolean, liveTurnId: string | null = null) =>
    runningTurnProof({
      connected,
      latestPage: store.latestPageState(AGENT),
      turnId: store.get(AGENT)?.activeTurnId ?? null,
      liveTurnId,
    });
  let shown = proof(true);
  const unsubscribe = store.subscribe(AGENT, () => {
    shown = proof(true);
  });
  check("old copy: not live while the phone is offline", proof(false, TURN) === "offline");
  check("old copy: not live before the first load", proof(true) === "unconfirmed");
  const failing = deferred<void>();
  const failed = store.loadLatest(
    AGENT,
    async () => {
      await failing.promise;
      throw new Error("The desktop request timed out.");
    },
    () => true,
  );
  check("old copy: the panel hears that a load started", shown === "checking", shown);
  check("old copy: a saved live turn does not confirm it during a load", proof(true, TURN) === "checking");
  failing.resolve();
  await failed.catch(() => undefined);
  check("old copy: a failed load says so and is not live", shown === "failed", shown);
  check("old copy: live when the host says that the turn runs", proof(true, TURN) === "confirmed");
  const same = page(10, [userMessage]);
  await store.loadLatest(
    AGENT,
    async () => same,
    () => true,
  );
  check("old copy: the panel hears that an unchanged page is current", shown === "confirmed", shown);
  const refresh = deferred<ConversationPage>();
  const refreshed = store.loadLatest(
    AGENT,
    () => refresh.promise,
    () => true,
    true,
  );
  check("a refresh of a current chat keeps it live", shown === "confirmed", shown);
  refresh.resolve(same);
  await refreshed;
  store.cancelRequests();
  check("old copy: the panel hears that the app left the screen", shown === "unconfirmed", shown);
  await store.loadLatest(
    AGENT,
    async () => ({ ...page(20, [userMessage, replyMessage("Done.")]), activeTurnId: null }),
    () => true,
  );
  check("old copy: an ended turn is not active after a load", store.get(AGENT)?.activeTurnId === null);
  store.applyAround({ ...page(5, [{ ...userMessage, id: "older" }]), pageInfo: { hasOlder: true, olderCursor: "c" } });
  await store.loadLatest(
    AGENT,
    async () => ({
      ...page(30, [{ ...userMessage, id: "newer" }]),
      activeTurnId: null,
      pageInfo: { hasOlder: true, olderCursor: "d" },
    }),
    () => true,
  );
  check(
    "a chat open at an older message does not call its old turn live",
    store.get(AGENT)?.activeTurnId === TURN && shown === "unconfirmed",
    shown,
  );
  unsubscribe();
}

async function run() {
  await mkdir(OUT, { recursive: true });
  notificationCopies();
  await refreshSavedHistory();
  const failed = await failedLoads();
  await failedLoadReadsLiveAfterAJoin();
  await failedLoadKeepsDeltas();
  await failedLoadOfAnEndedConnection();
  const gap = await reconnectWithAGap();
  await oldCopyIsNotLive();
  const stream = await streamWithInvalidation();
  const commentary = await commentaryDeltaDuringLoad();
  const newerPage = await newerPageDropsOldDeltas();
  const threadSwitch = await threadSwitchDuringLoad();
  const readState = readStateInvalidation();
  const reveal = await revealBurst();
  const catchUpRows = catchUp();
  const passed = checks.every((item) => item.passed);
  const report = {
    status: passed ? "passed" : "failed",
    failed,
    gap,
    stream,
    commentary,
    newerPage,
    threadSwitch,
    readState,
    reveal,
    catchUp: catchUpRows,
    checks,
  };
  const reportPath = join(OUT, "report.json");
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  const logger = createOpenBotLogger("mobile-stream-reconcile-e2e");
  for (const item of checks) {
    if (item.passed) logger.info(`ok ${item.name}`);
    else logger.error(`FAIL ${item.name}`);
  }
  logger.info(`Report: ${reportPath}`);
  return passed ? 0 : 1;
}

process.exit(await run());

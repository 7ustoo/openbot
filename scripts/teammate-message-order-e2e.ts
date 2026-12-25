import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { MailboxStore } from "../src/backend/mailbox-store";
import { OpenBotDatabase } from "../src/backend/openbot-database";

const OUT = resolve(import.meta.dirname, "../.openbot-build/teammate-message-order-e2e");
const FAST_TEAMMATE = "teammate-fast";
const STUCK_TEAMMATE = "teammate-stuck";
const OTHER_TEAMMATE = "teammate-other";

interface Report {
  checks: string[];
  passed: boolean;
}

const report: Report = { checks: [], passed: false };

async function nextMillisecond(): Promise<void> {
  const start = new Date().toISOString();
  while (new Date().toISOString() === start) await new Promise((done) => setImmediate(done));
}

async function deliveryOf(
  mailbox: MailboxStore,
  input: Parameters<MailboxStore["enqueue"]>[0],
  recipientAgentId: string,
): Promise<{ messageId: string; deliveryId: string }> {
  await nextMillisecond();
  const receipt = await runCauseEffect(mailbox.enqueue(input));
  const delivery = receipt.deliveries.find((candidate) => candidate.recipientAgentId === recipientAgentId);
  assert.ok(delivery, `The message has a delivery to ${recipientAgentId}.`);
  return { messageId: receipt.messageId, deliveryId: delivery.id };
}

async function runTurn(mailbox: MailboxStore, deliveryId: string, turnId: string): Promise<void> {
  await runCauseEffect(mailbox.markStarting(deliveryId));
  await runCauseEffect(mailbox.markRunning(deliveryId, turnId));
}

async function endTurn(mailbox: MailboxStore, deliveryId: string): Promise<void> {
  await runCauseEffect(mailbox.markTerminal(deliveryId, "completed"));
}

async function checkFollowUpWaitsBehindHeldAnswer(mailbox: MailboxStore): Promise<void> {
  const agentId = "agent-held-answer";
  const first = await deliveryOf(
    mailbox,
    { sender: { kind: "user" }, recipientAgentIds: [agentId], text: "Ask both" },
    agentId,
  );
  await runTurn(mailbox, first.deliveryId, `${agentId}-turn-1`);
  const request = await deliveryOf(
    mailbox,
    {
      sender: { kind: "agent", agentId },
      recipientAgentIds: [FAST_TEAMMATE, STUCK_TEAMMATE],
      text: "Check this",
      idempotencyKey: `${agentId}:${agentId}-turn-1:request`,
    },
    STUCK_TEAMMATE,
  );
  await runTurn(mailbox, request.deliveryId, `${STUCK_TEAMMATE}-${agentId}`);
  await endTurn(mailbox, first.deliveryId);
  const answer = await deliveryOf(
    mailbox,
    {
      sender: { kind: "agent", agentId: FAST_TEAMMATE },
      recipientAgentIds: [agentId],
      text: "Done",
      replyToMessageId: request.messageId,
      expectsReply: false,
    },
    agentId,
  );
  assert.equal(mailbox.nextQueued(agentId), null, "The answer waits while the other teammate works.");
  const other = await deliveryOf(
    mailbox,
    { sender: { kind: "agent", agentId: OTHER_TEAMMATE }, recipientAgentIds: [agentId], text: "Unrelated" },
    agentId,
  );
  assert.equal(
    mailbox.waitsBehindEarlierMessage(other.deliveryId, new Set()),
    false,
    "Another teammate does not wait.",
  );
  assert.equal(mailbox.nextQueued(agentId)?.delivery.id, other.deliveryId, "Another teammate's message starts.");
  report.checks.push("Held answer: a message from another teammate still starts and does not release the answer");

  const followUp = await deliveryOf(
    mailbox,
    { sender: { kind: "agent", agentId: FAST_TEAMMATE }, recipientAgentIds: [agentId], text: "Also check the tests" },
    agentId,
  );
  assert.equal(
    mailbox.waitsBehindEarlierMessage(followUp.deliveryId, new Set()),
    true,
    "The follow-up waits behind the answer.",
  );
  assert.equal(
    mailbox.waitsBehindEarlierMessage(followUp.deliveryId, new Set([answer.deliveryId])),
    false,
    "The follow-up can steer after an answer whose steer is in progress.",
  );
  assert.equal(
    mailbox.waitsBehindEarlierMessage(answer.deliveryId, new Set()),
    false,
    "The answer waits for nothing earlier.",
  );
  assert.equal(
    mailbox.nextQueued(agentId)?.delivery.id,
    answer.deliveryId,
    "A later message from the same teammate releases the held answer, so it starts first.",
  );
  report.checks.push("Held answer: a later message from the same teammate releases it and waits behind it");

  await runTurn(mailbox, answer.deliveryId, `${agentId}-turn-answer`);
  await endTurn(mailbox, answer.deliveryId);
  assert.equal(mailbox.nextQueued(agentId)?.delivery.id, other.deliveryId, "The queue keeps its order.");
  await runTurn(mailbox, other.deliveryId, `${agentId}-turn-other`);
  await endTurn(mailbox, other.deliveryId);
  assert.equal(mailbox.nextQueued(agentId)?.delivery.id, followUp.deliveryId, "The follow-up starts after the answer.");
  report.checks.push("Held answer released: the answer starts before the follow-up");
}

async function groupRequest(mailbox: MailboxStore, agentId: string, key: string): Promise<string> {
  const request = await deliveryOf(
    mailbox,
    {
      sender: { kind: "agent", agentId },
      recipientAgentIds: [FAST_TEAMMATE, STUCK_TEAMMATE],
      text: `Check ${key}`,
      idempotencyKey: `${agentId}:${key}`,
    },
    STUCK_TEAMMATE,
  );
  await runTurn(mailbox, request.deliveryId, `${STUCK_TEAMMATE}-${agentId}-${key}`);
  return request.messageId;
}

async function answerOf(
  mailbox: MailboxStore,
  agentId: string,
  sender: string,
  requestId: string,
): Promise<{ messageId: string; deliveryId: string }> {
  return deliveryOf(
    mailbox,
    {
      sender: { kind: "agent", agentId: sender },
      recipientAgentIds: [agentId],
      text: `Answer from ${sender}`,
      replyToMessageId: requestId,
      expectsReply: false,
    },
    agentId,
  );
}

async function checkHeldAnswersDoNotReleaseEachOther(mailbox: MailboxStore): Promise<void> {
  const agentId = "agent-two-held-answers";
  const first = await deliveryOf(
    mailbox,
    { sender: { kind: "user" }, recipientAgentIds: [agentId], text: "Ask both twice" },
    agentId,
  );
  await runTurn(mailbox, first.deliveryId, `${agentId}-turn-1`);
  const firstRequest = await groupRequest(mailbox, agentId, "first");
  const secondRequest = await groupRequest(mailbox, agentId, "second");
  const firstAnswer = await answerOf(mailbox, agentId, FAST_TEAMMATE, firstRequest);
  const secondAnswer = await answerOf(mailbox, agentId, FAST_TEAMMATE, secondRequest);
  await endTurn(mailbox, first.deliveryId);
  assert.equal(mailbox.nextQueued(agentId), null, "Two held answers from one teammate do not release each other.");
  report.checks.push("Two held answers from one teammate: both wait while the other teammate works");

  const note = await deliveryOf(
    mailbox,
    { sender: { kind: "agent", agentId: FAST_TEAMMATE }, recipientAgentIds: [agentId], text: "One more thing" },
    agentId,
  );
  assert.equal(
    mailbox.nextQueued(agentId)?.delivery.id,
    firstAnswer.deliveryId,
    "A later plain message releases both answers, and the first answer starts first.",
  );
  await runTurn(mailbox, firstAnswer.deliveryId, `${agentId}-turn-first-answer`);
  await endTurn(mailbox, firstAnswer.deliveryId);
  assert.equal(mailbox.nextQueued(agentId)?.delivery.id, secondAnswer.deliveryId, "The second answer starts next.");
  await runTurn(mailbox, secondAnswer.deliveryId, `${agentId}-turn-second-answer`);
  await endTurn(mailbox, secondAnswer.deliveryId);
  assert.equal(mailbox.nextQueued(agentId)?.delivery.id, note.deliveryId, "The plain message starts last.");
  report.checks.push("Two held answers from one teammate: a later plain message releases them in send order");
}

async function checkReadyAnswerJoinsBatchWithItsSendersNote(mailbox: MailboxStore): Promise<void> {
  const agentId = "agent-answer-behind-note";
  const first = await deliveryOf(
    mailbox,
    { sender: { kind: "user" }, recipientAgentIds: [agentId], text: "Ask both" },
    agentId,
  );
  await runTurn(mailbox, first.deliveryId, `${agentId}-turn-1`);
  const request = await deliveryOf(
    mailbox,
    {
      sender: { kind: "agent", agentId },
      recipientAgentIds: [FAST_TEAMMATE, STUCK_TEAMMATE],
      text: "Check this",
      idempotencyKey: `${agentId}:request`,
    },
    STUCK_TEAMMATE,
  );
  await runTurn(mailbox, request.deliveryId, `${STUCK_TEAMMATE}-${agentId}`);
  const fastAnswer = await answerOf(mailbox, agentId, FAST_TEAMMATE, request.messageId);
  const note = await deliveryOf(
    mailbox,
    { sender: { kind: "agent", agentId: STUCK_TEAMMATE }, recipientAgentIds: [agentId], text: "Halfway there" },
    agentId,
  );
  const stuckAnswer = await answerOf(mailbox, agentId, STUCK_TEAMMATE, request.messageId);
  await endTurn(mailbox, request.deliveryId);
  await endTurn(mailbox, first.deliveryId);
  assert.equal(mailbox.nextQueued(agentId)?.delivery.id, fastAnswer.deliveryId, "The first answer starts.");
  assert.deepEqual(
    mailbox.repliesToStartWith(fastAnswer.deliveryId).map((context) => context.delivery.id),
    [note.deliveryId, stuckAnswer.deliveryId],
    "The other answer joins the same turn after the earlier message of its sender.",
  );
  report.checks.push("Answers in one turn: a teammate's earlier message joins the turn before its answer");
}

async function checkFollowUpWaitsBehindQuestionBack(mailbox: MailboxStore): Promise<void> {
  const agentId = "agent-question-back";
  const first = await deliveryOf(
    mailbox,
    { sender: { kind: "user" }, recipientAgentIds: [agentId], text: "Ask the teammate" },
    agentId,
  );
  await runTurn(mailbox, first.deliveryId, `${agentId}-turn-1`);
  const request = await deliveryOf(
    mailbox,
    {
      sender: { kind: "agent", agentId },
      recipientAgentIds: [FAST_TEAMMATE],
      text: "Plan the release",
      idempotencyKey: `${agentId}:${agentId}-turn-1:request`,
    },
    FAST_TEAMMATE,
  );
  const original = await deliveryOf(
    mailbox,
    {
      sender: { kind: "agent", agentId: FAST_TEAMMATE },
      recipientAgentIds: [agentId],
      text: "Which version?",
      replyToMessageId: request.messageId,
    },
    agentId,
  );
  const followUp = await deliveryOf(
    mailbox,
    { sender: { kind: "agent", agentId: FAST_TEAMMATE }, recipientAgentIds: [agentId], text: "And which date?" },
    agentId,
  );
  assert.equal(
    mailbox.runningTurnEntry(original.deliveryId),
    "reply-expects-answer",
    "The question back waits for the turn end.",
  );
  assert.equal(
    mailbox.waitsBehindEarlierMessage(followUp.deliveryId, new Set()),
    true,
    "The follow-up does not join the running turn before the question.",
  );
  await endTurn(mailbox, first.deliveryId);
  assert.equal(mailbox.nextQueued(agentId)?.delivery.id, original.deliveryId, "The question starts first.");
  report.checks.push("Question back: a later follow-up from the same teammate does not pass it");
}

const root = await mkdtemp(join(tmpdir(), "openbot-teammate-message-order-"));
const path = join(root, "profile");
const database = new OpenBotDatabase(path);
try {
  const mailbox = new MailboxStore(path, join(root, "shared"), database);
  await runCauseEffect(mailbox.initialize());
  await checkFollowUpWaitsBehindHeldAnswer(mailbox);
  await checkFollowUpWaitsBehindQuestionBack(mailbox);
  await checkHeldAnswersDoNotReleaseEachOther(mailbox);
  await checkReadyAnswerJoinsBatchWithItsSendersNote(mailbox);
  report.passed = true;
} finally {
  database.close();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
}
process.stdout.write(
  `${report.passed ? "PASS" : "FAIL"}: ${report.checks.length} checks. Report: ${join(OUT, "report.json")}\n`,
);
if (!report.passed) process.exitCode = 1;

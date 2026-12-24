import type { OpenBotMigration } from "./migration";

const V89_JOINED_MESSAGE_ORDER_SQL = `WITH joined_turns AS (
  SELECT DISTINCT thread_id, turn_id FROM projection_thread_messages
  WHERE author <> 'assistant' AND turn_id <> ''
    AND instr(message_json, '"steered"') > 0 AND json_extract(message_json, '$.steered') IS 1
), ranked AS (
  SELECT message.thread_id, message.message_id, message.turn_id, message.created_at, message.ordinal,
    CASE
      WHEN message.author = 'user' THEN 0
      WHEN message.author = 'assistant' THEN CASE WHEN message.item_type IN ('commentary', 'plan') THEN 1 ELSE 3 END
      WHEN json_extract(message.message_json, '$.exchange.direction') = 'incoming' THEN 0
      WHEN message.author = 'system' AND message.item_type = 'no-answer-notice' THEN 4
      ELSE 2
    END AS role_rank,
    json_extract(message.message_json, '$.steered') IS 1 AS steered,
    message.item_type = 'question_prompt' AS question,
    json_extract(message.message_json, '$.exchange.direction') IS 'outgoing' AS outgoing
  FROM joined_turns
  CROSS JOIN projection_thread_messages AS message INDEXED BY thread_messages_turn
    ON message.thread_id = joined_turns.thread_id AND message.turn_id = joined_turns.turn_id
), steers AS (
  SELECT *, role_rank = 0 AND steered AS joins_turn, role_rank = 0 AND created_at > asked_at AS after_question
  FROM (
    SELECT *, MIN(CASE WHEN question THEN created_at END) OVER (PARTITION BY thread_id, turn_id) AS asked_at
    FROM ranked
  )
), parts AS (
  SELECT *, SUM(joins_turn) OVER (PARTITION BY thread_id, turn_id ORDER BY created_at, ordinal) AS part FROM steers
), keyed AS (
  SELECT thread_id, message_id,
    MIN(created_at) OVER part_by_time AS group_start,
    FIRST_VALUE(ordinal) OVER part_by_time AS group_first,
    CASE WHEN part = 0 THEN 'turn:' || turn_id ELSE 'turn:' || turn_id || '#' || part END AS group_id,
    CASE
      WHEN part > 0 OR SUM(role_rank = 0) OVER part_by_time >= 2 OR SUM(after_question) OVER part_by_time >= 1 THEN 4
      WHEN role_rank = 2 AND outgoing AND created_at >= asked_at THEN 3
      ELSE role_rank END AS turn_rank
  FROM parts
  WINDOW part_by_time AS (PARTITION BY thread_id, turn_id, part ORDER BY created_at, ordinal)
)
UPDATE projection_thread_messages AS message
SET group_start = keyed.group_start, group_first = keyed.group_first,
  group_id = keyed.group_id, turn_rank = keyed.turn_rank
FROM keyed
WHERE (message.thread_id, message.message_id) = (keyed.thread_id, keyed.message_id)
  AND (message.group_start, message.group_first, message.group_id, message.turn_rank)
    IS NOT (keyed.group_start, keyed.group_first, keyed.group_id, keyed.turn_rank)`;

export const migration: OpenBotMigration = {
  version: 89,
  name: "joined-message-order",
  up: (db) => db.exec(V89_JOINED_MESSAGE_ORDER_SQL),
};

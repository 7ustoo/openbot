import type { OpenBotMigration } from "./migration";

export const V88_MESSAGING_RECEIVING_PERIODS_SQL = `
  CREATE TABLE IF NOT EXISTS projection_messaging_receiving_periods (
    connection_id TEXT NOT NULL REFERENCES projection_messaging_connections(connection_id),
    started_at TEXT NOT NULL,
    ended_at TEXT NOT NULL,
    PRIMARY KEY (connection_id, started_at)
  );
`;

export const migration: OpenBotMigration = {
  version: 88,
  name: "messaging-receiving-periods",
  up: (db) => db.exec(V88_MESSAGING_RECEIVING_PERIODS_SQL),
};

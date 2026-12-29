import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS guests (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    full_name  TEXT NOT NULL COLLATE NOCASE,
    phone      TEXT NOT NULL,
    side       TEXT NOT NULL,
    status     TEXT NOT NULL,
    notified   INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    UNIQUE (phone, full_name)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
  );
`;

export function openDatabase(filename) {
  const database = new DatabaseSync(filename);
  database.exec(SCHEMA);
  return database;
}

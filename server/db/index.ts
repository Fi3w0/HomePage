import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

// Each entry runs once, in order; PRAGMA user_version records how far a database got.
const MIGRATIONS: string[] = [
  `CREATE TABLE boards (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     sort INTEGER NOT NULL DEFAULT 0,
     tokens TEXT NOT NULL DEFAULT '{}'
   );
   CREATE TABLE widgets (
     id TEXT PRIMARY KEY,
     board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
     type TEXT NOT NULL,
     x INTEGER NOT NULL, y INTEGER NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL,
     options TEXT NOT NULL DEFAULT '{}',
     tokens TEXT NOT NULL DEFAULT '{}',
     private INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX widgets_board ON widgets(board_id);
   CREATE TABLE fronts (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     base TEXT NOT NULL,
     tokens TEXT NOT NULL DEFAULT '{}'
   );
   CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE sessions (id TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);`,
  // Memory: Discord sessions and ListenBrainz listens, recorded by server/memory/.
  `CREATE TABLE activity_sessions (
     id INTEGER PRIMARY KEY,
     user TEXT NOT NULL,
     name TEXT NOT NULL,
     kind TEXT NOT NULL,
     started_at INTEGER NOT NULL,
     ended_at INTEGER
   );
   CREATE INDEX activity_sessions_user ON activity_sessions(user, started_at);
   CREATE TABLE listens (
     user TEXT NOT NULL,
     listened_at INTEGER NOT NULL,
     song TEXT NOT NULL,
     artist TEXT NOT NULL,
     album TEXT NOT NULL DEFAULT '',
     art TEXT NOT NULL DEFAULT '',
     url TEXT,
     PRIMARY KEY (user, listened_at, song)
   );
   CREATE TABLE memory_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);`,
  // The Discord name and avatar a session signed in with (JSON), for the settings app.
  `ALTER TABLE sessions ADD COLUMN account TEXT;`,
];

export type Db = Database;

export function openDb(path: string): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { strict: true, create: true });
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2000;");
  migrate(db);
  return db;
}

function migrate(db: Db) {
  const row = db.query<{ user_version: number }, []>("PRAGMA user_version").get();
  const from = row?.user_version ?? 0;
  for (let v = from; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v] as string);
      db.exec(`PRAGMA user_version = ${v + 1}`);
    })();
  }
}

export function parseJson<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export const newId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);

const ID = /^[a-z0-9][a-z0-9_-]{0,39}$/i;

/**
 * An id for a new row: the client's, when it sent a well-formed one (undoing a
 * delete brings the row back under its old id), or a fresh one. Undefined means
 * the client's id is malformed.
 */
export function chooseId(value: unknown): string | undefined {
  if (value === undefined) return newId();
  return typeof value === "string" && ID.test(value) ? value : undefined;
}

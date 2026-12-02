import type { Db } from "../db/index.ts";

// Small facts the recorders keep between runs: last seen, when memory started,
// how far the listen backfill got.

export function getMeta(db: Db, key: string): string | undefined {
  return db.query<{ value: string }, [string]>("SELECT value FROM memory_meta WHERE key = ?").get(key)?.value;
}

export function setMeta(db: Db, key: string, value: string | number) {
  db.query(
    "INSERT INTO memory_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, String(value));
}

export const metaNumber = (db: Db, key: string): number | undefined => {
  const v = Number(getMeta(db, key));
  return Number.isFinite(v) && getMeta(db, key) !== undefined ? v : undefined;
};

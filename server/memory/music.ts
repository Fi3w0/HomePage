import type { MemoryRange, MusicMemory, Track } from "../../shared/feeds.ts";
import type { Db } from "../db/index.ts";
import { DAY_MS, dayKey, dayStart, streak } from "./days.ts";
import { getMeta } from "./meta.ts";

// Music memory: listens copied from ListenBrainz into the local database, and
// the counts, streak and top lists read back from it.

export const KEEP_LISTENS_MS = 400 * DAY_MS;
const RANGES: Record<MemoryRange, number> = { week: 7 * DAY_MS, month: 30 * DAY_MS, year: 365 * DAY_MS };
const TOP = 5;

export const backfillKey = (user: string) => `listenbrainz:${user}:backfill`;

/** Stores played tracks (playedAt set); repeats of the same listen are ignored. */
export function saveListens(db: Db, user: string, tracks: Track[]): number {
  const insert = db.query(
    "INSERT OR IGNORE INTO listens (user, listened_at, song, artist, album, art, url) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  let added = 0;
  db.transaction(() => {
    for (const t of tracks) {
      const at = t.playedAt ? Date.parse(t.playedAt) : Number.NaN;
      if (!Number.isFinite(at) || !t.song) continue;
      added += insert.run(user, at, t.song, t.artist, t.album, t.art, t.url ?? null).changes;
    }
  })();
  return added;
}

export const newestListen = (db: Db, user: string) =>
  db
    .query<{ t: number | null }, [string]>("SELECT MAX(listened_at) AS t FROM listens WHERE user = ?")
    .get(user)?.t ?? undefined;

export const oldestListen = (db: Db, user: string) =>
  db
    .query<{ t: number | null }, [string]>("SELECT MIN(listened_at) AS t FROM listens WHERE user = ?")
    .get(user)?.t ?? undefined;

export const pruneListens = (db: Db, now: number) =>
  db.query("DELETE FROM listens WHERE listened_at < ?").run(now - KEEP_LISTENS_MS);

/** Undefined until at least one listen is remembered. */
export function musicMemory(db: Db, user: string, now: number): MusicMemory | undefined {
  const since = oldestListen(db, user);
  if (since === undefined) return undefined;
  const count = (from: number) =>
    db
      .query<{ n: number }, [string, number]>(
        "SELECT COUNT(*) AS n FROM listens WHERE user = ? AND listened_at >= ?",
      )
      .get(user, from)?.n ?? 0;

  const times = db
    .query<{ t: number }, [string, number]>(
      "SELECT listened_at AS t FROM listens WHERE user = ? AND listened_at >= ?",
    )
    .all(user, now - KEEP_LISTENS_MS);
  const days = new Set(times.map((r) => dayKey(r.t)));

  const top = {} as MusicMemory["top"];
  for (const [range, span] of Object.entries(RANGES) as [MemoryRange, number][]) {
    const from = now - span;
    const artists = db
      .query<{ name: string; count: number }, [string, number, number]>(
        `SELECT artist AS name, COUNT(*) AS count FROM listens WHERE user = ? AND listened_at >= ?
         GROUP BY artist ORDER BY count DESC, MAX(listened_at) DESC LIMIT ?`,
      )
      .all(user, from, TOP);
    const tracks = db
      .query<{ song: string; artist: string; art: string; count: number }, [string, number, number]>(
        `SELECT song, artist, MAX(art) AS art, COUNT(*) AS count FROM listens WHERE user = ? AND listened_at >= ?
         GROUP BY song, artist ORDER BY count DESC, MAX(listened_at) DESC LIMIT ?`,
      )
      .all(user, from, TOP);
    top[range] = { artists, tracks };
  }

  return {
    today: count(dayStart(now)),
    week: count(now - 7 * DAY_MS),
    streak: streak(days, now),
    top,
    since,
    backfilling: getMeta(db, backfillKey(user)) !== "done",
  };
}

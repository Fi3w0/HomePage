import type { ActivityBlock, ActivityTotal, DiscordMemory } from "../../shared/feeds.ts";
import type { Db } from "../db/index.ts";
import { DAY_MS, dayKey, dayStart, streak } from "./days.ts";
import { getMeta, metaNumber, setMeta } from "./meta.ts";

// Discord memory: the recorder turns presence samples into sessions (one row
// per game or app from start to end); the summary reads them back.

export interface PresenceSample {
  online: boolean;
  activities: { name: string; kind: string }[];
}

/** A gap longer than this between samples (server down, bot down) ends open sessions. */
export const GAP_MS = 5 * 60_000;
const BLIP_MS = 30_000;
export const KEEP_MS = 60 * DAY_MS;

interface Row {
  id: number;
  name: string;
  kind: string;
  started_at: number;
  ended_at: number | null;
}

const key = (user: string, what: string) => `discord:${user}:${what}`;

export function recordPresence(db: Db, user: string, sample: PresenceSample, now: number) {
  db.transaction(() => {
    const last = metaNumber(db, key(user, "lastSample"));
    const close = db.query("UPDATE activity_sessions SET ended_at = ? WHERE id = ?");
    const dropBlips = () =>
      db
        .query(
          "DELETE FROM activity_sessions WHERE user = ? AND ended_at IS NOT NULL AND ended_at - started_at < ?",
        )
        .run(user, BLIP_MS);
    const open = () =>
      db
        .query<Row, [string]>("SELECT * FROM activity_sessions WHERE user = ? AND ended_at IS NULL")
        .all(user);

    if (last !== undefined && now - last > GAP_MS) for (const r of open()) close.run(last, r.id);

    const current = new Set(sample.activities.map((a) => `${a.kind}\u0000${a.name}`));
    const running = open();
    for (const r of running) if (!current.has(`${r.kind}\u0000${r.name}`)) close.run(now, r.id);
    const still = new Set(running.map((r) => `${r.kind}\u0000${r.name}`));
    const insert = db.query(
      "INSERT INTO activity_sessions (user, name, kind, started_at, ended_at) VALUES (?, ?, ?, ?, NULL)",
    );
    for (const a of sample.activities)
      if (!still.has(`${a.kind}\u0000${a.name}`)) insert.run(user, a.name, a.kind, now);
    dropBlips();

    if (sample.online) setMeta(db, key(user, "lastOnline"), now);
    if (getMeta(db, key(user, "since")) === undefined) setMeta(db, key(user, "since"), now);
    setMeta(db, key(user, "lastSample"), now);
    db.query("DELETE FROM activity_sessions WHERE user = ? AND ended_at < ?").run(user, now - KEEP_MS);
  })();
}

const overlap = (r: Row, from: number, to: number, now: number) =>
  Math.max(0, Math.min(r.ended_at ?? now, to) - Math.max(r.started_at, from));

/** Undefined until the recorder has seen this user at least once. */
export function discordMemory(db: Db, user: string, online: boolean, now: number): DiscordMemory | undefined {
  const since = metaNumber(db, key(user, "since"));
  if (since === undefined) return undefined;
  const rows = db
    .query<Row, [string, number]>(
      "SELECT * FROM activity_sessions WHERE user = ? AND (ended_at IS NULL OR ended_at >= ?) ORDER BY started_at",
    )
    .all(user, now - KEEP_MS);

  const start = dayStart(now);
  const today: ActivityBlock[] = rows
    .filter((r) => overlap(r, start, now, now) > 0)
    .map((r) => ({
      name: r.name,
      kind: r.kind,
      from: Math.max(r.started_at, start),
      to: Math.min(r.ended_at ?? now, now),
    }));

  const totals = new Map<string, ActivityTotal>();
  for (const r of rows) {
    const t = totals.get(r.name) ?? { name: r.name, kind: r.kind, minutes: 0, previous: 0 };
    t.minutes += overlap(r, now - 7 * DAY_MS, now, now) / 60_000;
    t.previous += overlap(r, now - 14 * DAY_MS, now - 7 * DAY_MS, now) / 60_000;
    totals.set(r.name, t);
  }
  const week = [...totals.values()]
    .filter((t) => t.minutes >= 1)
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 5)
    .map((t) => ({ ...t, minutes: Math.round(t.minutes), previous: Math.round(t.previous) }));

  // A day counts for an activity once it had 5 minutes of it.
  const daily = new Map<string, Map<string, number>>();
  for (const r of rows) {
    for (let d = dayStart(r.started_at); d < (r.ended_at ?? now); d += DAY_MS) {
      const mins = overlap(r, d, d + DAY_MS, now) / 60_000;
      const days = daily.get(r.name) ?? new Map<string, number>();
      days.set(dayKey(d + DAY_MS / 2), (days.get(dayKey(d + DAY_MS / 2)) ?? 0) + mins);
      daily.set(r.name, days);
    }
  }
  const streaks = [...daily.entries()]
    .map(([name, days]) => ({
      name,
      days: streak(new Set([...days].filter(([, m]) => m >= 5).map(([k]) => k)), now),
    }))
    .filter((s) => s.days >= 2)
    .sort((a, b) => b.days - a.days)
    .slice(0, 3);

  const lastOnline = metaNumber(db, key(user, "lastOnline"));
  return {
    dayStart: start,
    today,
    week,
    streaks,
    ...(online || lastOnline === undefined ? {} : { lastSeen: lastOnline }),
    since,
  };
}

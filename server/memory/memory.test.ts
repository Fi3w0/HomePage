import { beforeAll, describe, expect, test } from "bun:test";
import type { Track } from "../../shared/feeds.ts";
import { openDb } from "../db/index.ts";
import { dayKey, dayStart, streak } from "./days.ts";
import { discordMemory, recordPresence } from "./discord.ts";
import { setMeta } from "./meta.ts";
import { backfillKey, musicMemory, saveListens } from "./music.ts";

beforeAll(() => {
  process.env.TZ = "Europe/Madrid";
});

const MIN = 60_000;
const HOUR = 60 * MIN;
// Wednesday 2 December 2026, 15:00 in Madrid.
const NOW = Date.parse("2026-12-02T14:00:00Z");
const sample = (online: boolean, ...names: string[]) => ({
  online,
  activities: names.map((n) => ({ name: n, kind: n === "Spotify" ? "listening" : "playing" })),
});
/** Samples every minute from `from` (inclusive) to `to` (exclusive), like the recorder's timer. */
function run(db: ReturnType<typeof openDb>, from: number, to: number, ...names: string[]) {
  for (let t = from; t < to; t += MIN) recordPresence(db, "u", sample(true, ...names), t);
}

describe("days", () => {
  test("local midnight and streaks", () => {
    expect(new Date(dayStart(NOW)).toISOString()).toBe("2026-12-01T23:00:00.000Z");
    const days = new Set([
      dayKey(NOW),
      dayKey(NOW - 24 * HOUR),
      dayKey(NOW - 48 * HOUR),
      dayKey(NOW - 96 * HOUR),
    ]);
    expect(streak(days, NOW)).toBe(3);
    // Nothing yet today: the streak still counts up to yesterday.
    days.delete(dayKey(NOW));
    expect(streak(days, NOW)).toBe(2);
  });
});

describe("discord memory", () => {
  test("samples become sessions; a gap ends them at the last sample", () => {
    const db = openDb(":memory:");
    const t0 = NOW - 2 * HOUR;
    run(db, t0, t0 + 10 * MIN, "Terraria");
    run(db, t0 + 10 * MIN, t0 + 20 * MIN, "Terraria", "Spotify");
    run(db, t0 + 20 * MIN, t0 + 31 * MIN, "Spotify");
    // The server was down for 30 minutes: Spotify ends at the last sample, not when it came back.
    recordPresence(db, "u", sample(false), t0 + 60 * MIN);
    const m = discordMemory(db, "u", false, NOW);
    expect(m?.today.map((b) => [b.name, (b.to - b.from) / MIN])).toEqual([
      ["Terraria", 20],
      ["Spotify", 20],
    ]);
    expect(m?.week).toEqual([
      { name: "Terraria", kind: "playing", minutes: 20, previous: 0 },
      { name: "Spotify", kind: "listening", minutes: 20, previous: 0 },
    ]);
    expect(m?.lastSeen).toBe(t0 + 30 * MIN);
    expect(m?.since).toBe(t0);
  });

  test("blips under 30 seconds are forgotten; online hides last seen", () => {
    const db = openDb(":memory:");
    recordPresence(db, "u", sample(true, "Blip"), NOW - 20_000);
    recordPresence(db, "u", sample(true), NOW);
    const m = discordMemory(db, "u", true, NOW);
    expect(m?.today).toEqual([]);
    expect(m?.lastSeen).toBeUndefined();
  });

  test("week totals compare with the week before; streaks need 5 minutes a day", () => {
    const db = openDb(":memory:");
    const play = (name: string, start: number, mins: number) => {
      run(db, start, start + mins * MIN, name);
      recordPresence(db, "u", sample(true), start + mins * MIN);
    };
    for (const d of [0, 1, 2]) play("Terraria", NOW - d * 24 * HOUR - 3 * HOUR, 30);
    play("Terraria", NOW - 9 * 24 * HOUR, 45);
    play("Valheim", NOW - 24 * HOUR - HOUR, 3);
    play("Valheim", NOW - 2 * HOUR, 3);
    const m = discordMemory(db, "u", true, NOW);
    expect(m?.week[0]).toEqual({ name: "Terraria", kind: "playing", minutes: 90, previous: 45 });
    expect(m?.streaks).toEqual([{ name: "Terraria", days: 3 }]);
  });

  test("nothing remembered before the first sample", () => {
    expect(discordMemory(openDb(":memory:"), "u", true, NOW)).toBeUndefined();
  });
});

describe("music memory", () => {
  const track = (song: string, artist: string, ago: number): Track => ({
    song,
    artist,
    album: "",
    art: "",
    playedAt: new Date(NOW - ago).toISOString(),
  });

  test("counts, streak and top lists per range; repeats are stored once", () => {
    const db = openDb(":memory:");
    const listens = [
      track("Pressure", "Lowtide", HOUR),
      track("Pressure", "Lowtide", 2 * HOUR),
      track("Thermocline", "Lowtide", 3 * HOUR),
      track("Bioluminescence", "Kelp Choir", 26 * HOUR),
      track("Bioluminescence", "Kelp Choir", 50 * HOUR),
      track("Old Song", "Gone Band", 20 * 24 * HOUR),
      track("Older Song", "Gone Band", 200 * 24 * HOUR),
    ];
    expect(saveListens(db, "fiw", listens)).toBe(7);
    expect(saveListens(db, "fiw", listens.slice(0, 2))).toBe(0);
    const m = musicMemory(db, "fiw", NOW);
    expect(m).toMatchObject({ today: 3, week: 5, streak: 3, backfilling: true });
    expect(m?.top.week.artists).toEqual([
      { name: "Lowtide", count: 3 },
      { name: "Kelp Choir", count: 2 },
    ]);
    expect(m?.top.week.tracks[0]).toMatchObject({ song: "Pressure", artist: "Lowtide", count: 2 });
    expect(m?.top.month.artists.map((a) => a.name)).toEqual(["Lowtide", "Kelp Choir", "Gone Band"]);
    expect(m?.top.year.artists.find((a) => a.name === "Gone Band")?.count).toBe(2);
    setMeta(db, backfillKey("fiw"), "done");
    expect(musicMemory(db, "fiw", NOW)?.backfilling).toBe(false);
  });

  test("nothing remembered yet", () => {
    expect(musicMemory(openDb(":memory:"), "fiw", NOW)).toBeUndefined();
  });
});

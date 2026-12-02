import type { DiscordPresence } from "../../shared/feeds.ts";
import { str } from "../../shared/options.ts";
import type { Db } from "../db/index.ts";
import { listWidgets } from "../db/widgets.ts";
import type { Env } from "../env.ts";
import { listensPage, validUser } from "../providers/listenbrainz.ts";
import { DAY_MS } from "./days.ts";
import { recordPresence } from "./discord.ts";
import { getMeta, setMeta } from "./meta.ts";
import { backfillKey, newestListen, oldestListen, pruneListens, saveListens } from "./music.ts";

// Timers that keep the memory going whether or not anyone has the page open:
// a Discord presence sample every 30 s, new listens every minute, and a
// one-time fill of the past year of listens at one request every 2 s.

const DISCORD_EVERY_MS = 30_000;
const LISTENS_EVERY_MS = 60_000;
const BACKFILL_EVERY_MS = 2_000;
const BACKFILL_SPAN_MS = 365 * DAY_MS;
const SNOWFLAKE = /^\d{5,24}$/;
/** Discord activity types worth remembering: playing, listening, watching, competing. */
const KINDS: Record<number, string> = { 0: "playing", 2: "listening", 3: "watching", 5: "competing" };

function warnOnce() {
  let last = "";
  return (what: string, e: unknown) => {
    const msg = `[memory] ${what}: ${(e as Error).message}`;
    if (msg !== last) console.warn(msg);
    last = msg;
  };
}

/** ListenBrainz users to remember: the env default plus every music widget's user. */
function musicUsers(db: Db, env: Env): string[] {
  const users = new Set<string>();
  if (validUser(env.listenbrainz.user)) users.add(env.listenbrainz.user);
  for (const w of listWidgets(db)) {
    const u = w.type === "music" ? str(w.options, "user") : "";
    if (validUser(u)) users.add(u);
  }
  return [...users];
}

export function startRecorders(db: Db, env: Env, f: typeof fetch = fetch): () => void {
  const timers: ReturnType<typeof setInterval>[] = [];
  const warn = warnOnce();

  const user = env.discord.userId;
  if (env.discord.presenceUrl && SNOWFLAKE.test(user)) {
    const url = `${env.discord.presenceUrl.replace(/\/$/, "")}/${user}`;
    const sample = async () => {
      try {
        const res = await f(url, { signal: AbortSignal.timeout(10_000) });
        if (!res.ok) throw new Error(`presence bot answered ${res.status}`);
        const p = (await res.json()) as DiscordPresence;
        recordPresence(
          db,
          user,
          {
            online: p.status !== "offline",
            activities: (p.current_activities ?? [])
              .filter((a) => KINDS[a.type] && a.name)
              .map((a) => ({ name: a.name, kind: KINDS[a.type] as string })),
          },
          Date.now(),
        );
      } catch (e) {
        warn("discord", e);
      }
    };
    void sample();
    timers.push(setInterval(sample, DISCORD_EVERY_MS));
  }

  const poll = async () => {
    for (const u of musicUsers(db, env)) {
      try {
        const newest = newestListen(db, u);
        const query: Record<string, string> = { count: "100" };
        if (newest !== undefined) query.min_ts = String(Math.floor(newest / 1000));
        saveListens(db, u, await listensPage(f, u, query));
      } catch (e) {
        warn(`listens for ${u}`, e);
      }
    }
    pruneListens(db, Date.now());
  };
  void poll();
  timers.push(setInterval(poll, LISTENS_EVERY_MS));

  let busy = false;
  const backfill = async () => {
    if (busy) return;
    const u = musicUsers(db, env).find((x) => getMeta(db, backfillKey(x)) !== "done");
    if (!u) return;
    busy = true;
    try {
      const oldest = oldestListen(db, u) ?? Date.now();
      const page = await listensPage(f, u, { count: "1000", max_ts: String(Math.floor(oldest / 1000)) });
      saveListens(db, u, page);
      if (!page.length || (oldestListen(db, u) ?? Date.now()) < Date.now() - BACKFILL_SPAN_MS)
        setMeta(db, backfillKey(u), "done");
    } catch (e) {
      warn(`backfill for ${u}`, e);
    } finally {
      busy = false;
    }
  };
  timers.push(setInterval(backfill, BACKFILL_EVERY_MS));

  return () => {
    for (const t of timers) clearInterval(t);
  };
}

# v2 memory for Discord and music

Status: done, waiting for Fiw's look review
Updated: 2026-12-02

Goal: the dashboard remembers. Discord: today's timeline, week totals per game or app (with the change from last week), last seen when offline, and streaks. Music: top artists and tracks for week, month and year, listens today and this week, a listening streak, and a longer scrolling recent list.
Where: `server/memory/` (recorders and summaries), `server/db/` (migration), `server/providers/discord.ts`, `server/providers/listenbrainz.ts`, `shared/feeds.ts`, `web/src/widgets/Discord.svelte`, `web/src/widgets/Music.svelte`, `web/src/fronts/base/widgets/`
Check: `scripts/check` (summaries tested on fixed fixtures), the demo board screenshot, and a recorder run against the real ListenBrainz account.
Out: voice channels, friends online, open-in-Discord (Fiw didn't pick them).

## Decisions (Fiw, 2026-12-02)

- Discord: today's timeline, week totals, last seen and streaks. Music: top artists and tracks (week, month, year), today and streak, longer recent list.
- ListenBrainz's own stats answer 204 (not computed) for every account and range on 2026-12-02, so the server keeps its own memory for both: it records Discord sessions and ListenBrainz listens in SQLite.

## Plan

1. Migration: `activity_sessions` (Discord: name, kind, start, end), `listens` (ListenBrainz: listened_at, track, artist, release, art, url), `memory_meta` (last seen, backfill progress).
2. Recorders on a timer, independent of anyone viewing the page: Discord every 30 s from the presence bot (open and close sessions; a gap over 5 min closes them at the last sample); ListenBrainz every minute for new listens, plus a one-time backfill of the last year at one request every 2 s.
3. Summaries (pure functions over rows, tested): Discord today blocks, week totals with last week, streaks, last seen; music counts today and week, streak, top artists and tracks per range.
4. Providers attach the summaries; the widgets draw them. Music gets a recent / top switch with week, month, year.
5. Keep 60 days of Discord sessions and a year of listens.

## Result

- Commits 242473a..b7ceb3c on `v2`. `scripts/check` passes, 94 tests: Discord sessions from samples (the gap rule, blips dropped, last seen), week totals against last week, streaks with the 5-minute rule, music counts, streak and top lists per range, duplicate listens ignored, local-day handling in Europe/Madrid.
- Real data: the recorder ran 20 s against ListenBrainz user Fi3w0 on a temp database: 9,099 listens back to 2026-06-12 (backfill still going), today 2, this week 579, a 106-day streak, top artist this week Раковая выхухоль (103).
- Not verified: the Discord recorder against the real bot (only reachable inside the homelab network); covered by the unit tests.
- Cards: music has a counts line and a recent / top switch with week, month and year; Discord has today's timeline (one colour per app, a marker for now), streak chips and a week / recent switch with change from last week. Colours never clash within a card.
- Also in this round: the Game shelf is taller (10 games by default, up to 25, rows scroll under the banner) and the settings board map is readable (taller rows, sizes, private marked, news titles, brackets on hover).

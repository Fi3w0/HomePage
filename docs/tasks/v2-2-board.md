# v2 board and widgets

Status: done (awaiting Fiw's look review)
Updated: 2026-12-02

Goal: Svelte 5 + Vite frontend that renders the active board on a 12-column grid with every v1 widget (clock and greeting, search with bangs, quicklinks, GitHub, music, Discord, Docker, Minecraft, Twitch, Steam recent and wishlist, news) fed by `/api/live`, plus page tabs to switch boards.
Where: `web/`, `shared/`
Check: `scripts/check`, then a headless Chrome screenshot of the default board matching the v1 layout with no dead space or overlapping badges.
Out: editing (v2-3), fronts other than a neutral base (v2-4).

## Notes

- Desktop only. Layout positions come from the server; no per-device layout.
- Each widget is its own component reading a typed feed; the front decides styling through CSS tokens and per-front widget classes.

## Decisions (Fiw, 2026-12-02)

- Packages: svelte 5, vite, @sveltejs/vite-plugin-svelte, svelte-check (pinned, dev only).
- Demo data: `DEMO=1` makes every provider return fixture data. Off by default, for local dev and screenshots only.
- Board tabs: in the header beside the clock, hidden when there is only one board.
- Look: a shared base stylesheet driven only by token variables, rendered with the active front (Abyssal, Mono palette). Per-front styling is v2-4.

## Plan

1. Provider data types move to `shared/feeds.ts` so server and web share them.
2. `DEMO=1` fixtures in `server/providers/demo.ts`, swapped in by the feed hub.
3. `web/`: Vite config (proxy `/api` to the Bun server, build to `web/dist`), state loader, live SSE store, tokens to CSS variables, grid board with upward compaction (no holes where private widgets are hidden), board tabs, one component per widget in `web/src/widgets/`, styles in `web/src/fronts/base/`.
4. `scripts/check` adds svelte-check and the web build.

## Result

- Commits 668e965..40b0e37 on `v2`.
- `scripts/check` passes: biome, tsc, svelte-check, 54 tests (layout compaction and fill, tokens, search bangs, formatting, demo fixtures, ready event), web build, server bundle.
- Screenshots with `DEMO=1` via `bun scripts/shot.ts` (temp data dir, throwaway local password):
  - signed in: same arrangement as v1 (three primary cards, Minecraft and Docker beside Twitch, game shelf and wishlist beside both news cards); tabs `home | games` beside the clock; badges sit in a flex header and never overlap.
  - visitor: Discord and Docker hidden; Now playing widens across Discord's columns and the left column moves up into Docker's place, so no empty frames.
  - empty second board: tabs strip, empty message, status bar goes live at once.
- `bun run dev` runs the server and Vite together; the proxy carries the live stream.
- Not verified: real feeds (no keys locally, by rule); the look in fronts other than Abyssal (v2-4).

## Notes for later

- Fonts are not bundled: JetBrains Mono and Geist fall back to system fonts unless installed. Ship them with the fronts (v2-4).
- Live now (Fiw, 2026-12-02): live channels are preview tiles (Twitch's thumbnail, refreshed every 5 minutes), offline channels compact rows; the card is 8 rows instead of 11 and the news cards moved up under it.
- Card heights come from the stored layout. With 8 demo containers the Docker card shows space at the bottom; the real homelab list is longer.
- Minecraft keeps its CPU and RAM bars at the bottom of the card, which leaves a gap in the middle at 4 rows. Revisit with the fronts.

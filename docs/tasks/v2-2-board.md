# v2 board and widgets

Status: todo
Updated: 2026-12-02

Goal: Svelte 5 + Vite frontend that renders the active board on a 12-column grid with every v1 widget (clock and greeting, search with bangs, quicklinks, GitHub, music, Discord, Docker, Minecraft, Twitch, Steam recent and wishlist, news) fed by `/api/live`, plus page tabs to switch boards.
Where: `web/`, `shared/`
Check: `scripts/check`, then a headless Chrome screenshot of the default board matching the v1 layout with no dead space or overlapping badges.
Out: editing (v2-3), fronts other than a neutral base (v2-4).

## Notes

- Desktop only. Layout positions come from the server; no per-device layout.
- Each widget is its own component reading a typed feed; the front decides styling through CSS tokens and per-front widget classes.

## Result

-

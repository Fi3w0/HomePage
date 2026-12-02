# v2 tiling, settings link, Steam card

Status: done, waiting for Fiw's look review
Updated: 2026-12-02

Goal: hidden (private, for visitors) and deleted widgets give their space to their neighbours the way a tiling window manager does; a settings link on the board for everyone; the Steam card redone as a hero plus list.
Where: `shared/tile.ts`, `server/routes/state.ts`, `web/src/board/`, `web/src/editor/`, `web/src/settings/`, `web/src/widgets/Steam.svelte`, `web/src/fronts/base/widgets/`
Check: `scripts/check`; screenshots signed in and signed out (Discord and Docker private), a delete in the layout editor, the Steam card.
Out: per-front Steam styling (v2-4).

## Decisions (Fiw, 2026-12-02)

- Signed out, the status bar still shows `settings` (it leads to sign-in); `edit layout` stays signed-in only.
- Tiling: the layout is read as nested rows and columns (guillotine cuts); a hidden or deleted widget's siblings share its space in proportion to their sizes. Layouts that can't be cut that way keep their positions.
- Visitors get positions already tiled by the server, so they still never learn a private widget exists.
- Steam: hero (most played in two weeks, wide art, big numbers) plus compact rows with hours as plain numbers; the bars go.

## Result

- Commits c65464c..4e560ad on `v2`. `scripts/check` passes, 86 tests: 7 for tiling on the real seeded board (row and column sharing, proportions, no overlaps, full board covered, whole column hidden, a pinwheel layout left alone) and one API test showing visitors get tiled positions.
- Headless Chrome on the local `DEMO=1` server: a visitor sees `settings` and Ctrl+, goes to sign-in; deleting Music in the editor makes GitHub and Discord split the row 6/6; undo restores every position.
- Replaced the earlier client-side hole closing (fill, stretch): the server tiles for visitors and the board draws positions as given. `compact` stays for the editor's push-down.
- Steam: banner from Steam's `library_hero.jpg` (wide, no logo text), falling back to `header.jpg`; it grows with a tall card up to a cap and the rows share the rest.

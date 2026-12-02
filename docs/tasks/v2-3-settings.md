# v2 settings app and editors

Status: done, waiting for Fiw's review of the look
Updated: 2026-12-02

Goal: `/settings` app in the Abyssal look (sidebar sections, bracketed glass groups, draft with Save and Undo) covering boards, a drag and resize layout editor on the board itself, per-widget settings generated from each widget's option schema, privacy toggles, search and quicklinks, identity, and login.
Where: `web/src/settings/`, `web/src/editor/`
Check: `scripts/check`, then log in, move and resize a widget, change a Twitch channel list, mark a widget private, and confirm a logged-out browser no longer sees it.
Out: front and theme editing (v2-4).

## Notes

- Abyssal reference: Fi3w0/Abyssal-Shell `settings/docs/design/` (VisualRefinement, Grotto, Colors, AppLook) and `settings/docs/design/SPEC.md` section 3.
- The settings app always uses the Abyssal look, whatever front the board uses.
- Match the real app (Fiw's screenshots, 2026-12-02, Mono theme), not the older SVG mockups:
  - near-black background with faint marine-snow dots, JetBrains Mono everywhere, square corners (theme shape `square`).
  - title bar `abyssal · settings — <page>`; sidebar: account card (`F` avatar, name, `account · <theme>`), `Search settings ^F`, collapsible lowercase halls (overview, look, desktop...) with line icons, active item a bright left edge plus soft fill; footer `fiw · <host>`.
  - page head: breadcrumb `look › colours & theme`, bold 26px title, one-line description, `Restore page defaults…` button top right.
  - groups: hairline panel, white L-brackets at top-left and bottom-right, title in bold uppercase with wide letter spacing followed by a hairline.
  - rows: label left, control right (dropdown with chevron, slider plus number box plus unit, toggle); hairlines between rows.
  - buttons are small outlined rectangles (`Save as…`, `Import…`, `Export…`); chips row `Related` at the bottom of the page; status bar `● Changes saved`, `Undo`, `Redo`, `Ctrl+F Search`.
  - live preview panels beside the controls (panel layout preview, palette preview).

## Decisions (Fiw, 2026-12-02)

- Autosave: every change saves at once (text after a short pause); status bar `● Changes saved`, Undo and Redo step back through the session.
- Layout editor: dragging onto a widget pushes it down, then everything compacts upward (no holes).
- Entry: signed in, the board status bar shows `settings` and `edit layout`; Ctrl+, opens settings, E toggles edit mode. Visitors see nothing; `/settings` sends them to `/login`.
- Font: `@fontsource/jetbrains-mono` (pinned, latin 400 and 700), bundled by Vite.

## Plan

1. Server: create routes accept a client id (so undoing a delete restores the same widget or board).
2. `web/src/editor/`: typed API calls, edit operations (apply locally, request, invert), history with typing coalescing, a reactive session (save queue and status), grid placement with push-down, and the board layout editor (drag, resize, add, remove, privacy).
3. `web/src/settings/`: shell (title bar, sidebar halls with search, page head, status bar), controls, a form generated from each widget's option schema, pages: overview, boards, layout, widgets, widget detail with live preview, search & links, privacy (you and visitor previews), identity, account; `/login`.
4. Board: status bar links and hotkeys, `?edit` opens the editor.
5. Tests: operations, history, grid placement, settings search; screenshots of every page with `DEMO=1`.

## Result

- Commits 86b1321..9e9634f on `v2`.
- `scripts/check` passes: biome, tsc, svelte-check, 73 tests (operations and their inverses, undo with typing merged into one step, push-down placement, settings search, routes, safe login redirect, board reordering, client ids on create), web build, server bundle.
- Checked in headless Chrome against a `DEMO=1` server (temp data dir, throwaway password), all through the UI:
  - signed out `/settings/privacy` goes to `/login?next=…`; a wrong password shows an error; signing in returns to the page.
  - Twitch channels typed in settings save after a pause; marking it private removes it from a logged-out `/api/state`; Undo in the status bar restores both, Cmd+Shift+Z redoes.
  - Cmd+F focuses search; "offline" finds the Twitch option and Enter opens it.
  - adding a board and undoing it; on the board `?edit` moves (drag) and resizes (corner) GitHub, Esc leaves, E toggles, Cmd+, opens settings.
  - visitors get no status bar links and no editor, even with `?edit` or E.
- Screenshots of every page and the editor (not committed) were reviewed for the Abyssal look.
- Chunks: the board loads none of this; the layout editor (6 KB) and settings (47 KB) load on demand.

## Notes for later

- Push-down only closes vertical holes: dragging a widget sideways can leave an empty column beside it (same as gridstack). Revisit if it bothers Fiw.
- Settings reloads the state when its tab gets focus; it does not live-sync with another open settings tab.
- Fontsource ships 400 and 700 only; Abyssal's title weight 800 draws at 700.
- `DEMO=1` still lists real missing keys on the overview (true for the real server, which is the point).
- Columns and row height stay with the fronts (v2-4); the editor reads them from the active front.

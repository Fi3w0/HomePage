# v2 settings app and editors

Status: todo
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

## Result

-

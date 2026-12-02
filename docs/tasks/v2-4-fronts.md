# v2 fronts and theme editor

Status: in progress
Updated: 2026-12-02

Goal: four built-in fronts (Abyssal, Night console, Terminal, Ambient glass), each a token set plus its own widget styling and background layers, and a theme editor that edits colors, fonts, radius, wallpaper and effects and saves custom fronts.
Where: `web/src/fronts/`, `shared/fronts.ts`, settings Look section
Check: `scripts/check`, then screenshots of the default board in all four fronts, and a saved custom front surviving a reload on another browser.
Out: new widgets.

## Notes

- Fiw picks looks: show screenshots of each front before polishing.
- Color model is Abyssal's 13 tokens (crust, base, surface0, surface1, overlay, subtext, text, accent, cyan, rose, warn, danger, success) plus shape (square, round, pill), so Abyssal theme files can be imported. Ship its palettes as presets: Abyssal Tide, Ember Vent, Kelp Forest, Mono, Trench / Violet.
- Theme editor copies Abyssal's Colours & theme page: preset swatch cards, Save as / Import / Export, Generate palette (seed colour, harmony, surface depth, Apply palette as one undoable step), Colour editor (token dropdown, SV square, H/S/V sliders, hex), Contrast group with AA/AAA ratios and Fix low contrast, Shape & surfaces (shape, card opacity, corners), live preview of the board. Editing a built-in creates a copy.

- Everything editable, kept light (Fiw, 2026-12-02): one schema in `shared/tokens.ts` lists every knob (13 colors, fonts, text sizes and scale, weights, letter spacing, spacing and density, gaps, radii, border widths, brackets, opacities, blur, background effects, grid columns, row height, page width). Tokens compile to CSS variables, the editor is generated from the schema, any token can be overridden per widget. Adding a knob is one schema line.

## Decisions (Fiw, 2026-12-02)

- Fonts: bundle Geist and Fraunces (`@fontsource-variable/*`, pinned, latin); browsers only download them when a front uses them.
- Ambient glass without a wallpaper: a slow CSS aurora drawn from the palette (new `bg.style` choice `aurora`); a pasted image URL still wins.
- Terminal goes full TUI: box-drawn panels with the title set into the frame, square, dense, scanlines.
- Theme editor: the full Abyssal colours page this round.

## Abyssal theme files (Fi3w0/Abyssal-Shell `themes/*.json`)

`{ name, backdrop: { top }, shape, mono, glass, glassStrong, radius: { popup, control }, colors: { 13 tokens }, tidewm: { border, inactive, urgent, shadow, shadowInactive, shadowUrgent } }`. Import maps colors to the 13 tokens, `backdrop.top` to `bg.top`, `shape`, `radius.popup` to card corners, `radius.control`, `glass` to card opacity, `mono: true` to the mono interface font. Export writes the same shape, with `tidewm` taken from the imported file or derived from the palette. The repo has no `mono.json`, so Mono stays approximated.

## Plan

1. Fonts; `aurora` background; derived CSS values recomputed on any element carrying tokens (so previews can show another front).
2. Per-front layers in `web/src/fronts/<front>/`: Night console (editorial serif, warm), Terminal (TUI frames), Ambient glass (aurora, blur, fix the greeting overlapping search). Screenshots of all four for Fiw.
3. Server: create routes for fronts take a client id (undo), front edits as undoable operations.
4. `lib/color.ts` (tested): hex and HSV, contrast ratio, fix-contrast, palette generation from a seed (harmony, surface depth), Abyssal file import and export.
5. Settings hall `look`: Fronts & themes (front cards with live previews, presets, Save as, Import, Export), Colours (token dropdown, SV square, H/S/V sliders, hex, generate palette, contrast with Fix), Type & shape, Effects & layout (both generated from `shared/tokens.ts`), and a live board preview (the board in an iframe with `?front=`). Editing a built-in makes a copy first.

## Result

-

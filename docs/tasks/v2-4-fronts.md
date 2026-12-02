# v2 fronts and theme editor

Status: done, waiting for Fiw's look review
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
- Terminal dropped (Fiw didn't like its colours or style); replaced by Lumen, a new bioluminescent front (ink-blue, glowing card edges, sea-glass and pink accents, accent-coloured plankton). Night console stays as it was, checked for overlapping letters.

## Abyssal theme files (Fi3w0/Abyssal-Shell `themes/*.json`)

`{ name, backdrop: { top }, shape, mono, glass, glassStrong, radius: { popup, control }, colors: { 13 tokens }, tidewm: { border, inactive, urgent, shadow, shadowInactive, shadowUrgent } }`. Import maps colors to the 13 tokens, `backdrop.top` to `bg.top`, `shape`, `radius.popup` to card corners, `radius.control`, `glass` to card opacity, `mono: true` to the mono interface font. Export writes the same shape, with `tidewm` taken from the imported file or derived from the palette. The repo has no `mono.json`, so Mono stays approximated.

## Plan

1. Fonts; `aurora` background; derived CSS values recomputed on any element carrying tokens (so previews can show another front).
2. Per-front layers in `web/src/fronts/<front>/`: Night console (editorial serif, warm), Terminal (TUI frames), Ambient glass (aurora, blur, fix the greeting overlapping search). Screenshots of all four for Fiw.
3. Server: create routes for fronts take a client id (undo), front edits as undoable operations.
4. `lib/color.ts` (tested): hex and HSV, contrast ratio, fix-contrast, palette generation from a seed (harmony, surface depth), Abyssal file import and export.
5. Settings hall `look`: Fronts & themes (front cards with live previews, presets, Save as, Import, Export), Colours (token dropdown, SV square, H/S/V sliders, hex, generate palette, contrast with Fix), Type & shape, Effects & layout (both generated from `shared/tokens.ts`), and a live board preview (the board in an iframe with `?front=`). Editing a built-in makes a copy first.

## Result

- Commits 1aa99b2..d22b267 on `v2`. `scripts/check` passes, 101 tests: hex and HSV round-trip, WCAG ratios, fix-contrast (reaches the target, keeps the hue, both directions), generated palettes complete and readable for every harmony and depth, Abyssal import (every field, clear errors) and export round-trip, front operations inverted and ids on create.
- Fronts: Abyssal, Night console (real Fraunces now), Lumen, Ambient glass (aurora until a wallpaper is set). Clock text is capped by its widget's height (container units); measured in all four fronts: nothing spills past the widget, no clipped descenders, 14 px clear above search.
- Theme editor (settings > look): Fronts & themes (cards painted in each front's own tokens, palettes, Save as, Import and Export of Abyssal files), Colours (list, SV square, H/S/V, hex, generate palette, contrast with Fix), Type & shape and Effects & layout generated from `shared/tokens.ts`, a reset per token and Restore page defaults, and the live board beside every page.
- Headless Chrome: changing a colour on built-in Abyssal saved "Abyssal custom" and switched to it; undo removed it and went back to Abyssal; redo restored it; a palette applied to the copy; a second, signed-out browser loaded the saved theme.
- Not done: Mono's exact colours (no `mono.json` in Fi3w0/Abyssal-Shell; import your file to replace the approximation).

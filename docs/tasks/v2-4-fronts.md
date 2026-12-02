# v2 fronts and theme editor

Status: todo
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

## Result

-

# Themes

The board's look is a **front**: a base style plus a set of values called tokens. Everything you can change about the look, from colours to the grid, is a token, defined once in `shared/tokens.ts`. The theme editor in the settings app is generated from that list.

The settings app itself always uses the Abyssal look, whatever front the board wears.

## Fronts

Four fronts come built in (`shared/fronts.ts`):

| Front | Base | Look |
| --- | --- | --- |
| Abyssal | `abyssal` | Near-black and mono: JetBrains Mono everywhere, square corners, hairline borders, white corner brackets, marine snow and light shafts. The default. |
| Night console | `night` | Warm copper palette, serif display font (Fraunces), film grain. |
| Lumen | `lumen` | Ink-blue dark with glowing card edges, sea-glass and pink accents, drifting plankton. |
| Ambient glass | `ambient` | Frosted glass cards with large rounded corners, a big light clock and a drifting aurora. Set a wallpaper and the glass sits on top of it. |

The base decides the markup styling and the background layers. The tokens decide everything else, so two fronts on the same base can look very different.

Pick a front in Settings, Fronts & themes. Built-in fronts never change: the first edit you make to one saves your own copy and switches to it. Your copies can be renamed and deleted.

## Palettes

Seven palettes from Abyssal Shell's theme set are built in: Abyssal Tide, Ember Vent, Kelp Forest, Mono, Trench / Violet, Lumen and Copper Night. Applying one sets the current front's colours and corner shape in one step.

## Tokens

Tokens come in seven groups. Each group has a page in the settings app, with a live preview of the board beside it.

### Colours (Settings, Colours)

Thirteen colours, the same names Abyssal Shell themes use, so its theme files import as they are:

`crust` (deepest background), `base` (page background), `surface0` (cards), `surface1` (raised controls), `overlay` (borders), `subtext` (hints), `text`, `accent`, `cyan`, `rose`, `warn`, `danger`, `success`.

The Colours page also has:

- **Generate palette**: pick a seed colour, a harmony (analogous, complementary, triadic or monochrome) and how much of the seed's hue the backgrounds take, then apply all colours at once.
- **Contrast**: checks every text and background pair the board uses against WCAG (4.5:1 for body text, 3:1 for the rest). **Fix low contrast** lightens or darkens only the failing colours, keeping their hue.

### Type and shape (Settings, Type & shape)

| Group | Tokens |
| --- | --- |
| Type | interface, display and mono fonts; base text size; heading scale; body and title weight; label letter spacing and case (upper, lower, none); clock size |
| Spacing | density, gap between widgets, widget padding, page margin |
| Shape | shape (square, round, pill), card and control corners, border width, corner brackets and their size |
| Surfaces | card opacity and blur, hairline strength, shadow, glow |

### Effects and layout (Settings, Effects & layout)

The background:

| Token | Values |
| --- | --- |
| Background (`bg.style`) | `gradient` (base colour with a glow from the top), `solid`, `aurora` (slow coloured light drawn from the accent, cyan and rose), `wallpaper` |
| Gradient top | the colour of the glow at the top |
| Wallpaper URL | an image address starting with `https://`, or a path on the same site |
| Wallpaper dim | 0 to 1 |
| Wallpaper blur | 0 to 80 px |

Effect layers, each a strength from 0 (off) to 1:

| Effect | What it is |
| --- | --- |
| Marine snow | slow drifting particles |
| Light shafts | soft diagonal bands of light over the page |
| Film grain | noise over the page |
| Scanlines | thin horizontal lines |
| Motion | speed of every animation: aurora, snow, loading shimmer and transitions. Lower is slower; at 0 they all but stop. |

Animations also stop when the system asks for reduced motion.

The grid:

| Token | Range |
| --- | --- |
| Grid columns | 4 to 24 |
| Row height | 16 to 160 px |
| Page width | 640 to 3200 px |

On your own themes, each of these pages has a Restore button that sets its tokens back to the base's values.

## Your themes and Abyssal Shell

In Settings, Fronts & themes, under Your themes:

- **Save as** makes a new theme from the current one, which you can then change as you like.
- **Import** reads an Abyssal Shell theme file (`themes/*.json` from the Abyssal Shell project): colours, shape, corners and glass.
- **Export** downloads the current theme as an Abyssal Shell theme file, TideWM colours included, so the desktop and the dashboard can match.

Every change in the theme editor saves at once and can be undone with Ctrl+Z.

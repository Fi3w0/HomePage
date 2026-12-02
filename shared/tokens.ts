// Every visual knob of the homepage, defined once.
// Fronts and per-widget overrides store sparse maps of these keys; the web app
// turns them into CSS variables and the settings app builds its editor from here.

export type TokenValue = string | number | boolean;

interface Base {
  key: string;
  group: TokenGroup;
  label: string;
  hint?: string;
}

export type TokenDef =
  | (Base & { kind: "color" })
  | (Base & { kind: "number"; min: number; max: number; step: number; unit?: string })
  | (Base & { kind: "font" })
  | (Base & { kind: "text"; maxLength: number })
  | (Base & { kind: "select"; choices: readonly string[] })
  | (Base & { kind: "toggle" });

export const TOKEN_GROUPS = ["colors", "type", "space", "shape", "surface", "effects", "layout"] as const;
export type TokenGroup = (typeof TOKEN_GROUPS)[number];

const color = (key: string, label: string, hint?: string): TokenDef => ({
  key,
  group: "colors",
  label,
  kind: "color",
  hint,
});

const num = (
  key: string,
  group: TokenGroup,
  label: string,
  min: number,
  max: number,
  step: number,
  unit?: string,
): TokenDef => ({ key, group, label, kind: "number", min, max, step, unit });

export const TOKENS: readonly TokenDef[] = [
  // The 13 Abyssal palette tokens, so Abyssal theme files import as-is.
  color("crust", "Crust", "deepest background"),
  color("base", "Base", "page background"),
  color("surface0", "Surface 0", "cards"),
  color("surface1", "Surface 1", "raised controls"),
  color("overlay", "Overlay", "borders and idle marks"),
  color("subtext", "Subtext", "hints and secondary text"),
  color("text", "Text"),
  color("accent", "Accent", "buttons, focus and glow"),
  color("cyan", "Cyan", "second accent"),
  color("rose", "Rose", "third accent"),
  color("warn", "Warn"),
  color("danger", "Danger", "errors and live badges"),
  color("success", "Success", "online and running"),

  { key: "font.ui", group: "type", label: "Interface font", kind: "font" },
  { key: "font.display", group: "type", label: "Display font", kind: "font", hint: "greeting and clock" },
  { key: "font.mono", group: "type", label: "Mono font", kind: "font" },
  num("text.size", "type", "Base text size", 9, 24, 1, "px"),
  num("text.scale", "type", "Heading scale", 1, 1.8, 0.05),
  num("weight.body", "type", "Body weight", 300, 700, 100),
  num("weight.title", "type", "Title weight", 300, 900, 100),
  num("tracking.label", "type", "Label letter spacing", 0, 0.4, 0.01, "em"),
  {
    key: "case.label",
    group: "type",
    label: "Label case",
    kind: "select",
    choices: ["upper", "lower", "none"],
  },
  num("clock.size", "type", "Clock size", 24, 200, 2, "px"),

  num("density", "space", "Density", 0.6, 1.6, 0.05),
  num("gap", "space", "Gap between widgets", 0, 48, 1, "px"),
  num("pad", "space", "Widget padding", 0, 48, 1, "px"),
  num("page.pad", "space", "Page margin", 0, 160, 2, "px"),

  { key: "shape", group: "shape", label: "Shape", kind: "select", choices: ["square", "round", "pill"] },
  num("radius.card", "shape", "Card corners", 0, 40, 1, "px"),
  num("radius.control", "shape", "Control corners", 0, 24, 1, "px"),
  num("border.width", "shape", "Border width", 0, 4, 1, "px"),
  { key: "brackets", group: "shape", label: "Corner brackets", kind: "toggle" },
  num("bracket.size", "shape", "Bracket size", 4, 32, 1, "px"),

  num("card.opacity", "surface", "Card opacity", 0, 1, 0.01),
  num("card.blur", "surface", "Card blur", 0, 40, 1, "px"),
  num("hairline", "surface", "Hairline strength", 0, 0.4, 0.01),
  num("shadow", "surface", "Shadow strength", 0, 1, 0.05),
  num("glow", "surface", "Glow strength", 0, 1, 0.05),

  {
    key: "bg.style",
    group: "effects",
    label: "Background",
    kind: "select",
    choices: ["gradient", "solid", "aurora", "wallpaper"],
  },
  { key: "bg.top", group: "effects", label: "Gradient top", kind: "color" },
  { key: "bg.wallpaper", group: "effects", label: "Wallpaper URL", kind: "text", maxLength: 2000 },
  num("bg.dim", "effects", "Wallpaper dim", 0, 1, 0.01),
  num("bg.blur", "effects", "Wallpaper blur", 0, 80, 1, "px"),
  num("fx.snow", "effects", "Marine snow", 0, 1, 0.05),
  num("fx.shafts", "effects", "Light shafts", 0, 1, 0.05),
  num("fx.grain", "effects", "Film grain", 0, 1, 0.05),
  num("fx.scanlines", "effects", "Scanlines", 0, 1, 0.05),
  num("motion", "effects", "Motion", 0, 1, 0.05),

  num("grid.columns", "layout", "Grid columns", 4, 24, 1),
  num("grid.row", "layout", "Row height", 16, 160, 2, "px"),
  num("page.width", "layout", "Page width", 640, 3200, 10, "px"),
];

export type TokenMap = Record<string, TokenValue>;

export const TOKEN_BY_KEY: ReadonlyMap<string, TokenDef> = new Map(TOKENS.map((t) => [t.key, t]));

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
// Font stacks end up inside a CSS custom property: keep out anything that could close it.
const FONT = /^[\w\s"',.-]{1,200}$/;
const SAFE_URL = /^(?:https:\/\/|\/)[^\s"'()<>\\]{0,1999}$/;

/** Returns the value cleaned for this token, or undefined when it is not valid. */
export function cleanToken(def: TokenDef, value: unknown): TokenValue | undefined {
  switch (def.kind) {
    case "color":
      return typeof value === "string" && HEX.test(value) ? value.toLowerCase() : undefined;
    case "number": {
      const n = typeof value === "number" ? value : Number.NaN;
      if (!Number.isFinite(n)) return undefined;
      return Math.min(def.max, Math.max(def.min, n));
    }
    case "font":
      return typeof value === "string" && FONT.test(value) ? value.trim() : undefined;
    case "text":
      if (typeof value !== "string") return undefined;
      if (value === "") return "";
      return def.key === "bg.wallpaper" && !SAFE_URL.test(value) ? undefined : value.slice(0, def.maxLength);
    case "select":
      return typeof value === "string" && def.choices.includes(value) ? value : undefined;
    case "toggle":
      return typeof value === "boolean" ? value : undefined;
  }
}

/** Keeps only known keys with valid values. Unknown or invalid entries are dropped. */
export function cleanTokens(input: unknown): TokenMap {
  const out: TokenMap = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const [key, value] of Object.entries(input)) {
    const def = TOKEN_BY_KEY.get(key);
    if (!def) continue;
    const clean = cleanToken(def, value);
    if (clean !== undefined) out[key] = clean;
  }
  return out;
}

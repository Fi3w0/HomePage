import type { TokenMap } from "./tokens.ts";

// A front is a skin: a base (which decides widget markup styling and background
// layers) plus token values. Built-in fronts live here; custom fronts are stored
// on the server as sparse token maps on top of a base.

export const FRONT_BASES = ["abyssal", "night", "lumen", "ambient"] as const;
export type FrontBase = (typeof FRONT_BASES)[number];

export interface Front {
  id: string;
  name: string;
  base: FrontBase;
  tokens: TokenMap;
  builtin?: boolean;
}

export type Palette = Record<
  | "crust"
  | "base"
  | "surface0"
  | "surface1"
  | "overlay"
  | "subtext"
  | "text"
  | "accent"
  | "cyan"
  | "rose"
  | "warn"
  | "danger"
  | "success"
  | "bg.top",
  string
> & { shape: "square" | "round" | "pill" };

// Shipped Abyssal Shell themes (themes/*.json in Fi3w0/Abyssal-Shell). Mono is
// approximated from a screenshot; importing the real file replaces it.
export const PALETTES: Record<string, { name: string; colors: Palette }> = {
  "abyssal-tide": {
    name: "Abyssal Tide",
    colors: {
      crust: "#080b17",
      base: "#0c1020",
      surface0: "#161b2e",
      surface1: "#212841",
      overlay: "#525c7e",
      subtext: "#9aa3c4",
      text: "#dde3f6",
      accent: "#a98bff",
      cyan: "#7fd6e6",
      rose: "#f28fb0",
      warn: "#f5c27a",
      danger: "#ff7a95",
      success: "#8be0b0",
      "bg.top": "#16305a",
      shape: "pill",
    },
  },
  "ember-vent": {
    name: "Ember Vent",
    colors: {
      crust: "#120a0a",
      base: "#1a0f0f",
      surface0: "#2a1916",
      surface1: "#36211c",
      overlay: "#80625a",
      subtext: "#d1b3a8",
      text: "#f6e7e1",
      accent: "#ff9e6b",
      cyan: "#f5c27a",
      rose: "#ff7a95",
      warn: "#f5c27a",
      danger: "#ff6b6b",
      success: "#a8d98b",
      "bg.top": "#3f1d14",
      shape: "pill",
    },
  },
  "kelp-forest": {
    name: "Kelp Forest",
    colors: {
      crust: "#06110f",
      base: "#0a1916",
      surface0: "#12261f",
      surface1: "#1b342b",
      overlay: "#4f7466",
      subtext: "#9cc2b2",
      text: "#ddf2e8",
      accent: "#6fe0b4",
      cyan: "#7fd6e6",
      rose: "#f2b38f",
      warn: "#f5c27a",
      danger: "#ff7a95",
      success: "#8be0b0",
      "bg.top": "#14423a",
      shape: "pill",
    },
  },
  mono: {
    name: "Mono",
    colors: {
      crust: "#000000",
      base: "#070707",
      surface0: "#101010",
      surface1: "#1a1a1a",
      overlay: "#4a4a4a",
      subtext: "#a3a3a3",
      text: "#f0f0f0",
      accent: "#ffffff",
      cyan: "#93b8b4",
      rose: "#c98d8d",
      warn: "#e3c38c",
      danger: "#e58a8a",
      success: "#8cc7a1",
      "bg.top": "#141414",
      shape: "square",
    },
  },
  "trench-violet": {
    name: "Trench / Violet",
    colors: {
      crust: "#0e0917",
      base: "#1b1328",
      surface0: "#291c3b",
      surface1: "#342447",
      overlay: "#a18bb5",
      subtext: "#c3b2d2",
      text: "#f1eaf7",
      accent: "#c5a5ef",
      cyan: "#94dbd7",
      rose: "#eea2c5",
      warn: "#f5c27a",
      danger: "#ff7a95",
      success: "#8be0b0",
      "bg.top": "#35245a",
      shape: "square",
    },
  },
  lumen: {
    name: "Lumen",
    colors: {
      crust: "#03050b",
      base: "#060a14",
      surface0: "#0c1221",
      surface1: "#131b2f",
      overlay: "#3a4767",
      subtext: "#8d9bc2",
      text: "#e4ebff",
      accent: "#4ff0d2",
      cyan: "#6cb6ff",
      rose: "#ff63c3",
      warn: "#ffd166",
      danger: "#ff5674",
      success: "#5dffa2",
      "bg.top": "#0a2836",
      shape: "round",
    },
  },
  copper: {
    name: "Copper Night",
    colors: {
      crust: "#070605",
      base: "#0a0908",
      surface0: "#1c1917",
      surface1: "#24201c",
      overlay: "#57524b",
      subtext: "#b8aea0",
      text: "#ece5d5",
      accent: "#d97706",
      cyan: "#f59e0b",
      rose: "#fb923c",
      warn: "#f5c27a",
      danger: "#ef4444",
      success: "#84cc16",
      "bg.top": "#2a1806",
      shape: "round",
    },
  },
};

export function paletteTokens(id: string): TokenMap {
  const p = PALETTES[id];
  if (!p) return {};
  return { ...p.colors };
}

// Values every base starts from; each base then changes what makes it itself.
const COMMON: TokenMap = {
  "font.ui": '"Geist Variable", "Geist", "Inter", ui-sans-serif, system-ui, sans-serif',
  "font.display": '"Geist Variable", "Geist", "Inter", ui-sans-serif, system-ui, sans-serif',
  "font.mono": '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace',
  "text.size": 13,
  "text.scale": 1.25,
  "weight.body": 400,
  "weight.title": 700,
  "tracking.label": 0.14,
  "case.label": "upper",
  "clock.size": 64,
  density: 1,
  gap: 14,
  pad: 18,
  "page.pad": 48,
  "radius.card": 12,
  "radius.control": 8,
  "border.width": 1,
  brackets: false,
  "bracket.size": 12,
  "card.opacity": 0.88,
  "card.blur": 0,
  hairline: 0.09,
  shadow: 0.4,
  glow: 0.3,
  "bg.style": "gradient",
  "bg.wallpaper": "",
  "bg.dim": 0.55,
  "bg.blur": 24,
  "fx.snow": 0,
  "fx.shafts": 0,
  "fx.grain": 0,
  "fx.scanlines": 0,
  motion: 1,
  "grid.columns": 12,
  "grid.row": 56,
  "page.width": 1500,
};

const MONO = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace';

export const BASE_DEFAULTS: Record<FrontBase, TokenMap> = {
  abyssal: {
    ...COMMON,
    ...paletteTokens("mono"),
    "font.ui": MONO,
    "font.display": MONO,
    "weight.title": 800,
    "tracking.label": 0.18,
    "radius.card": 0,
    "radius.control": 0,
    brackets: true,
    "card.opacity": 0.5,
    hairline: 0.12,
    shadow: 0,
    glow: 0.15,
    "fx.snow": 0.8,
    "fx.shafts": 0.6,
  },
  night: {
    ...COMMON,
    ...paletteTokens("copper"),
    "font.display": '"Fraunces Variable", "Fraunces", ui-serif, Georgia, serif',
    "fx.grain": 0.35,
  },
  // Bioluminescent: ink-blue dark, cards with a faint glowing edge, neon
  // sea-glass and pink accents, drifting plankton.
  lumen: {
    ...COMMON,
    ...paletteTokens("lumen"),
    "font.display": '"Geist Variable", "Geist", "Inter", ui-sans-serif, system-ui, sans-serif',
    "weight.title": 600,
    "tracking.label": 0.12,
    "radius.card": 14,
    "radius.control": 10,
    "card.opacity": 0.62,
    "card.blur": 6,
    hairline: 0.08,
    shadow: 0.7,
    glow: 0.9,
    "fx.snow": 0.45,
  },
  ambient: {
    ...COMMON,
    ...paletteTokens("abyssal-tide"),
    "font.display": '"Geist Variable", "Geist", "Inter", ui-sans-serif, system-ui, sans-serif',
    "weight.title": 300,
    "case.label": "none",
    "tracking.label": 0.02,
    "clock.size": 128,
    "radius.card": 22,
    "radius.control": 14,
    "card.opacity": 0.35,
    "card.blur": 18,
    hairline: 0.14,
    // Aurora until a wallpaper is set; choosing "wallpaper" then shows the image.
    "bg.style": "aurora",
    "bg.dim": 0.35,
    "bg.blur": 0,
  },
};

export const BUILTIN_FRONTS: readonly Front[] = [
  { id: "abyssal", name: "Abyssal", base: "abyssal", tokens: {}, builtin: true },
  { id: "night", name: "Night console", base: "night", tokens: {}, builtin: true },
  { id: "lumen", name: "Lumen", base: "lumen", tokens: {}, builtin: true },
  { id: "ambient", name: "Ambient glass", base: "ambient", tokens: {}, builtin: true },
];

export function isFrontBase(value: unknown): value is FrontBase {
  return typeof value === "string" && (FRONT_BASES as readonly string[]).includes(value);
}

/** Full token map for a front: its base defaults with the front's own values on top. */
export function resolveFront(front: Pick<Front, "base" | "tokens">): TokenMap {
  return { ...BASE_DEFAULTS[front.base], ...front.tokens };
}

/** Grid columns of the active front: the width every board is laid out in. */
export function gridColumns(fronts: readonly Front[], active: string): number {
  const front = fronts.find((f) => f.id === active);
  const v = front ? resolveFront(front)["grid.columns"] : undefined;
  return typeof v === "number" ? v : 12;
}

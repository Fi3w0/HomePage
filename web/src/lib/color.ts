// Colour maths for the theme editor: hex and HSV for the picker, WCAG contrast,
// lifting a colour until it reads, generating a whole palette from one seed,
// and Abyssal Shell theme files in and out.

export interface Rgb {
  r: number;
  g: number;
  b: number;
}
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** "#abc", "#aabbcc" or "#aabbccdd" (alpha ignored); null when not a colour. */
export function parseHex(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3,8})$/i.exec(hex.trim());
  if (!m?.[1] || ![3, 4, 6, 8].includes(m[1].length)) return null;
  let s = m[1];
  if (s.length <= 4) s = [...s].map((c) => c + c).join("");
  return {
    r: Number.parseInt(s.slice(0, 2), 16),
    g: Number.parseInt(s.slice(2, 4), 16),
    b: Number.parseInt(s.slice(4, 6), 16),
  };
}

export const toHex = ({ r, g, b }: Rgb) =>
  `#${[r, g, b]
    .map((c) =>
      Math.round(clamp(c, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

export function rgbToHsv({ r, g, b }: Rgb): Hsv {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  let h = 0;
  if (d) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
}

export function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return { r: f(5), g: f(3), b: f(1) };
}

const hslToHex = (h: number, s: number, l: number) => {
  const v = l + s * Math.min(l, 1 - l);
  return toHex(hsvToRgb({ h: ((h % 360) + 360) % 360, s: v ? 2 * (1 - l / v) : 0, v }));
};

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { h, s, v } = rgbToHsv(parseHex(hex) ?? { r: 0, g: 0, b: 0 });
  const l = v * (1 - s / 2);
  return { h, s: l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l), l };
}

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const c = parseHex(hex) ?? { r: 0, g: 0, b: 0 };
  const lin = (x: number) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/**
 * The colour moved in lightness (keeping its hue) just far enough to reach the
 * target ratio against the background; away from the background's lightness.
 */
export function fixContrast(fg: string, bg: string, target = 4.5): string {
  if (contrast(fg, bg) >= target) return fg.toLowerCase();
  const { h, s, l } = hexToHsl(fg);
  const lighter = luminance(bg) < 0.18;
  for (let step = 1; step <= 100; step++) {
    const next = hslToHex(h, s, clamp(lighter ? l + step / 100 : l - step / 100));
    if (contrast(next, bg) >= target) return next;
  }
  return lighter ? "#ffffff" : "#000000";
}

export type Harmony = "analogous" | "complementary" | "triadic" | "monochrome";
export const HARMONIES: readonly Harmony[] = ["analogous", "complementary", "triadic", "monochrome"];

/**
 * A full dark palette from one seed colour: surfaces tinted with its hue (depth
 * 0 is nearly neutral, 1 strongly tinted), the seed as accent, cyan and rose
 * from the harmony, and status colours nudged toward the seed.
 */
export function generatePalette(seed: string, harmony: Harmony, depth: number): Record<string, string> {
  const { h, s } = hexToHsl(seed);
  const tint = clamp(depth) * 0.45;
  const [h2, h3] = (
    {
      analogous: [h + 35, h - 35],
      complementary: [h + 180, h + 150],
      triadic: [h + 120, h + 240],
      monochrome: [h, h],
    } as Record<Harmony, [number, number]>
  )[harmony];
  const sat = clamp(Math.max(s, 0.55), 0.55, 0.9);
  return {
    crust: hslToHex(h, tint, 0.035),
    base: hslToHex(h, tint, 0.06),
    surface0: hslToHex(h, tint * 0.9, 0.11),
    surface1: hslToHex(h, tint * 0.85, 0.16),
    overlay: hslToHex(h, tint * 0.6 + 0.1, 0.42),
    subtext: hslToHex(h, tint * 0.4 + 0.1, 0.72),
    text: hslToHex(h, tint * 0.3 + 0.1, 0.92),
    accent: hslToHex(h, sat, 0.72),
    cyan: hslToHex(
      h2,
      harmony === "monochrome" ? sat * 0.5 : sat * 0.8,
      harmony === "monochrome" ? 0.82 : 0.7,
    ),
    rose: hslToHex(
      h3,
      harmony === "monochrome" ? sat * 0.35 : sat * 0.8,
      harmony === "monochrome" ? 0.6 : 0.74,
    ),
    warn: hslToHex(40 + (h - 40) * 0.05, 0.85, 0.72),
    danger: hslToHex(352 + ((h - 352) % 360) * 0.03, 0.85, 0.7),
    success: hslToHex(145 + (h - 145) * 0.05, 0.6, 0.7),
    "bg.top": hslToHex(h, Math.min(0.6, sat), 0.18),
  };
}

/** Foreground and background pairs the board relies on, for the contrast check. */
export const CONTRAST_PAIRS: readonly { fg: string; bg: string; label: string }[] = [
  { fg: "text", bg: "base", label: "Text on page" },
  { fg: "text", bg: "surface0", label: "Text on cards" },
  { fg: "subtext", bg: "surface0", label: "Hints on cards" },
  { fg: "accent", bg: "surface0", label: "Accent on cards" },
  { fg: "overlay", bg: "base", label: "Borders on page" },
  { fg: "danger", bg: "surface0", label: "Errors on cards" },
  { fg: "success", bg: "surface0", label: "Online on cards" },
];

/** What each pair should reach: body text AA (4.5), the rest large-text AA (3). */
export const targetFor = (fg: string) => (fg === "text" || fg === "subtext" ? 4.5 : 3);

// Abyssal Shell theme files (Fi3w0/Abyssal-Shell themes/*.json).
export const ABYSSAL_COLORS = [
  "crust",
  "base",
  "surface0",
  "surface1",
  "overlay",
  "subtext",
  "text",
  "accent",
  "cyan",
  "rose",
  "warn",
  "danger",
  "success",
] as const;

const MONO_FONT = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace';

/** Tokens from an Abyssal theme file, or an error message saying what's wrong. */
export function importAbyssal(
  text: string,
): { name: string; tokens: Record<string, string | number>; tidewm?: unknown } | string {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return "not a JSON file";
  }
  const colors = data.colors as Record<string, unknown> | undefined;
  if (!colors || typeof colors !== "object") return "no colors in this file";
  const tokens: Record<string, string | number> = {};
  for (const key of ABYSSAL_COLORS) {
    const v = colors[key];
    if (typeof v !== "string" || !parseHex(v)) return `colour "${key}" is missing or not a hex colour`;
    tokens[key] = toHex(parseHex(v) as Rgb);
  }
  const top = (data.backdrop as { top?: unknown } | undefined)?.top;
  if (typeof top === "string" && parseHex(top)) tokens["bg.top"] = toHex(parseHex(top) as Rgb);
  if (data.shape === "square" || data.shape === "round" || data.shape === "pill") tokens.shape = data.shape;
  const radius = data.radius as { popup?: unknown; control?: unknown } | undefined;
  if (typeof radius?.popup === "number") tokens["radius.card"] = radius.popup;
  if (typeof radius?.control === "number") tokens["radius.control"] = radius.control;
  if (typeof data.glass === "number") tokens["card.opacity"] = clamp(data.glass);
  if (data.mono === true) tokens["font.ui"] = MONO_FONT;
  return {
    name:
      typeof data.name === "string" && data.name.trim() ? data.name.trim().slice(0, 40) : "Imported theme",
    tokens,
    tidewm: data.tidewm,
  };
}

const alpha = (hex: string, a: string) => `${toHex(parseHex(hex) ?? { r: 0, g: 0, b: 0 })}${a}`;

/** An Abyssal theme file for a front's resolved tokens. TideWM colours come from the palette. */
export function exportAbyssal(name: string, t: Record<string, unknown>): Record<string, unknown> {
  const c = (k: string) => (typeof t[k] === "string" ? (t[k] as string) : "#000000");
  const colors: Record<string, string> = {};
  for (const key of ABYSSAL_COLORS) colors[key] = c(key);
  return {
    name,
    backdrop: { top: c("bg.top") },
    shape: t.shape ?? "round",
    mono: typeof t["font.ui"] === "string" && /mono/i.test(t["font.ui"] as string),
    glass: typeof t["card.opacity"] === "number" ? t["card.opacity"] : 0.72,
    glassStrong: 0.88,
    radius: {
      popup: typeof t["radius.card"] === "number" ? t["radius.card"] : 16,
      control: typeof t["radius.control"] === "number" ? t["radius.control"] : 10,
    },
    colors,
    tidewm: {
      border: [alpha(c("accent"), "ff"), alpha(c("cyan"), "ff")],
      inactive: [alpha(c("surface1"), "b0"), alpha(c("surface0"), "b0")],
      urgent: [alpha(c("rose"), "ff"), alpha(c("danger"), "ff")],
      shadow: alpha(c("accent"), "40"),
      shadowInactive: alpha(c("crust"), "70"),
      shadowUrgent: alpha(c("rose"), "80"),
    },
  };
}

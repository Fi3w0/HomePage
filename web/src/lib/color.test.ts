import { describe, expect, test } from "bun:test";
import { PALETTES } from "../../../shared/fronts.ts";
import {
  ABYSSAL_COLORS,
  contrast,
  exportAbyssal,
  fixContrast,
  generatePalette,
  HARMONIES,
  hsvToRgb,
  importAbyssal,
  parseHex,
  rgbToHsv,
  toHex,
} from "./color.ts";

describe("colour", () => {
  test("hex and HSV round-trip", () => {
    for (const hex of ["#a98bff", "#000000", "#ffffff", "#7fd6e6", "#ff7a95"]) {
      expect(toHex(hsvToRgb(rgbToHsv(parseHex(hex) as never)))).toBe(hex);
    }
    expect(parseHex("#abc")).toEqual({ r: 170, g: 187, b: 204 });
    expect(parseHex("#a98bffb0")).toEqual({ r: 169, g: 139, b: 255 });
    expect(parseHex("nope")).toBeNull();
  });

  test("contrast ratios match WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  test("fixing contrast moves just far enough, keeping the hue", () => {
    const fixed = fixContrast("#3a3160", "#0c1020", 4.5);
    expect(contrast(fixed, "#0c1020")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(fixed, "#0c1020")).toBeLessThan(5.2);
    expect(
      Math.abs(rgbToHsv(parseHex(fixed) as never).h - rgbToHsv(parseHex("#3a3160") as never).h),
    ).toBeLessThan(8);
    expect(fixContrast("#ffffff", "#000000")).toBe("#ffffff");
    // Light background: the colour goes darker.
    expect(contrast(fixContrast("#cccccc", "#ffffff"), "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  test("generated palettes are complete and readable", () => {
    for (const h of HARMONIES)
      for (const depth of [0, 0.5, 1]) {
        const p = generatePalette("#a98bff", h, depth);
        for (const key of [...ABYSSAL_COLORS, "bg.top"]) expect(parseHex(p[key] as string)).not.toBeNull();
        expect(contrast(p.text as string, p.base as string)).toBeGreaterThanOrEqual(7);
        expect(contrast(p.subtext as string, p.surface0 as string)).toBeGreaterThanOrEqual(4.5);
      }
  });
});

describe("abyssal theme files", () => {
  const tide = JSON.stringify({
    name: "Abyssal Tide",
    backdrop: { top: "#16305a" },
    shape: "pill",
    mono: true,
    glass: 0.72,
    radius: { popup: 22, control: 16 },
    colors: PALETTES["abyssal-tide"]?.colors,
    tidewm: { border: ["#a98bffff", "#7fd6e6ff"] },
  });

  test("import maps every field", () => {
    const t = importAbyssal(tide);
    expect(typeof t).toBe("object");
    if (typeof t === "string") return;
    expect(t.name).toBe("Abyssal Tide");
    expect(t.tokens).toMatchObject({
      accent: "#a98bff",
      "bg.top": "#16305a",
      shape: "pill",
      "radius.card": 22,
      "radius.control": 16,
      "card.opacity": 0.72,
    });
    expect(String(t.tokens["font.ui"])).toContain("JetBrains Mono");
  });

  test("import says what's wrong", () => {
    expect(importAbyssal("{")).toBe("not a JSON file");
    expect(importAbyssal("{}")).toBe("no colors in this file");
    expect(importAbyssal(JSON.stringify({ colors: { crust: "#000" } }))).toBe(
      'colour "base" is missing or not a hex colour',
    );
  });

  test("export then import gives the same palette", () => {
    const t = importAbyssal(tide);
    if (typeof t === "string") throw new Error(t);
    const back = importAbyssal(JSON.stringify(exportAbyssal(t.name, t.tokens)));
    if (typeof back === "string") throw new Error(back);
    expect(back.tokens).toEqual(t.tokens);
  });
});

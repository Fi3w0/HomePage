import { describe, expect, test } from "bun:test";
import { BASE_DEFAULTS, FRONT_BASES, resolveFront } from "./fronts.ts";
import { cleanTokens, TOKEN_BY_KEY, TOKENS } from "./tokens.ts";
import { cleanOptions, defaultOptions, WIDGET_BY_TYPE, WIDGET_TYPES } from "./widgets.ts";

describe("tokens", () => {
  test("keys are unique", () => {
    expect(TOKEN_BY_KEY.size).toBe(TOKENS.length);
  });

  test("every base defines every token with a valid value", () => {
    for (const base of FRONT_BASES) {
      const map = BASE_DEFAULTS[base];
      for (const t of TOKENS)
        expect({ base, key: t.key, ok: t.key in map }).toEqual({ base, key: t.key, ok: true });
      expect(cleanTokens(map)).toEqual(map);
    }
  });

  test("drops unknown keys and bad values, clamps numbers", () => {
    expect(
      cleanTokens({
        accent: "#ABCDEF",
        text: "red",
        "text.size": 999,
        gap: "4",
        nope: 1,
        brackets: "yes",
        shape: "triangle",
      }),
    ).toEqual({ accent: "#abcdef", "text.size": 24 });
  });

  test("fonts and wallpapers can't break out of a CSS value", () => {
    expect(cleanTokens({ "font.ui": "Inter; } body { display:none" })).toEqual({});
    expect(cleanTokens({ "font.ui": '"JetBrains Mono", monospace' })).toEqual({
      "font.ui": '"JetBrains Mono", monospace',
    });
    expect(cleanTokens({ "bg.wallpaper": "javascript:alert(1)" })).toEqual({});
    expect(cleanTokens({ "bg.wallpaper": "https://x.test/a.jpg) , url(evil" })).toEqual({});
    expect(cleanTokens({ "bg.wallpaper": "https://x.test/a.jpg" })).toEqual({
      "bg.wallpaper": "https://x.test/a.jpg",
    });
  });

  test("a front's own tokens override its base", () => {
    expect(resolveFront({ base: "terminal", tokens: { gap: 2 } }).gap).toBe(2);
    expect(resolveFront({ base: "terminal", tokens: {} }).gap).toBe(BASE_DEFAULTS.terminal.gap);
  });
});

describe("widget options", () => {
  test("defaults pass their own validation", () => {
    for (const t of WIDGET_TYPES) expect(cleanOptions(t, defaultOptions(t), {})).toEqual(defaultOptions(t));
  });

  test("merges valid fields over current values", () => {
    const twitch = WIDGET_BY_TYPE.get("twitch");
    if (!twitch) throw new Error("missing");
    const out = cleanOptions(
      twitch,
      { channels: [" a ", 3, ""], offline: "no", other: 1 },
      { offline: false },
    );
    expect(out).toEqual({ channels: ["a"], offline: false });
  });

  test("links only allow http(s) and relative urls", () => {
    const links = WIDGET_BY_TYPE.get("links");
    if (!links) throw new Error("missing");
    const out = cleanOptions(
      links,
      {
        links: [
          { label: "ok", url: "https://a.test", color: "#fff" },
          { label: "bad", url: "javascript:alert(1)", color: "#fff" },
          { label: "color", url: "/x", color: "red" },
        ],
      },
      {},
    );
    expect(out.links).toEqual([
      { label: "ok", url: "https://a.test", color: "#fff" },
      { label: "color", url: "/x", color: "#888888" },
    ]);
  });
});

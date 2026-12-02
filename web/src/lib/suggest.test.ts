import { describe, expect, test } from "bun:test";
import { shortUrl, suggestions } from "./suggest.ts";

const none = { query: "", searches: [], engine: [], history: [], top: [] };
const site = (url: string, title = "") => ({ url, title });

describe("suggestions", () => {
  test("an empty box shows top sites, then recent searches", () => {
    const out = suggestions({ ...none, top: [site("https://github.com/", "GitHub")], searches: ["cats"] });
    expect(out).toEqual([
      { kind: "site", title: "GitHub", url: "https://github.com/", top: true },
      { kind: "search", text: "cats", past: true },
    ]);
  });

  test("typing shows matching past searches, engine suggestions, then history", () => {
    const out = suggestions({
      query: "terr",
      searches: ["terraria wiki", "cats"],
      engine: ["terraria", "terraria wiki", "terraform"],
      history: [site("https://terraria.wiki.gg/", "Terraria Wiki")],
      top: [site("https://github.com/")],
    });
    expect(out.map((s) => (s.kind === "search" ? s.text : s.url))).toEqual([
      "terraria wiki",
      "terraria",
      "terraform",
      "https://terraria.wiki.gg/",
    ]);
  });

  test("skips the text already typed and duplicate sites", () => {
    const out = suggestions({
      ...none,
      query: "Bun",
      engine: ["bun", "bun install"],
      history: [site("https://bun.sh/"), site("https://www.bun.sh")],
    });
    expect(out).toEqual([
      { kind: "search", text: "bun install", past: false },
      { kind: "site", title: "bun.sh", url: "https://bun.sh/", top: false },
    ]);
  });

  test("caps the menu", () => {
    const many = Array.from({ length: 20 }, (_, i) => `q${i}`);
    expect(suggestions({ ...none, query: "q", searches: many, engine: many }).length).toBeLessThanOrEqual(10);
  });
});

test("shortUrl drops the scheme, www and trailing slash", () => {
  expect(shortUrl("https://www.example.com/")).toBe("example.com");
  expect(shortUrl("http://192.168.1.20:3000/b/x")).toBe("192.168.1.20:3000/b/x");
});

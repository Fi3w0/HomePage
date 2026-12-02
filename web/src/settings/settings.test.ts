import { describe, expect, test } from "bun:test";
import type { Widget } from "../../../shared/api.ts";
import { safeNext } from "../../../shared/paths.ts";
import { moveBoardOps } from "./edits.ts";
import { HALLS, PAGE_BY_ID, PAGES, parseRoute } from "./pages.ts";
import { buildIndex, search } from "./search.ts";

const widget = (id: string, type: string): Widget => ({
  id,
  boardId: "home",
  type,
  x: 0,
  y: 0,
  w: 4,
  h: 4,
  options: {},
  tokens: {},
  private: false,
});

describe("pages", () => {
  test("every page sits in exactly one hall and related links resolve", () => {
    const listed = HALLS.flatMap((h) => h.pages);
    expect([...listed].sort()).toEqual(PAGES.map((p) => p.id).sort());
    for (const p of PAGES) {
      expect(HALLS.find((h) => h.pages.includes(p.id))?.id).toBe(p.hall);
      for (const r of p.related ?? []) expect(PAGE_BY_ID.has(r)).toBe(true);
    }
  });

  test("routes", () => {
    expect(parseRoute("/settings")).toEqual({ page: "overview" });
    expect(parseRoute("/settings/privacy")).toEqual({ page: "privacy" });
    expect(parseRoute("/settings/nope")).toEqual({ page: "overview" });
    expect(parseRoute("/settings/widget/abc%20d")).toEqual({ page: "widget", widget: "abc d" });
  });
});

describe("search", () => {
  const index = buildIndex(
    [widget("t1", "twitch"), widget("n1", "news")],
    [{ id: "home", name: "home", sort: 0, tokens: {} }],
  );

  test("finds widget options by label and hint", () => {
    const hits = search(index, "channels");
    expect(hits[0]).toMatchObject({ title: "Channels", path: "/settings/widget/t1#opt-channels" });
    expect(search(index, "rss")[0]?.where).toBe("News · home");
  });

  test("every word must match; title matches rank first", () => {
    expect(search(index, "offline twitch").map((e) => e.title)).toEqual(["Show offline channels"]);
    expect(search(index, "priv")[0]?.title).toBe("Privacy");
    expect(search(index, "   ")).toEqual([]);
  });
});

test("login only returns to same-site paths", () => {
  expect(safeNext("/settings/privacy")).toBe("/settings/privacy");
  expect(safeNext("//evil.example")).toBe("/settings");
  expect(safeNext("/\\evil.example")).toBe("/settings");
  expect(safeNext("https://evil.example")).toBe("/settings");
  expect(safeNext(null, "/")).toBe("/");
});

test("moving a board renumbers sort values so the order sticks", () => {
  const boards = [
    { id: "a", name: "a", sort: 0, tokens: {} },
    { id: "b", name: "b", sort: 0, tokens: {} },
    { id: "c", name: "c", sort: 5, tokens: {} },
  ];
  // New order a, c, b: a keeps 0, c and b get 1 and 2.
  expect(moveBoardOps(boards, "c", -1)).toEqual([
    { kind: "board", id: "c", before: { sort: 5 }, after: { sort: 1 } },
    { kind: "board", id: "b", before: { sort: 0 }, after: { sort: 2 } },
  ]);
  expect(moveBoardOps(boards, "a", -1)).toEqual([]);
});

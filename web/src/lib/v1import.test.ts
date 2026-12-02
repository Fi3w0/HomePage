import { expect, test } from "bun:test";
import type { Widget } from "../../../shared/api.ts";
import { DONE_KEY, readV1, v1Patches } from "./v1import.ts";

const w = (id: string, type: string): Widget => ({
  id,
  boardId: "home",
  type,
  x: 0,
  y: 0,
  w: 12,
  h: 1,
  options: {},
  tokens: {},
  private: false,
});
const store = (items: Record<string, string>) => ({ getItem: (k: string) => items[k] ?? null });

test("reads v4, falls back to v3, and stops once imported", () => {
  expect(readV1(store({ "home-page.settings.v4": '{"name":"a"}' }))).toEqual({ name: "a" });
  expect(readV1(store({ "home-page.settings.v3": '{"name":"b"}' }))).toEqual({ name: "b" });
  expect(readV1(store({ "home-page.settings.v4": "{", [DONE_KEY]: "" }))).toBeNull();
  expect(readV1(store({ "home-page.settings.v4": '{"name":"a"}', [DONE_KEY]: "1" }))).toBeNull();
  expect(readV1(store({}))).toBeNull();
});

test("maps name, note, clock, search and quicklinks onto the v2 widgets", () => {
  const patches = v1Patches(
    {
      name: " Fiw ",
      dek: "build things",
      seconds: true,
      hour12: false,
      searchProvider: "google",
      searchHistory: true,
      quicklinks: [{ label: "forgejo", url: "https://git.fiwlabs.dev", color: "#22c55e" }, { nope: 1 }],
    },
    [w("c", "clock"), w("s", "search"), w("l", "links")],
  );
  expect(patches).toEqual([
    { id: "c", options: { name: "Fiw", note: "build things", seconds: true, hour12: false } },
    { id: "s", options: { provider: "google", history: true } },
    { id: "l", options: { links: [{ label: "forgejo", url: "https://git.fiwlabs.dev", color: "#22c55e" }] } },
  ]);
  expect(v1Patches({ searchProvider: "bing" }, [w("s", "search")])).toEqual([]);
});

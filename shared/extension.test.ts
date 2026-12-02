import { describe, expect, test } from "bun:test";
import { cleanSites, cleanSuggestions, PAGE, QUERY_MAX, readRequest, suggestEngine } from "./extension.ts";

describe("readRequest", () => {
  const msg = (request: unknown, extra = {}) => ({ channel: PAGE, id: 1, request, ...extra });

  test("passes well-formed requests", () => {
    expect(readRequest(msg({ kind: "hello" }))?.request).toEqual({ kind: "hello" });
    expect(readRequest(msg({ kind: "top", extra: "dropped" }))?.request).toEqual({ kind: "top" });
    expect(readRequest(msg({ kind: "history", query: "bun" }))?.request).toEqual({
      kind: "history",
      query: "bun",
    });
    expect(readRequest(msg({ kind: "suggest", query: "bun", engine: "brave" }))?.request).toEqual({
      kind: "suggest",
      query: "bun",
      engine: "brave",
    });
  });

  test("drops anything else", () => {
    expect(readRequest(null)).toBeNull();
    expect(readRequest({ channel: "other", id: 1, request: { kind: "hello" } })).toBeNull();
    expect(readRequest(msg({ kind: "hello" }, { id: "1" }))).toBeNull();
    expect(readRequest(msg({ kind: "tabs" }))).toBeNull();
    expect(readRequest(msg({ kind: "history", query: "  " }))).toBeNull();
    expect(readRequest(msg({ kind: "suggest", query: "x", engine: "https://evil.example" }))).toBeNull();
  });

  test("caps the query", () => {
    const r = readRequest(msg({ kind: "history", query: "a".repeat(5000) }));
    expect(r?.request.kind === "history" && r.request.query.length).toBe(QUERY_MAX);
  });
});

test("cleanSites keeps http(s) only and caps the list", () => {
  const sites = cleanSites([
    { url: "https://a.example/", title: "A" },
    { url: "javascript:alert(1)", title: "x" },
    { url: "file:///etc/passwd" },
    { url: "http://192.168.1.20:3000/" },
    ...Array.from({ length: 20 }, (_, i) => ({ url: `https://s${i}.example/` })),
  ]);
  expect(sites[0]).toEqual({ url: "https://a.example/", title: "A" });
  expect(sites[1]).toEqual({ url: "http://192.168.1.20:3000/", title: "" });
  expect(sites.length).toBe(8);
});

test("cleanSuggestions reads the OpenSearch shape", () => {
  expect(cleanSuggestions(["bun", ["bun install", "", 4, "bun test"]])).toEqual(["bun install", "bun test"]);
  expect(cleanSuggestions({ nope: true })).toEqual([]);
});

test("suggestEngine falls back to DuckDuckGo for Startpage", () => {
  expect(suggestEngine("google")).toBe("google");
  expect(suggestEngine("startpage")).toBe("duckduckgo");
});

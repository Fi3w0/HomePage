import { expect, test } from "bun:test";
import type { Feed } from "../../shared/api.ts";
import { readEnv } from "../env.ts";
import { createFeedHub } from "../live/feeds.ts";
import { PROVIDERS } from "./registry.ts";

const settle = () => new Promise((r) => setTimeout(r, 5));

test("DEMO=1 answers every provider with fixture data and no keys", async () => {
  const offline = (() => Promise.reject(new Error("no network in demo"))) as unknown as typeof fetch;
  const hub = createFeedHub(readEnv({ DEMO: "1" }), offline);
  const last = new Map<string, Omit<Feed, "widgetId">>();
  for (const p of PROVIDERS.values()) hub.subscribe(p, {}, (s) => last.set(p.id, s));
  await settle();
  for (const p of PROVIDERS.values()) {
    expect({ id: p.id, status: last.get(p.id)?.status }).toEqual({ id: p.id, status: "ok" });
  }
});

test("demo fixtures follow widget options", async () => {
  const hub = createFeedHub(readEnv({ DEMO: "1" }));
  let items: unknown[] = [];
  const news = PROVIDERS.get("news");
  if (!news) throw new Error("news provider missing");
  hub.subscribe(news, { count: 3 }, (s) => {
    items = (s.data as { items?: unknown[] } | undefined)?.items ?? [];
  });
  await settle();
  expect(items).toHaveLength(3);
});

test("without DEMO the real provider runs", async () => {
  const hub = createFeedHub(readEnv({}));
  let status = "";
  const github = PROVIDERS.get("github");
  if (!github) throw new Error("github provider missing");
  hub.subscribe(github, {}, (s) => {
    status = s.error?.kind ?? s.status;
  });
  await settle();
  expect(status).toBe("config");
});

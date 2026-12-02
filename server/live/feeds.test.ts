import { expect, test } from "bun:test";
import type { Feed } from "../../shared/api.ts";
import { readEnv } from "../env.ts";
import { type Provider, ProviderError } from "../providers/types.ts";
import { createFeedHub, stableKey } from "./feeds.ts";

type Snap = Omit<Feed, "widgetId">;

function fakeProvider(results: (() => Promise<unknown>)[], requires: string[] = []) {
  let calls = 0;
  const provider: Provider = {
    id: "fake",
    ttlMs: 1000,
    requires: () => requires,
    fetch: () => {
      const next = results[Math.min(calls, results.length - 1)];
      calls++;
      return next ? next() : Promise.resolve(null);
    },
  };
  return { provider, calls: () => calls };
}

const settle = () => new Promise((r) => setTimeout(r, 5));

test("stable keys ignore property order", () => {
  expect(stableKey({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(stableKey({ a: [{ c: 3, d: 2 }], b: 1 }));
});

test("same options share one fetch; data survives a later failure as stale", async () => {
  const { provider, calls } = fakeProvider([
    () => Promise.resolve({ n: 1 }),
    () => Promise.reject(new ProviderError("auth", "rejected")),
  ]);
  const hub = createFeedHub(readEnv({}));
  const a: Snap[] = [];
  const b: Snap[] = [];
  hub.subscribe(provider, { x: 1, y: 2 }, (s) => a.push(s));
  hub.subscribe(provider, { y: 2, x: 1 }, (s) => b.push(s));
  await settle();
  expect(calls()).toBe(1);
  expect(hub.size()).toBe(1);
  expect(a.map((s) => s.status)).toEqual(["loading", "ok"]);
  expect(b.at(-1)?.data).toEqual({ n: 1 });

  await hub.tick(Date.now() + 5000);
  await settle();
  expect(calls()).toBe(2);
  expect(a.at(-1)).toMatchObject({ status: "ok", stale: true, data: { n: 1 }, error: { kind: "auth" } });
});

test("missing env is a config error without calling the provider", async () => {
  const { provider, calls } = fakeProvider([() => Promise.resolve(1)], ["SOME_KEY"]);
  const hub = createFeedHub(readEnv({}));
  const got: Snap[] = [];
  hub.subscribe(provider, {}, (s) => got.push(s));
  await settle();
  expect(calls()).toBe(0);
  expect(got.at(-1)).toMatchObject({
    status: "error",
    error: { kind: "config", message: "Server is missing SOME_KEY" },
  });
});

test("idle entries stop refreshing and are dropped later", async () => {
  const { provider, calls } = fakeProvider([() => Promise.resolve(1)]);
  const hub = createFeedHub(readEnv({}));
  const off = hub.subscribe(provider, {}, () => {});
  await settle();
  off();
  await hub.tick(Date.now() + 5000);
  expect(calls()).toBe(1);
  await hub.tick(Date.now() + 11 * 60_000);
  expect(hub.size()).toBe(0);
});

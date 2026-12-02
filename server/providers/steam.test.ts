import { beforeEach, describe, expect, test } from "bun:test";
import { readEnv } from "../env.ts";
import { pickGames } from "./steam.ts";
import { clearStoreCache, toStoreInfo } from "./steam-store.ts";
import type { ProviderContext } from "./types.ts";

// A fake store: app 2 is adult-only, app 3 has new-style art, app 9 makes the store fail.
const STORE: Record<number, unknown> = {
  1: {
    header_image: "https://shared.akamai.steamstatic.com/1/header.jpg",
    content_descriptors: { ids: [2, 5] },
  },
  2: { content_descriptors: { ids: [1, 3, 4, 5] } },
  3: { header_image: "https://shared.akamai.steamstatic.com/3/abc/header.jpg" },
  4: {},
};

function ctx(): ProviderContext & { calls: number[] } {
  const calls: number[] = [];
  const fakeFetch = (async (input: string | URL | Request) => {
    const appid = Number(new URL(String(input)).searchParams.get("appids"));
    calls.push(appid);
    if (appid === 9) return new Response("busy", { status: 503 });
    const data = STORE[appid];
    return Response.json({ [appid]: data ? { success: true, data } : { success: false } });
  }) as typeof fetch;
  return { env: readEnv({}), signal: new AbortController().signal, fetch: fakeFetch, calls };
}

const played = (...ids: number[]) =>
  ids.map((appid) => ({
    appid,
    name: `Game ${appid}`,
    playtime_forever: 60,
    rtime_last_played: 100 - appid,
  }));

beforeEach(clearStoreCache);

describe("steam shelf", () => {
  test("adult-only games step aside and the next game fills the slot", async () => {
    const games = await pickGames(ctx(), played(1, 2, 3, 4), 3, true);
    expect(games.map((g) => g.appid)).toEqual([1, 3, 4]);
  });

  test("the setting can show them", async () => {
    const games = await pickGames(ctx(), played(1, 2, 3, 4), 3, false);
    expect(games.map((g) => g.appid)).toEqual([1, 2, 3]);
  });

  test("covers come from the store, falling back to the CDN path", async () => {
    const games = await pickGames(ctx(), played(3, 4, 9), 3, true);
    expect(games.map((g) => g.cover)).toEqual([
      "https://shared.akamai.steamstatic.com/3/abc/header.jpg",
      "https://cdn.akamai.steamstatic.com/steam/apps/4/header.jpg",
      "https://cdn.akamai.steamstatic.com/steam/apps/9/header.jpg",
    ]);
  });

  test("looks at no more than three times the count", async () => {
    const c = ctx();
    const games = await pickGames(c, played(2, 2, 2, 2, 2, 2, 2, 1), 2, true);
    expect(games).toEqual([]);
    expect(c.calls.length).toBeLessThanOrEqual(6);
  });

  test("answers are cached, failures are not", async () => {
    const c = ctx();
    await pickGames(c, played(1, 9), 2, true);
    await pickGames(c, played(1, 9), 2, true);
    expect(c.calls).toEqual([1, 9, 9]);
  });

  test("store info", () => {
    expect(toStoreInfo(null)).toEqual({ header: undefined, adult: false });
    expect(toStoreInfo({ content_descriptors: { ids: [4] } }).adult).toBe(true);
    expect(toStoreInfo({ header_image: "http://x/header.jpg" }).header).toBeUndefined();
  });
});

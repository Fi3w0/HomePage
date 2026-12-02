import type { SteamGame, SteamRecent } from "../../shared/feeds.ts";
import type { Env } from "../env.ts";
import { storeInfo } from "./steam-store.ts";
import { bool, getJson, num, type Provider, type ProviderContext, ProviderError } from "./types.ts";

interface OwnedGame {
  appid: number;
  name?: string;
  playtime_2weeks?: number;
  playtime_forever?: number;
  rtime_last_played?: number;
}

export const cover = (appid: number) => `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/header.jpg`;
export const storeUrl = (appid: number) => `https://store.steampowered.com/app/${appid}`;

const hours = (minutes: number) => Math.round((minutes / 60) * 10) / 10;

export function toGame(g: OwnedGame, header?: string): SteamGame {
  return {
    appid: g.appid,
    name: g.name ?? `App ${g.appid}`,
    hours2w: g.playtime_2weeks ? hours(g.playtime_2weeks) : null,
    hoursTotal: hours(g.playtime_forever ?? 0),
    lastPlayed: g.rtime_last_played ?? 0,
    cover: header ?? cover(g.appid),
    url: storeUrl(g.appid),
  };
}

/**
 * Walks the played games newest first and keeps `count` of them, asking the store
 * about each so adult-only games can step aside for the next one. Looks at most
 * three times `count` games, so a long run of hidden ones cannot cost a whole library.
 */
export async function pickGames(
  ctx: ProviderContext,
  played: OwnedGame[],
  count: number,
  hideAdult: boolean,
): Promise<SteamGame[]> {
  const games: SteamGame[] = [];
  const pool = played.slice(0, count * 3);
  for (let i = 0; i < pool.length && games.length < count; i += count) {
    const batch = pool.slice(i, i + count);
    const infos = await Promise.all(batch.map((g) => storeInfo(ctx, g.appid)));
    batch.forEach((g, j) => {
      const info = infos[j];
      if (games.length >= count || (hideAdult && info?.adult)) return;
      games.push(toGame(g, info?.header));
    });
  }
  return games;
}

export const steamRequires = (env: Env) =>
  [!env.steam.key && "STEAM_API_KEY", !env.steam.id && "STEAM_ID"].filter((x): x is string => !!x);

export function steamApi(ctx: ProviderContext, path: string, params: Record<string, string>) {
  const q = new URLSearchParams({
    key: ctx.env.steam.key,
    steamid: ctx.env.steam.id,
    format: "json",
    ...params,
  });
  return getJson<Record<string, unknown>>(ctx, "Steam", `https://api.steampowered.com${path}?${q}`);
}

async function lastAchievement(ctx: ProviderContext, appid: number): Promise<string | undefined> {
  try {
    const d = (await steamApi(ctx, "/ISteamUserStats/GetPlayerAchievements/v1/", {
      appid: String(appid),
      l: "en",
    })) as { playerstats?: { achievements?: { name: string; achieved: number; unlocktime?: number }[] } };
    const unlocked = (d.playerstats?.achievements ?? []).filter((a) => a.achieved === 1);
    unlocked.sort((a, b) => (b.unlocktime ?? 0) - (a.unlocktime ?? 0));
    return unlocked[0]?.name;
  } catch {
    return undefined;
  }
}

export const steam: Provider<SteamRecent> = {
  id: "steam",
  ttlMs: 15 * 60_000,
  requires: steamRequires,
  async fetch(options, ctx) {
    const count = num(options, "count", 10);
    // GetOwnedGames carries rtime_last_played for the whole library, unlike the
    // two-week window of GetRecentlyPlayedGames.
    const owned = (await steamApi(ctx, "/IPlayerService/GetOwnedGames/v1/", {
      include_appinfo: "1",
      include_played_free_games: "1",
    })) as { response?: { games?: OwnedGame[] } };
    const library = owned.response?.games;
    if (!library) throw new ProviderError("config", "Steam profile game details are private");
    const played = library
      .filter((g) => (g.rtime_last_played ?? 0) > 0 && (g.playtime_forever ?? 0) > 0)
      .sort((a, b) => (b.rtime_last_played ?? 0) - (a.rtime_last_played ?? 0));
    const games = await pickGames(ctx, played, count, bool(options, "hideAdult", true));
    const top = games[0];
    const achievement =
      top && bool(options, "achievement", true) ? await lastAchievement(ctx, top.appid) : undefined;
    return { games, achievement };
  },
};

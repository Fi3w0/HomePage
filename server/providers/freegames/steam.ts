import type { FreeGame } from "../../../shared/feeds.ts";
import { getJson, type ProviderContext } from "../types.ts";

// Steam games that are 100% off right now (free to keep), from the store's own
// search. It answers HTML rows inside JSON; each row carries what we need.

const SEARCH =
  "https://store.steampowered.com/search/results/?maxprice=free&specials=1&category1=998&infinite=1&cc=us&l=en";

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

export function parseSteam(html: string): FreeGame[] {
  const games: FreeGame[] = [];
  for (const row of html.split('<a href="https://store.steampowered.com/app/').slice(1)) {
    const appid = /^(\d+)\//.exec(row)?.[1];
    const name = /<span class="title">([^<]*)<\/span>/.exec(row)?.[1];
    // Only rows that really cost nothing now: a discount down to 0.
    const final = /data-price-final="(\d+)"/.exec(row)?.[1];
    if (!appid || !name || final !== "0" || !/data-discount="100"/.test(row)) continue;
    const img = /<img src="(https:\/\/[^"]+)"/.exec(row)?.[1];
    games.push({
      store: "steam",
      id: appid,
      name: decode(name),
      cover: img ? decode(img) : "",
      url: `https://store.steampowered.com/app/${appid}`,
      worth: /<div class="discount_original_price">([^<]+)<\/div>/.exec(row)?.[1]?.trim() ?? null,
      start: null,
      end: null,
      upcoming: false,
    });
  }
  return games;
}

export async function steamFree(ctx: ProviderContext): Promise<FreeGame[]> {
  const res = await getJson<{ results_html?: string }>(ctx, "Steam store", SEARCH);
  return parseSteam(res.results_html ?? "");
}

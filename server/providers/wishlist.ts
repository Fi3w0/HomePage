import { cover, steamApi, steamRequires, storeUrl } from "./steam.ts";
import { bool, getJson, num, type Provider } from "./types.ts";

export interface WishlistItem {
  appid: number;
  name: string;
  cover: string;
  url: string;
  price: string | null;
  priceOriginal: string | null;
  discount: number | null;
  unreleased: boolean;
}

interface AppDetails {
  name?: string;
  is_free?: boolean;
  release_date?: { coming_soon?: boolean };
  price_overview?: { final_formatted?: string; initial_formatted?: string; discount_percent?: number };
}

export function toItem(appid: number, d: AppDetails | null): WishlistItem {
  const po = d?.price_overview;
  const discounted = (po?.discount_percent ?? 0) > 0;
  return {
    appid,
    name: d?.name ?? `App ${appid}`,
    cover: cover(appid),
    url: storeUrl(appid),
    price: d?.is_free ? "free" : (po?.final_formatted ?? null),
    priceOriginal: discounted ? (po?.initial_formatted ?? null) : null,
    discount: discounted ? (po?.discount_percent ?? null) : null,
    unreleased: d?.release_date?.coming_soon === true,
  };
}

export const wishlist: Provider<{ items: WishlistItem[] }> = {
  id: "wishlist",
  ttlMs: 30 * 60_000,
  requires: steamRequires,
  async fetch(options, ctx) {
    const res = (await steamApi(ctx, "/IWishlistService/GetWishlist/v1/", {})) as {
      response?: { items?: { appid: number; priority: number }[] };
    };
    const ids = (res.response?.items ?? [])
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 15)
      .map((i) => i.appid);
    // The store API has no batch lookup, so the details are fetched one by one.
    const details = await Promise.all(
      ids.map(async (appid) => {
        try {
          const j = await getJson<Record<string, { success?: boolean; data?: AppDetails }>>(
            ctx,
            "Steam store",
            `https://store.steampowered.com/api/appdetails?appids=${appid}&cc=us&l=en`,
          );
          const entry = j[String(appid)];
          return entry?.success ? (entry.data ?? null) : null;
        } catch {
          return null;
        }
      }),
    );
    let items = ids.map((appid, i) => toItem(appid, details[i] ?? null));
    if (bool(options, "salesOnly", false)) items = items.filter((i) => i.discount);
    return { items: items.slice(0, num(options, "count", 10)) };
  },
};

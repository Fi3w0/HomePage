import { getJson, type ProviderContext } from "./types.ts";

// What the Steam store says about an app: its header art (newer apps are missing
// from the old CDN path) and whether it is marked adult-only. Answers are cached,
// so each game is looked up once; failed lookups are retried next time.

export interface StoreInfo {
  header?: string;
  adult: boolean;
}

interface AppDetails {
  header_image?: string;
  content_descriptors?: { ids?: number[] };
}

// Steam's content descriptor ids: 3 is Adult Only Sexual Content, 4 is Frequent Nudity or Sexual Content.
const ADULT = new Set([3, 4]);
const CACHE_MAX = 1000;
const cache = new Map<number, StoreInfo>();

export function toStoreInfo(d: AppDetails | null): StoreInfo {
  return {
    header: d?.header_image?.startsWith("https://") ? d.header_image : undefined,
    adult: (d?.content_descriptors?.ids ?? []).some((id) => ADULT.has(id)),
  };
}

/** Store facts for one app, or null when the store could not be reached. */
export async function storeInfo(ctx: ProviderContext, appid: number): Promise<StoreInfo | null> {
  const cached = cache.get(appid);
  if (cached) return cached;
  let info: StoreInfo;
  try {
    const j = await getJson<Record<string, { success?: boolean; data?: AppDetails }>>(
      ctx,
      "Steam store",
      `https://store.steampowered.com/api/appdetails?appids=${appid}&l=en`,
    );
    const entry = j[String(appid)];
    // success:false means the store has no page for it (delisted or region-locked): nothing to hide.
    info = toStoreInfo(entry?.success ? (entry.data ?? null) : null);
  } catch {
    return null;
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as number);
  cache.set(appid, info);
  return info;
}

/** Test hook: forget cached answers. */
export function clearStoreCache() {
  cache.clear();
}

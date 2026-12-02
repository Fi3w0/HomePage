import type { Track } from "../../shared/feeds.ts";
import { getJson, type ProviderContext } from "./types.ts";

// Cover art for tracks that came without any: iTunes search, then Deezer.
// Results (misses too) are cached, so each track is looked up once.

const CACHE_MAX = 500;
const cache = new Map<string, string>();

async function search(ctx: ProviderContext, artist: string, song: string): Promise<string> {
  const key = `${artist}|${song}`.toLowerCase();
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const term = encodeURIComponent(`${artist} ${song}`);
  let art = "";
  try {
    const it = await getJson<{ results?: { artworkUrl100?: string }[] }>(
      ctx,
      "iTunes",
      `https://itunes.apple.com/search?term=${term}&entity=song&limit=1`,
    );
    art = it.results?.[0]?.artworkUrl100?.replace("100x100bb", "600x600bb") ?? "";
  } catch {}
  if (!art) {
    try {
      const dz = await getJson<{ data?: { album?: { cover_big?: string } }[] }>(
        ctx,
        "Deezer",
        `https://api.deezer.com/search?q=${term}&limit=1`,
      );
      art = dz.data?.[0]?.album?.cover_big ?? "";
    } catch {}
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(key, art);
  return art;
}

export async function withArt(ctx: ProviderContext, t: Track): Promise<Track> {
  if (t.art || !t.song || !t.artist) return t;
  return { ...t, art: await search(ctx, t.artist, t.song) };
}

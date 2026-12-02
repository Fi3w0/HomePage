import { getJson, num, type Provider, type ProviderContext, ProviderError, str } from "./types.ts";

export interface Track {
  song: string;
  artist: string;
  album: string;
  art: string;
  url?: string;
  /** ISO time it was played; absent for the track playing now. */
  playedAt?: string;
}

export interface MusicData {
  user: string;
  now: Track | null;
  recent: Track[];
}

interface LastfmTrack {
  name?: string;
  url?: string;
  artist?: { "#text"?: string };
  album?: { "#text"?: string };
  image?: { "#text"?: string; size?: string }[];
  date?: { uts?: string };
  "@attr"?: { nowplaying?: string };
}

// Last.fm answers with this grey placeholder instead of an empty string when a
// track has no artwork, so it has to be filtered out by hash.
const BLANK_ART = "2a96cbd8b46e442fc41c2b86b821562f";

function pickArt(images: LastfmTrack["image"]): string {
  const list = images ?? [];
  const url =
    list.find((i) => i.size === "extralarge")?.["#text"] ??
    list.find((i) => i.size === "large")?.["#text"] ??
    "";
  return url && !url.includes(BLANK_ART) ? url : "";
}

export function toTrack(t: LastfmTrack): Track {
  return {
    song: t.name ?? "",
    artist: t.artist?.["#text"] ?? "",
    album: t.album?.["#text"] ?? "",
    art: pickArt(t.image),
    url: t.url || undefined,
    playedAt: t.date?.uts ? new Date(Number(t.date.uts) * 1000).toISOString() : undefined,
  };
}

const ART_CACHE_MAX = 500;
const artCache = new Map<string, string>();

async function fallbackArt(ctx: ProviderContext, artist: string, song: string): Promise<string> {
  const key = `${artist}|${song}`.toLowerCase();
  const cached = artCache.get(key);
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
  if (artCache.size >= ART_CACHE_MAX) artCache.delete(artCache.keys().next().value as string);
  artCache.set(key, art);
  return art;
}

async function withArt(ctx: ProviderContext, t: Track): Promise<Track> {
  if (t.art || !t.song || !t.artist) return t;
  return { ...t, art: await fallbackArt(ctx, t.artist, t.song) };
}

export const lastfm: Provider<MusicData> = {
  id: "lastfm",
  ttlMs: 30_000,
  requires: (env) => (env.lastfm.key ? [] : ["LASTFM_API_KEY"]),
  async fetch(options, ctx) {
    const user = str(options, "user") || ctx.env.lastfm.user;
    if (!user) throw new ProviderError("config", "Set a Last.fm user");
    const recentCount = num(options, "recent", 4);
    const params = new URLSearchParams({
      method: "user.getrecenttracks",
      user,
      api_key: ctx.env.lastfm.key,
      format: "json",
      limit: String(recentCount + 1),
    });
    const res = await getJson<{ recenttracks?: { track?: LastfmTrack[] } }>(
      ctx,
      "Last.fm",
      `https://ws.audioscrobbler.com/2.0/?${params}`,
    );
    const tracks = res.recenttracks?.track ?? [];
    const playing = tracks.find((t) => t["@attr"]?.nowplaying === "true");
    const recent = tracks
      .filter((t) => t !== playing)
      .slice(0, recentCount)
      .map(toTrack);
    return {
      user,
      now: playing ? await withArt(ctx, toTrack(playing)) : null,
      recent: await Promise.all(recent.map((t) => withArt(ctx, t))),
    };
  },
};

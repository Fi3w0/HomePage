const LASTFM_API_KEY = process.env.LASTFM_API_KEY ?? "";
const LASTFM_USER = process.env.LASTFM_USER ?? "Fi3w0";

export interface NowPlaying {
  is_playing: boolean;
  song: string;
  artist: string;
  album: string;
  album_art_url: string;
  progress_ms: number;
  duration_ms: number;
}

export interface RecentTrack {
  song: string;
  artist: string;
  album: string;
  album_art_url: string;
  played_at: string;
  url?: string;
}

export interface SpotifyData {
  now: NowPlaying | null;
  recent: RecentTrack[];
  user: string;
}

// Last.fm returns this same gray placeholder hash instead of an empty string
// when it has no real artwork for a track, so it must be filtered out explicitly.
const LASTFM_BLANK_ART_HASH = "2a96cbd8b46e442fc41c2b86b821562f";

function realArt(url: string | undefined): string {
  return url && !url.includes(LASTFM_BLANK_ART_HASH) ? url : "";
}

const artCache = new Map<string, string>();

async function fetchItunesArt(artist: string, song: string): Promise<string> {
  try {
    const term = encodeURIComponent(`${artist} ${song}`);
    const r = await fetch(`https://itunes.apple.com/search?term=${term}&entity=song&limit=1`);
    if (!r.ok) return "";
    const d = await r.json();
    const raw = d?.results?.[0]?.artworkUrl100 ?? "";
    return raw ? raw.replace("100x100bb", "600x600bb") : "";
  } catch (e) {
    console.error("iTunes art lookup error:", e);
    return "";
  }
}

async function fetchDeezerArt(artist: string, song: string): Promise<string> {
  try {
    const q = encodeURIComponent(`${artist} ${song}`);
    const r = await fetch(`https://api.deezer.com/search?q=${q}&limit=1`);
    if (!r.ok) return "";
    const d = await r.json();
    return d?.data?.[0]?.album?.cover_big ?? "";
  } catch (e) {
    console.error("Deezer art lookup error:", e);
    return "";
  }
}

async function fetchFallbackArt(artist: string, song: string): Promise<string> {
  const key = `${artist}|${song}`.toLowerCase();
  if (artCache.has(key)) return artCache.get(key)!;
  const art = (await fetchItunesArt(artist, song)) || (await fetchDeezerArt(artist, song));
  artCache.set(key, art);
  return art;
}

async function fillMissingArt<T extends { song: string; artist: string; album_art_url: string }>(item: T): Promise<T> {
  if (item.album_art_url || !item.song || !item.artist) return item;
  const art = await fetchFallbackArt(item.artist, item.song);
  return art ? { ...item, album_art_url: art } : item;
}

export async function getSpotifyData(): Promise<SpotifyData | null> {
  if (!LASTFM_API_KEY) return null;
  try {
    const url = `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${LASTFM_USER}&api_key=${LASTFM_API_KEY}&format=json&limit=10`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Last.fm ${r.status}`);
    const d = await r.json();
    const tracks = d?.recenttracks?.track ?? [];

    let now: NowPlaying | null = null;
    const nowTrack = tracks.find((t: any) => t["@attr"]?.nowplaying === "true");
    if (nowTrack) {
      now = {
        is_playing: true,
        song: nowTrack.name ?? "",
        artist: nowTrack.artist?.["#text"] ?? "",
        album: nowTrack.album?.["#text"] ?? "",
        album_art_url: realArt(
          nowTrack.image?.find((i: any) => i["#text"]?.includes("300x300") || i["#text"]?.includes("640x640"))?.["#text"]
          ?? nowTrack.image?.find((i: any) => i.size === "extralarge")?.["#text"]
          ?? nowTrack.image?.find((i: any) => i.size === "large")?.["#text"]
        ),
        progress_ms: 0,
        duration_ms: 0,
      };
    }

    const recent: RecentTrack[] = tracks
      .filter((t: any) => t["@attr"]?.nowplaying !== "true")
      .slice(0, 8)
      .map((t: any) => ({
        song: t.name ?? "",
        artist: t.artist?.["#text"] ?? "",
        album: t.album?.["#text"] ?? "",
        album_art_url: realArt(
          t.image?.find((i: any) => i["#text"]?.includes("300x300") || i["#text"]?.includes("640x640"))?.["#text"]
          ?? t.image?.find((i: any) => i.size === "extralarge")?.["#text"]
        ),
        played_at: t.date?.uts ? new Date(Number(t.date.uts) * 1000).toISOString() : "",
        url: t.url || undefined,
      }));

    if (now) now = await fillMissingArt(now);
    const filledRecent = await Promise.all(recent.map(fillMissingArt));

    return { now, recent: filledRecent, user: LASTFM_USER };
  } catch (e) {
    console.error("Last.fm error:", e);
    return null;
  }
}

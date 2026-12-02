// Music comes from ListenBrainz: listens are public, so no key is needed.
// Last.fm was dropped when its API went Pro-only (error 33, 2026-12).
const LISTENBRAINZ_USER = process.env.LISTENBRAINZ_USER || process.env.LASTFM_USER || "Fi3w0";
const LISTENBRAINZ_API = "https://api.listenbrainz.org/1";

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

const MBID = /^[0-9a-f-]{36}$/i;

function coverArt(m: any): string {
  return m?.caa_id && typeof m.caa_release_mbid === "string" && MBID.test(m.caa_release_mbid)
    ? `https://coverartarchive.org/release/${m.caa_release_mbid}/${m.caa_id}-500.jpg`
    : "";
}

function trackUrl(meta: any): string | undefined {
  const m = meta?.mbid_mapping;
  const spotify = m?.url_rels?.find((r: any) => typeof r?.url === "string" && r.url.startsWith("https://open.spotify.com/"))?.url;
  if (spotify) return spotify;
  const origin = meta?.additional_info?.origin_url;
  if (typeof origin === "string" && origin.startsWith("https://")) return origin;
  return typeof m?.recording_mbid === "string" && MBID.test(m.recording_mbid)
    ? `https://musicbrainz.org/recording/${m.recording_mbid}`
    : undefined;
}

async function listens(path: string): Promise<any[]> {
  const r = await fetch(`${LISTENBRAINZ_API}/user/${encodeURIComponent(LISTENBRAINZ_USER)}/${path}`, {
    headers: { "User-Agent": "homepage" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`ListenBrainz ${r.status}`);
  const d = await r.json();
  return Array.isArray(d?.payload?.listens) ? d.payload.listens : [];
}

export async function getSpotifyData(): Promise<SpotifyData | null> {
  try {
    const [playing, history] = await Promise.all([listens("playing-now"), listens("listens?count=8")]);

    let now: NowPlaying | null = null;
    const nowMeta = playing[0]?.track_metadata;
    if (nowMeta) {
      now = {
        is_playing: true,
        song: nowMeta.track_name ?? "",
        artist: nowMeta.artist_name ?? "",
        album: nowMeta.release_name ?? "",
        album_art_url: coverArt(nowMeta.mbid_mapping),
        progress_ms: 0,
        duration_ms: Number(nowMeta.additional_info?.duration_ms) || 0,
      };
    }

    const recent: RecentTrack[] = history.slice(0, 8).map((l: any) => ({
      song: l.track_metadata?.track_name ?? "",
      artist: l.track_metadata?.artist_name ?? "",
      album: l.track_metadata?.release_name ?? "",
      album_art_url: coverArt(l.track_metadata?.mbid_mapping),
      played_at: l.listened_at ? new Date(l.listened_at * 1000).toISOString() : "",
      url: trackUrl(l.track_metadata),
    }));

    if (now) now = await fillMissingArt(now);
    const filledRecent = await Promise.all(recent.map(fillMissingArt));

    return { now, recent: filledRecent, user: LISTENBRAINZ_USER };
  } catch (e) {
    console.error("ListenBrainz error:", e);
    return null;
  }
}

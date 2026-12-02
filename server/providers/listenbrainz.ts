import type { MusicData, Track } from "../../shared/feeds.ts";
import { withArt } from "./art.ts";
import { discordNowPlaying } from "./now-playing.ts";
import { bool, getJson, num, type Provider, ProviderError, str } from "./types.ts";

// Now playing and recent listens from ListenBrainz (listenbrainz.org). Listens
// are public, so reading needs no token. Last.fm was dropped when its API went
// Pro-only (error 33, 2026-12).

const API = "https://api.listenbrainz.org/1";
const USER = /^[\w.-]{1,64}$/;

export interface Listen {
  listened_at?: number;
  track_metadata?: {
    track_name?: string;
    artist_name?: string;
    release_name?: string;
    additional_info?: { origin_url?: string; [field: string]: unknown };
    mbid_mapping?: {
      caa_id?: number;
      caa_release_mbid?: string;
      recording_mbid?: string;
      url_rels?: { type?: string; url?: string }[];
    };
  };
}

interface Payload {
  payload?: { listens?: Listen[] };
}

const MBID = /^[0-9a-f-]{36}$/i;

/** A listen as a track: Cover Art Archive art when MusicBrainz knows the release, a Spotify link when there is one. */
export function toTrack(l: Listen): Track {
  const m = l.track_metadata ?? {};
  const map = m.mbid_mapping ?? {};
  const art =
    map.caa_id && map.caa_release_mbid && MBID.test(map.caa_release_mbid)
      ? `https://coverartarchive.org/release/${map.caa_release_mbid}/${map.caa_id}-500.jpg`
      : "";
  const spotify = map.url_rels?.find((r) => r.url?.startsWith("https://open.spotify.com/"))?.url;
  const origin = m.additional_info?.origin_url;
  const url =
    spotify ??
    (typeof origin === "string" && origin.startsWith("https://") ? origin : undefined) ??
    (map.recording_mbid && MBID.test(map.recording_mbid)
      ? `https://musicbrainz.org/recording/${map.recording_mbid}`
      : undefined);
  return {
    song: m.track_name ?? "",
    artist: m.artist_name ?? "",
    album: m.release_name ?? "",
    art,
    url,
    playedAt: l.listened_at ? new Date(l.listened_at * 1000).toISOString() : undefined,
  };
}

/** One page of a user's listens, newest first. Used by the provider and the memory recorder. */
export async function listensPage(
  f: typeof fetch,
  user: string,
  query: Record<string, string>,
): Promise<Track[]> {
  const res = await f(`${API}/user/${encodeURIComponent(user)}/listens?${new URLSearchParams(query)}`, {
    headers: { "User-Agent": "homepage" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`ListenBrainz answered ${res.status}`);
  const data = (await res.json()) as Payload;
  return (data.payload?.listens ?? []).map(toTrack);
}

export const validUser = (user: string) => USER.test(user);

export const listenbrainz: Provider<MusicData> = {
  id: "listenbrainz",
  ttlMs: 30_000,
  requires: () => [],
  async fetch(options, ctx) {
    const user = str(options, "user") || ctx.env.listenbrainz.user;
    if (!USER.test(user)) throw new ProviderError("config", "Set a ListenBrainz user");
    const recentCount = num(options, "recent", 12);
    const name = encodeURIComponent(user);
    const [live, playing, listens] = await Promise.all([
      bool(options, "discordNow", true) ? discordNowPlaying(ctx) : Promise.resolve(null),
      getJson<Payload>(ctx, "ListenBrainz", `${API}/user/${name}/playing-now`),
      recentCount
        ? getJson<Payload>(ctx, "ListenBrainz", `${API}/user/${name}/listens?count=${recentCount}`)
        : Promise.resolve<Payload>({}),
    ]);
    const now = playing.payload?.listens?.[0];
    const recent = (listens.payload?.listens ?? []).slice(0, recentCount).map(toTrack);
    const memory = ctx.memory?.music(user, Date.now());
    return {
      user,
      // Discord first: it is live, while ListenBrainz only knows what a scrobbler told it.
      now: live ? await withArt(ctx, live) : now ? await withArt(ctx, toTrack(now)) : null,
      recent: await Promise.all(recent.map((t) => withArt(ctx, t))),
      ...(memory ? { memory } : {}),
    };
  },
};

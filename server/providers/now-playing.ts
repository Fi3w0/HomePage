import type { DiscordPresence, Track } from "../../shared/feeds.ts";
import { getJson, type ProviderContext } from "./types.ts";

// What's playing right now, from the Spotify activity Discord shows for the
// server's user (through the discord-presence bot). Live within seconds and works
// with a free Spotify account, unlike ListenBrainz's Spotify import, which runs
// up to an hour behind and never reports "playing now".

export function fromSpotify(spotify: DiscordPresence["spotify"] | null | undefined): Track | null {
  if (!spotify?.song) return null;
  return {
    song: spotify.song,
    // discord.py joins several artists with "; ".
    artist: (spotify.artist ?? "").split("; ").join(", "),
    album: spotify.album ?? "",
    art: spotify.album_art_url?.startsWith("https://") ? spotify.album_art_url : "",
  };
}

/** The track Discord says is playing, or null when nothing is, or the bot isn't set up or reachable. */
export async function discordNowPlaying(ctx: ProviderContext): Promise<Track | null> {
  const { presenceUrl, userId } = ctx.env.discord;
  if (!presenceUrl || !/^\d{5,24}$/.test(userId)) return null;
  try {
    const p = await getJson<DiscordPresence>(
      ctx,
      "Discord presence",
      `${presenceUrl.replace(/\/$/, "")}/${userId}`,
    );
    return fromSpotify(p.spotify);
  } catch {
    return null;
  }
}

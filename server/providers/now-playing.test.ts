import { describe, expect, test } from "bun:test";
import { readEnv } from "../env.ts";
import { listenbrainz } from "./listenbrainz.ts";
import { fromSpotify } from "./now-playing.ts";
import type { ProviderContext } from "./types.ts";

const SPOTIFY = {
  song: "Skyline",
  artist: "3robi; Mensa; Frsh",
  album: "Skyline",
  album_art_url: "https://i.scdn.co/image/ab67616d0000b273",
};

// A fake presence bot and ListenBrainz; anything else (art lookups) answers empty.
function ctx(spotify: unknown, presence = "http://presence.test/presence"): ProviderContext {
  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.startsWith("http://presence.test/")) {
      if (spotify === "down") return new Response("down", { status: 502 });
      return Response.json({ status: "online", current_activities: [], recent_activities: [], spotify });
    }
    if (url.includes("/playing-now"))
      return Response.json({
        payload: { listens: [{ track_metadata: { track_name: "Old Song", artist_name: "LB" } }] },
      });
    if (url.includes("/listens")) return Response.json({ payload: { listens: [] } });
    return Response.json({});
  }) as typeof fetch;
  const env = readEnv({ DISCORD_PRESENCE_URL: presence, DISCORD_USER_ID: "123456789" });
  return { env, signal: new AbortController().signal, fetch: fakeFetch };
}

describe("now playing", () => {
  test("Discord's Spotify activity as a track", () => {
    expect(fromSpotify(SPOTIFY)).toEqual({
      song: "Skyline",
      artist: "3robi, Mensa, Frsh",
      album: "Skyline",
      art: "https://i.scdn.co/image/ab67616d0000b273",
    });
    expect(fromSpotify(null)).toBeNull();
    expect(fromSpotify({ ...SPOTIFY, album_art_url: "spotify:image" })?.art).toBe("");
  });

  test("Discord wins over ListenBrainz", async () => {
    const d = await listenbrainz.fetch({ user: "someone" }, ctx(SPOTIFY));
    expect(d.now?.song).toBe("Skyline");
  });

  test("ListenBrainz when Discord shows nothing, is down, isn't set up or is switched off", async () => {
    for (const c of [ctx(null), ctx("down"), ctx(SPOTIFY, "")]) {
      const d = await listenbrainz.fetch({ user: "someone" }, c);
      expect(d.now?.song).toBe("Old Song");
    }
    const off = await listenbrainz.fetch({ user: "someone", discordNow: false }, ctx(SPOTIFY));
    expect(off.now?.song).toBe("Old Song");
  });
});

import type { Streamer } from "../../shared/feeds.ts";
import { bool, getJson, type Provider, type ProviderContext, ProviderError, strings } from "./types.ts";

const LOGIN = /^[a-z0-9_]{1,25}$/;

let token: { value: string; expires: number; clientId: string } | null = null;

async function appToken(ctx: ProviderContext): Promise<string> {
  const { clientId, clientSecret } = ctx.env.twitch;
  if (token && token.clientId === clientId && token.expires > Date.now() + 60_000) return token.value;
  const res = await getJson<{ access_token: string; expires_in: number }>(
    ctx,
    "Twitch",
    "https://id.twitch.tv/oauth2/token",
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
      }),
    },
  );
  token = { value: res.access_token, expires: Date.now() + res.expires_in * 1000, clientId };
  return res.access_token;
}

async function helix<T>(ctx: ProviderContext, path: string, bearer: string): Promise<T[]> {
  const res = await getJson<{ data?: T[] }>(ctx, "Twitch", `https://api.twitch.tv/helix${path}`, {
    headers: { "Client-Id": ctx.env.twitch.clientId, Authorization: `Bearer ${bearer}` },
  });
  return res.data ?? [];
}

/** Fills Twitch's `{width}x{height}` template; the bucket makes browsers refetch every 5 minutes. */
export function previewUrl(template: string, now = Date.now()): string | undefined {
  if (!template.startsWith("https://")) return undefined;
  const url = template.replace("{width}", "640").replace("{height}", "360");
  return `${url}${url.includes("?") ? "&" : "?"}t=${Math.floor(now / 300_000)}`;
}

const qs = (key: string, values: string[]) => values.map((v) => `${key}=${encodeURIComponent(v)}`).join("&");

export const twitch: Provider<Streamer[]> = {
  id: "twitch",
  ttlMs: 60_000,
  requires: (env) =>
    [!env.twitch.clientId && "TWITCH_CLIENT_ID", !env.twitch.clientSecret && "TWITCH_CLIENT_SECRET"].filter(
      (x): x is string => !!x,
    ),
  async fetch(options, ctx) {
    const fromOptions = strings(options, "channels").map((c) => c.toLowerCase());
    const channels = (fromOptions.length ? fromOptions : ctx.env.twitch.channels).filter((c) =>
      LOGIN.test(c),
    );
    if (!channels.length) throw new ProviderError("config", "Add some Twitch channels");
    const bearer = await appToken(ctx);

    const [users, streams] = await Promise.all([
      helix<{ id: string; login: string; display_name: string; profile_image_url: string }>(
        ctx,
        `/users?${qs("login", channels)}`,
        bearer,
      ),
      helix<{
        user_login: string;
        game_name?: string;
        title?: string;
        viewer_count?: number;
        started_at: string;
        thumbnail_url?: string;
      }>(ctx, `/streams?${qs("user_login", channels)}`, bearer),
    ]);
    const showOffline = bool(options, "offline", true);
    const offlineIds = users
      .filter((u) => !streams.some((s) => s.user_login.toLowerCase() === u.login))
      .map((u) => u.id);
    const channelInfo =
      showOffline && offlineIds.length
        ? await helix<{ broadcaster_login: string; game_name?: string; title?: string }>(
            ctx,
            `/channels?${qs("broadcaster_id", offlineIds)}`,
            bearer,
          )
        : [];

    const out: Streamer[] = [];
    for (const login of channels) {
      const user = users.find((u) => u.login.toLowerCase() === login);
      if (!user) continue;
      const stream = streams.find((s) => s.user_login.toLowerCase() === login);
      const base = { login, name: user.display_name, avatar: user.profile_image_url };
      if (stream) {
        out.push({
          ...base,
          live: true,
          game: stream.game_name || undefined,
          title: stream.title || undefined,
          viewers: stream.viewer_count,
          uptime: Math.max(0, Math.round((Date.now() - Date.parse(stream.started_at)) / 60_000)),
          preview: stream.thumbnail_url ? previewUrl(stream.thumbnail_url) : undefined,
        });
      } else if (showOffline) {
        const info = channelInfo.find((c) => c.broadcaster_login.toLowerCase() === login);
        out.push({
          ...base,
          live: false,
          game: info?.game_name || undefined,
          title: info?.title || undefined,
        });
      }
    }
    return out.sort((a, b) => Number(b.live) - Number(a.live) || (b.viewers ?? 0) - (a.viewers ?? 0));
  },
};

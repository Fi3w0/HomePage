// Server configuration from the environment. Secrets are read here and passed
// to providers; they are never sent to the browser.

export interface Env {
  port: number;
  dataDir: string;
  webDir: string;
  /** Recovery login; password sign-in is off while empty. */
  adminPasswordHash: string;
  /** Sign in with Discord: on when client id, secret and at least one admin id are set. */
  discordLogin: { clientId: string; clientSecret: string; adminIds: string[]; base: string };
  /** DEMO=1: providers answer with fixture data. Local dev and screenshots only. */
  demo: boolean;
  /** Extra origins allowed to make writes, besides the request's own host. */
  allowedOrigins: string[];
  /** Extension pages allowed to show the board in a frame (the companion extension's embed mode). */
  embedOrigins: string[];
  dockerSocket: string;
  github: { token: string; user: string };
  /** Fallback ListenBrainz user for music widgets without one. */
  listenbrainz: { user: string };
  discord: { presenceUrl: string; userId: string };
  twitch: { clientId: string; clientSecret: string; channels: string[] };
  steam: { key: string; id: string };
  minecraft: { host: string; port: number };
  news: { techFeeds: string[] };
}

type Source = Record<string, string | undefined>;

const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

// A Chrome extension ID is 32 letters a to p; Firefox gives each install a UUID.
const EXTENSION_ORIGIN =
  /^(chrome-extension:\/\/[a-p]{32}|moz-extension:\/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

/** Only exact extension origins: anything else would let other sites frame the board. */
export const embedOrigins = (value: string | undefined) =>
  list(value)
    .map((o) => o.replace(/\/+$/, "").toLowerCase())
    .filter((o) => EXTENSION_ORIGIN.test(o));

export function readEnv(src: Source = process.env): Env {
  const s = (key: string, fallback = "") => src[key]?.trim() || fallback;
  return {
    port: Number(s("PORT", "3000")),
    dataDir: s("DATA_DIR", "data"),
    webDir: s("WEB_DIR", "web/dist"),
    adminPasswordHash: s("HOME_ADMIN_PASSWORD_HASH"),
    discordLogin: {
      clientId: s("HOME_DISCORD_CLIENT_ID"),
      clientSecret: s("HOME_DISCORD_CLIENT_SECRET"),
      adminIds: list(src.HOME_ADMIN_DISCORD_IDS),
      // Tests point this at a fake Discord; it stays discord.com otherwise.
      base: s("HOME_DISCORD_BASE", "https://discord.com").replace(/\/+$/, ""),
    },
    demo: s("DEMO") === "1",
    allowedOrigins: list(src.ALLOWED_ORIGINS),
    embedOrigins: embedOrigins(src.HOME_EMBED_ORIGINS),
    dockerSocket: s("DOCKER_SOCKET", "/var/run/docker.sock"),
    github: { token: s("GITHUB_TOKEN"), user: s("GITHUB_USER") },
    listenbrainz: { user: s("LISTENBRAINZ_USER") },
    discord: { presenceUrl: s("DISCORD_PRESENCE_URL"), userId: s("DISCORD_USER_ID") },
    twitch: {
      clientId: s("TWITCH_CLIENT_ID"),
      clientSecret: s("TWITCH_CLIENT_SECRET"),
      channels: list(src.TWITCH_CHANNELS).map((c) => c.toLowerCase()),
    },
    steam: { key: s("STEAM_API_KEY"), id: s("STEAM_ID") },
    minecraft: { host: s("MC_HOST"), port: Number(s("MC_PORT", "25565")) },
    news: { techFeeds: list(src.NEWS_TECH_FEEDS) },
  };
}

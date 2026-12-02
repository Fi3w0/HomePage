import type { DiscordPresence } from "../../shared/feeds.ts";
import { getJson, type Provider, ProviderError, str } from "./types.ts";

// Data comes from the separate discord-presence bot on the homelab, which
// already returns the shape the widget needs.

const SNOWFLAKE = /^\d{5,24}$/;

export const discord: Provider<DiscordPresence> = {
  id: "discord",
  ttlMs: 60_000,
  requires: (env) => (env.discord.presenceUrl ? [] : ["DISCORD_PRESENCE_URL"]),
  async fetch(options, ctx) {
    const userId = str(options, "userId") || ctx.env.discord.userId;
    if (!SNOWFLAKE.test(userId)) throw new ProviderError("config", "Set a Discord user ID");
    const base = ctx.env.discord.presenceUrl.replace(/\/$/, "");
    return getJson<DiscordPresence>(ctx, "Discord presence", `${base}/${userId}`);
  },
};

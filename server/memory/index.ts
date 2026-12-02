import type { DiscordMemory, MusicMemory } from "../../shared/feeds.ts";
import type { Db } from "../db/index.ts";
import { discordMemory } from "./discord.ts";
import { musicMemory } from "./music.ts";

/** What providers can ask the server's memory. */
export interface Memory {
  discord(user: string, online: boolean, now: number): DiscordMemory | undefined;
  music(user: string, now: number): MusicMemory | undefined;
}

export const createMemory = (db: Db): Memory => ({
  discord: (user, online, now) => discordMemory(db, user, online, now),
  music: (user, now) => musicMemory(db, user, now),
});

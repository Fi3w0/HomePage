import Clock from "./Clock.svelte";
import Discord from "./Discord.svelte";
import Docker from "./Docker.svelte";
import FreeGames from "./FreeGames.svelte";
import Github from "./Github.svelte";
import Links from "./Links.svelte";
import Minecraft from "./Minecraft.svelte";
import Music from "./Music.svelte";
import News from "./News.svelte";
import Note from "./Note.svelte";
import Search from "./Search.svelte";
import Steam from "./Steam.svelte";
import Twitch from "./Twitch.svelte";
import type { WidgetComponent } from "./types.ts";
import Wishlist from "./Wishlist.svelte";

/** One component per widget type in shared/widgets.ts. */
export const WIDGETS: Record<string, WidgetComponent> = {
  clock: Clock,
  search: Search,
  links: Links,
  github: Github,
  music: Music,
  discord: Discord,
  docker: Docker,
  minecraft: Minecraft,
  twitch: Twitch,
  steam: Steam,
  wishlist: Wishlist,
  freegames: FreeGames,
  news: News,
  note: Note,
};

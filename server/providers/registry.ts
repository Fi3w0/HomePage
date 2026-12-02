import { discord } from "./discord.ts";
import { docker } from "./docker.ts";
import { github } from "./github.ts";
import { lastfm } from "./lastfm.ts";
import { minecraft } from "./minecraft.ts";
import { news } from "./news.ts";
import { steam } from "./steam.ts";
import { twitch } from "./twitch.ts";
import type { Provider } from "./types.ts";
import { wishlist } from "./wishlist.ts";

export const PROVIDERS: ReadonlyMap<string, Provider> = new Map(
  [github, lastfm, discord, docker, minecraft, twitch, steam, wishlist, news].map((p) => [
    p.id,
    p as Provider,
  ]),
);

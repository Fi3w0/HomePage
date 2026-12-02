import { discord } from "./discord.ts";
import { docker } from "./docker.ts";
import { freegames } from "./freegames.ts";
import { github } from "./github.ts";
import { listenbrainz } from "./listenbrainz.ts";
import { minecraft } from "./minecraft.ts";
import { news } from "./news.ts";
import { steam } from "./steam.ts";
import { twitch } from "./twitch.ts";
import type { Provider } from "./types.ts";
import { wishlist } from "./wishlist.ts";

export const PROVIDERS: ReadonlyMap<string, Provider> = new Map(
  [github, listenbrainz, discord, docker, minecraft, twitch, steam, wishlist, freegames, news].map((p) => [
    p.id,
    p as Provider,
  ]),
);

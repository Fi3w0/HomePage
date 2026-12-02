import type { FreeGame, FreeGameStore, FreeGamesData } from "../../shared/feeds.ts";
import { epicFree } from "./freegames/epic.ts";
import { gogFree } from "./freegames/gog.ts";
import { steamFree } from "./freegames/steam.ts";
import { bool, type Provider, type ProviderContext, ProviderError } from "./types.ts";

// Games free to keep right now on the stores the widget is set to, plus Epic's
// announced next ones. One store failing leaves the others on the card.

const STORES: Record<FreeGameStore, (ctx: ProviderContext) => Promise<FreeGame[]>> = {
  steam: steamFree,
  epic: epicFree,
  gog: gogFree,
};

/** Free now first, ending soonest first; then what's coming, opening soonest first. */
export function orderGames(games: FreeGame[]): FreeGame[] {
  const by = (t: number | null) => t ?? Number.MAX_SAFE_INTEGER;
  return [...games].sort(
    (a, b) =>
      Number(a.upcoming) - Number(b.upcoming) ||
      (a.upcoming ? by(a.start) - by(b.start) : by(a.end) - by(b.end)) ||
      a.name.localeCompare(b.name),
  );
}

export const freegames: Provider<FreeGamesData> = {
  id: "freegames",
  ttlMs: 30 * 60_000,
  requires: () => [],
  async fetch(options, ctx) {
    const stores = (Object.keys(STORES) as FreeGameStore[]).filter((s) => bool(options, s, true));
    if (!stores.length) throw new ProviderError("config", "Pick at least one store");
    const results = await Promise.allSettled(stores.map((s) => STORES[s](ctx)));
    const got = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (!got.length) {
      const first = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      throw first?.reason instanceof ProviderError
        ? first.reason
        : new ProviderError("upstream", "No store answered");
    }
    const upcoming = bool(options, "upcoming", true);
    return { games: orderGames(got.flat().filter((g) => upcoming || !g.upcoming)) };
  },
};

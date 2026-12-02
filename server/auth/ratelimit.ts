// Failed-login limiter: per client and in total, so a botnet spread over many
// addresses still can't guess quickly.

export interface Limiter {
  blocked(client: string, now?: number): boolean;
  fail(client: string, now?: number): void;
  reset(client: string): void;
}

export function createLimiter({ perClient = 5, total = 30, windowMs = 15 * 60_000 } = {}): Limiter {
  const fails = new Map<string, number[]>();
  let all: number[] = [];
  const recent = (list: number[], now: number) => list.filter((t) => now - t < windowMs);

  return {
    blocked(client, now = Date.now()) {
      all = recent(all, now);
      const mine = recent(fails.get(client) ?? [], now);
      if (mine.length) fails.set(client, mine);
      else fails.delete(client);
      return mine.length >= perClient || all.length >= total;
    },
    fail(client, now = Date.now()) {
      fails.set(client, [...recent(fails.get(client) ?? [], now), now]);
      all.push(now);
    },
    reset(client) {
      fails.delete(client);
    },
  };
}

/**
 * The address the nearest proxy saw. Traefik appends the real peer to
 * X-Forwarded-For, so the last entry is the one a client can't forge.
 */
export function clientKey(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  return xff?.split(",").pop()?.trim() || "direct";
}

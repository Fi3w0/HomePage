// Calendar days in the server's local time zone (TZ, e.g. Europe/Madrid).

export const DAY_MS = 86_400_000;

/** Local midnight of the day `at` falls in. */
export function dayStart(at: number): number {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** A local calendar day as YYYY-MM-DD. */
export function dayKey(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The local day before the one `at` falls in (DST-safe: steps from local noon). */
const previousDay = (at: number) => {
  const d = new Date(dayStart(at));
  d.setHours(12);
  d.setDate(d.getDate() - 1);
  return d.getTime();
};

/**
 * Days in a row in `days` ending today, or ending yesterday when today has
 * nothing yet (a streak isn't broken until the day is over).
 */
export function streak(days: ReadonlySet<string>, now: number): number {
  let at = days.has(dayKey(now)) ? now : previousDay(now);
  let n = 0;
  while (days.has(dayKey(at))) {
    n++;
    at = previousDay(at);
  }
  return n;
}

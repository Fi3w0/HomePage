// Short human strings for times and numbers, shared by the widgets.

const MIN = 60_000;

/** "now", "5m", "3h", "2d", "3w", "4mo" for a time in the past. */
export function ago(at: number, now = Date.now()): string {
  const m = Math.max(0, Math.floor((now - at) / MIN));
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  if (d < 30) return `${Math.floor(d / 7)}w`;
  return `${Math.floor(d / 30)}mo`;
}

/** The same short form for a time ahead: "5m", "3h", "2d", "3w"; "now" once it has passed. */
export function until(at: number, now = Date.now()): string {
  return ago(now - (at - now), now);
}

/** "45m", "2h", "2h 14m". */
export function duration(minutes: number): string {
  const v = Math.max(0, Math.round(minutes));
  if (v < 60) return `${v}m`;
  const h = Math.floor(v / 60);
  const rest = v % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

/** "980", "4.2k", "1.3m". */
export function compactNumber(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

/** "0.3h", "12h", "1,748h". */
export function hours(h: number): string {
  if (h < 10) return `${h.toFixed(1).replace(/\.0$/, "")}h`;
  return `${Math.round(h).toLocaleString("en-US")}h`;
}

export type DayPart = "morning" | "afternoon" | "evening" | "night";

export function dayPart(hour: number): DayPart {
  if (hour < 5) return "night";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 22) return "evening";
  return "night";
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "wednesday · 2 dec 2026". */
export function longDate(d: Date): string {
  return `${DAYS[d.getDay()]} · ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "03:25", "03:25:09", "3:25 am". */
export function clockTime(d: Date, { seconds = false, hour12 = false } = {}): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = d.getHours();
  const hh = hour12 ? String(h % 12 || 12) : pad(h);
  const time = `${hh}:${pad(d.getMinutes())}${seconds ? `:${pad(d.getSeconds())}` : ""}`;
  return hour12 ? `${time} ${h >= 12 ? "pm" : "am"}` : time;
}

/** "+1h 20m", "−35m", "new" for this week against last week, in minutes. */
export function change(minutes: number, previous: number): string {
  if (!previous) return "new";
  const d = Math.round(minutes - previous);
  if (Math.abs(d) < 1) return "same";
  return `${d > 0 ? "+" : "−"}${duration(Math.abs(d))}`;
}

/** One of five accent colours, picked the same way for the same name every time. */
export function hueOf(name: string): number {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 5;
}

/**
 * Colours for a set of names shown together: each keeps its own hue unless an
 * earlier name took it, then gets the next free one, so up to five never clash.
 */
export function hues(names: readonly string[]): Map<string, number> {
  const out = new Map<string, number>();
  const used = new Set<number>();
  for (const n of names) {
    if (out.has(n)) continue;
    let h = hueOf(n);
    for (let i = 0; i < 5 && used.has(h); i++) h = (h + 1) % 5;
    out.set(n, h);
    used.add(h);
  }
  return out;
}

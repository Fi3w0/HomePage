import type { Widget } from "../../../shared/api.ts";
import { SEARCH_PROVIDERS, type WidgetOptions } from "../../../shared/widgets.ts";

// One-time import of the v1 settings that lived in this browser's localStorage
// (home-page.settings.v4, or v3 before it): quicklinks, name and note, clock
// and search options. v2 runs on the same domain, so the page can read them.

export const V1_KEYS = ["home-page.settings.v4", "home-page.settings.v3"] as const;
export const DONE_KEY = "home-page.v2-imported";

interface V1Settings {
  name?: unknown;
  dek?: unknown;
  seconds?: unknown;
  hour12?: unknown;
  searchProvider?: unknown;
  searchHistory?: unknown;
  quicklinks?: unknown;
}

export function readV1(storage: Pick<Storage, "getItem">): V1Settings | null {
  if (storage.getItem(DONE_KEY)) return null;
  for (const key of V1_KEYS) {
    try {
      const v = JSON.parse(storage.getItem(key) ?? "null") as V1Settings | null;
      if (v && typeof v === "object") return v;
    } catch {}
  }
  return null;
}

/** Option changes per widget id for the widgets on the board that v1 settings map onto. */
export function v1Patches(
  v1: V1Settings,
  widgets: readonly Widget[],
): { id: string; options: WidgetOptions }[] {
  const out: { id: string; options: WidgetOptions }[] = [];
  const clock = widgets.find((w) => w.type === "clock");
  if (clock) {
    const o: WidgetOptions = {};
    if (typeof v1.name === "string" && v1.name.trim()) o.name = v1.name.trim().slice(0, 120);
    if (typeof v1.dek === "string") o.note = v1.dek.slice(0, 120);
    if (typeof v1.seconds === "boolean") o.seconds = v1.seconds;
    if (typeof v1.hour12 === "boolean") o.hour12 = v1.hour12;
    if (Object.keys(o).length) out.push({ id: clock.id, options: o });
  }
  const search = widgets.find((w) => w.type === "search");
  if (search) {
    const o: WidgetOptions = {};
    if (typeof v1.searchProvider === "string" && SEARCH_PROVIDERS.some((p) => p.value === v1.searchProvider))
      o.provider = v1.searchProvider;
    if (typeof v1.searchHistory === "boolean") o.history = v1.searchHistory;
    if (Object.keys(o).length) out.push({ id: search.id, options: o });
  }
  const links = widgets.find((w) => w.type === "links");
  if (links && Array.isArray(v1.quicklinks)) {
    const list = v1.quicklinks
      .filter(
        (l): l is { label: string; url: string; color?: string } =>
          !!l && typeof l === "object" && typeof l.label === "string" && typeof l.url === "string",
      )
      .map((l) => ({
        label: l.label.slice(0, 40),
        url: l.url,
        color: typeof l.color === "string" ? l.color : "#888888",
      }));
    if (list.length) out.push({ id: links.id, options: { links: list } });
  }
  return out;
}

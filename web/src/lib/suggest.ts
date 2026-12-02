import type { Site } from "../../../shared/extension.ts";

// Builds the search box's menu from its sources: past searches, the search
// engine's suggestions, browser history and top sites.

export type Suggestion =
  | { kind: "search"; text: string; past: boolean }
  | { kind: "site"; title: string; url: string; top: boolean };

export interface Sources {
  query: string;
  searches: string[];
  engine: string[];
  history: Site[];
  top: Site[];
}

export const LIMITS = { searches: 3, engine: 5, history: 4, top: 6, total: 10 };

const norm = (s: string) => s.trim().toLowerCase();

/** A site's address without the scheme, the "www." and a trailing slash, for showing and comparing. */
export const shortUrl = (url: string) =>
  url
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");

/**
 * The menu: with an empty box, top sites then recent searches; while typing,
 * matching past searches, then the engine's suggestions, then history. No
 * duplicates, and never the text already in the box.
 */
export function suggestions({ query, searches, engine, history, top }: Sources): Suggestion[] {
  const q = norm(query);
  const seenText = new Set([q]);
  const seenUrl = new Set<string>();
  const out: Suggestion[] = [];
  const addText = (text: string, past: boolean) => {
    const key = norm(text);
    if (!key || seenText.has(key)) return;
    seenText.add(key);
    out.push({ kind: "search", text, past });
  };
  const addSite = (site: Site, isTop: boolean) => {
    const key = shortUrl(site.url).toLowerCase();
    if (seenUrl.has(key)) return;
    seenUrl.add(key);
    out.push({ kind: "site", title: site.title || shortUrl(site.url), url: site.url, top: isTop });
  };

  if (!q) {
    for (const s of top.slice(0, LIMITS.top)) addSite(s, true);
    for (const s of searches.slice(0, LIMITS.searches)) addText(s, true);
    return out.slice(0, LIMITS.total);
  }
  for (const s of searches.filter((s) => norm(s).includes(q)).slice(0, LIMITS.searches)) addText(s, true);
  for (const s of engine.slice(0, LIMITS.engine)) addText(s, false);
  for (const s of history.slice(0, LIMITS.history)) addSite(s, false);
  return out.slice(0, LIMITS.total);
}

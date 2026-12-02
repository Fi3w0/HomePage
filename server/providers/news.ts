import { bool, getJson, num, type Provider, type ProviderContext, ProviderError, strings } from "./types.ts";

export interface NewsItem {
  title: string;
  url: string;
  source: string;
  /** Publish time, ms since epoch; 0 when the feed did not say. */
  at: number;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1] === "x" || e[1] === "X" ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

const tag = (xml: string, name: string) =>
  xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"))?.[1];

/** Parses RSS <item> and Atom <entry> elements. */
export function parseFeed(xml: string, source: string): NewsItem[] {
  const out: NewsItem[] = [];
  for (const m of xml.matchAll(/<(item|entry)[\s>]([\s\S]*?)<\/\1>/gi)) {
    const inner = m[2] ?? "";
    const title = decode(tag(inner, "title") ?? "");
    const link =
      decode(tag(inner, "link") ?? "") ||
      inner.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i)?.[1] ||
      inner.match(/<link[^>]*href="([^"]+)"/i)?.[1] ||
      "";
    const date = decode(tag(inner, "pubDate") ?? tag(inner, "published") ?? tag(inner, "updated") ?? "");
    const at = date ? Date.parse(date) : Number.NaN;
    if (title && /^https?:\/\//i.test(link))
      out.push({ title, url: link, source, at: Number.isFinite(at) ? at : 0 });
  }
  return out;
}

function sourceName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^(www|feeds?|rss)\./, "").replace(/\.(com|net|org|io|dev)$/, "");
  } catch {
    return "feed";
  }
}

async function fetchFeed(ctx: ProviderContext, url: string): Promise<NewsItem[]> {
  if (!/^https?:\/\//i.test(url)) return [];
  try {
    const res = await ctx.fetch(url, {
      signal: ctx.signal,
      headers: { "user-agent": "homepage-rss", accept: "application/rss+xml,application/atom+xml,text/xml" },
    });
    if (!res.ok) return [];
    return parseFeed(await res.text(), sourceName(url));
  } catch {
    return [];
  }
}

async function hackerNews(ctx: ProviderContext, n: number): Promise<NewsItem[]> {
  try {
    const ids = await getJson<number[]>(
      ctx,
      "Hacker News",
      "https://hacker-news.firebaseio.com/v0/topstories.json",
    );
    const items = await Promise.all(
      ids
        .slice(0, n + 5)
        .map((id) =>
          getJson<{ title?: string; url?: string; time?: number }>(
            ctx,
            "Hacker News",
            `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
          ).catch(() => null),
        ),
    );
    return items
      .filter((d): d is { title: string; url: string; time?: number } => !!d?.title && !!d.url)
      .slice(0, n)
      .map((d) => ({ title: d.title, url: d.url, source: "hn", at: (d.time ?? 0) * 1000 }));
  } catch {
    return [];
  }
}

export const news: Provider<{ items: NewsItem[] }> = {
  id: "news",
  ttlMs: 15 * 60_000,
  requires: () => [],
  async fetch(options, ctx) {
    const count = num(options, "count", 8);
    const feeds = strings(options, "feeds");
    const results = await Promise.all([
      bool(options, "hn", false) ? hackerNews(ctx, count) : Promise.resolve([]),
      ...feeds.map((f) => fetchFeed(ctx, f)),
    ]);
    const seen = new Set<string>();
    const items = results
      .flat()
      .filter((i) => !seen.has(i.title) && seen.add(i.title))
      .sort((a, b) => b.at - a.at)
      .slice(0, count);
    if (!items.length) throw new ProviderError("upstream", "No feed answered");
    return { items };
  },
};

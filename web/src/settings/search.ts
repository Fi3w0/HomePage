import type { Board, Widget } from "../../../shared/api.ts";
import { WIDGET_BY_TYPE } from "../../../shared/widgets.ts";
import { PAGES, pagePath, widgetPath } from "./pages.ts";

// Settings search: pages, and every option of every widget, by label and hint.

export interface SearchEntry {
  title: string;
  /** Where it is, shown under the title. */
  where: string;
  path: string;
  terms: string;
}

export function buildIndex(widgets: readonly Widget[], boards: readonly Board[]): SearchEntry[] {
  const boardName = new Map(boards.map((b) => [b.id, b.name]));
  const out: SearchEntry[] = PAGES.map((p) => ({
    title: p.title,
    where: "page",
    path: pagePath(p.id),
    terms: `${p.title} ${p.description} ${p.keywords ?? ""}`,
  }));
  for (const w of widgets) {
    const type = WIDGET_BY_TYPE.get(w.type);
    if (!type) continue;
    const where = `${type.label} · ${boardName.get(w.boardId) ?? w.boardId}`;
    out.push({
      title: type.label,
      where: "widget",
      path: widgetPath(w.id),
      terms: `${type.label} ${w.type}`,
    });
    for (const f of type.options) {
      out.push({
        title: f.label,
        where,
        path: `${widgetPath(w.id)}#opt-${f.key}`,
        terms: `${f.label} ${f.hint ?? ""} ${type.label}`,
      });
    }
  }
  return out;
}

/** Entries matching every word of the query, best first: title starts, title contains, then the rest. */
export function search(index: readonly SearchEntry[], query: string, limit = 12): SearchEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const score = (e: SearchEntry) => {
    const title = e.title.toLowerCase();
    const first = words[0] as string;
    return title.startsWith(first) ? 0 : title.includes(first) ? 1 : 2;
  };
  return index
    .filter((e) => {
      const terms = `${e.title} ${e.terms}`.toLowerCase();
      return words.every((w) => terms.includes(w));
    })
    .map((e, i) => ({ e, s: score(e), i }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.e);
}

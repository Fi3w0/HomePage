// The protocol between the board and the companion browser extension.
//
// The page and the extension's content script share a window, so they talk
// with window.postMessage. Every message carries a `channel` tag; replies carry
// the request's id. The content script passes requests on to the extension's
// background, which answers from browser history, top sites or the search
// engine. Nothing here goes to the HomePage server.

export const PAGE = "homepage:page";
export const EXT = "homepage:extension";

/** Engines the extension can fetch suggestions from. */
export type SuggestEngine = "google" | "duckduckgo" | "brave";

export type Request =
  | { kind: "hello" }
  | { kind: "suggest"; query: string; engine: SuggestEngine }
  | { kind: "history"; query: string }
  | { kind: "top" };

export interface Site {
  title: string;
  url: string;
}

/** What the extension offers, as set in its options. */
export interface Features {
  suggest: boolean;
  history: boolean;
  top: boolean;
  /** Past searches stay in the page; the extension only says whether to show them. */
  searches: boolean;
}

export type Answer =
  | { kind: "hello"; features: Features; version: string }
  | { kind: "suggest"; items: string[] }
  | { kind: "history"; items: Site[] }
  | { kind: "top"; items: Site[] }
  | { kind: "error"; message: string };

export interface PageMessage {
  channel: typeof PAGE;
  id: number;
  request: Request;
}

export interface ExtensionMessage {
  channel: typeof EXT;
  id: number;
  answer: Answer;
}

export const QUERY_MAX = 200;
export const ITEMS_MAX = 8;

const ENGINES: readonly SuggestEngine[] = ["google", "duckduckgo", "brave"];

/** The search widget's provider as a suggestion engine; Startpage has no public one, so DuckDuckGo stands in. */
export function suggestEngine(provider: string): SuggestEngine {
  return (ENGINES as readonly string[]).includes(provider) ? (provider as SuggestEngine) : "duckduckgo";
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const query = (v: unknown) => (typeof v === "string" && v.trim() ? v.slice(0, QUERY_MAX) : null);

/** A well-formed request from the page, or null. The content script drops anything else. */
export function readRequest(data: unknown): PageMessage | null {
  if (!isObject(data) || data.channel !== PAGE || typeof data.id !== "number") return null;
  const r = data.request;
  if (!isObject(r)) return null;
  const id = data.id;
  switch (r.kind) {
    case "hello":
    case "top":
      return { channel: PAGE, id, request: { kind: r.kind } };
    case "history": {
      const q = query(r.query);
      return q ? { channel: PAGE, id, request: { kind: "history", query: q } } : null;
    }
    case "suggest": {
      const q = query(r.query);
      const engine = ENGINES.find((e) => e === r.engine);
      return q && engine ? { channel: PAGE, id, request: { kind: "suggest", query: q, engine } } : null;
    }
    default:
      return null;
  }
}

const safeUrl = (u: unknown) => typeof u === "string" && /^https?:\/\//i.test(u) && u.length <= 2000;

/** Sites as the page may show them: http(s) only, trimmed, capped. */
export function cleanSites(list: unknown): Site[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((s): s is { url: string; title?: unknown } => isObject(s) && safeUrl(s.url))
    .slice(0, ITEMS_MAX)
    .map((s) => ({ url: s.url, title: typeof s.title === "string" ? s.title.slice(0, 200) : "" }));
}

/** Suggestions from an engine's answer: the OpenSearch shape ["query", ["a", "b", ...]]. */
export function cleanSuggestions(body: unknown): string[] {
  if (!Array.isArray(body) || !Array.isArray(body[1])) return [];
  return (body[1] as unknown[])
    .filter((s): s is string => typeof s === "string" && s.length > 0)
    .slice(0, ITEMS_MAX)
    .map((s) => s.slice(0, QUERY_MAX));
}

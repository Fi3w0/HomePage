import type { IconName } from "./shell/icons.ts";

// Every settings page, grouped into the halls of the sidebar. Search, the
// breadcrumb and the Related chips all read from here.

export interface PageInfo {
  id: string;
  hall: string;
  title: string;
  description: string;
  /** Extra words that should find this page in search. */
  keywords?: string;
  related?: string[];
}

export interface Hall {
  id: string;
  label: string;
  icon: IconName;
  pages: string[];
}

export const PAGES: readonly PageInfo[] = [
  {
    id: "overview",
    hall: "overview",
    title: "Overview",
    description: "What the dashboard shows, which data sources work, and where to go next.",
    keywords: "status providers keys env",
    related: ["layout", "widgets", "privacy"],
  },
  {
    id: "boards",
    hall: "boards",
    title: "Boards",
    description: "Pages of the dashboard. The start board opens first; tabs switch between them.",
    keywords: "tabs pages rename reorder start add delete",
    related: ["layout", "identity"],
  },
  {
    id: "layout",
    hall: "boards",
    title: "Layout",
    description: "Where each widget sits. Edit on the board itself: drag to move, pull the corner to resize.",
    keywords: "grid move resize drag position arrange",
    related: ["boards", "widgets", "privacy"],
  },
  {
    id: "themes",
    hall: "look",
    title: "Fronts & themes",
    description:
      "Pick a front, start from a preset, save your own themes, and import or export Abyssal theme files.",
    keywords: "theme front skin palette preset import export abyssal night lumen ambient",
    related: ["colours", "type-shape", "effects"],
  },
  {
    id: "colours",
    hall: "look",
    title: "Colours",
    description:
      "Every colour of the current theme, a palette generator, and a contrast check that can fix what's hard to read.",
    keywords: "color colour palette accent contrast generate hex",
    related: ["themes", "type-shape"],
  },
  {
    id: "type-shape",
    hall: "look",
    title: "Type & shape",
    description: "Fonts, text sizes, spacing, corners, borders and card surfaces.",
    keywords: "font size spacing density radius corners border brackets opacity blur shadow glow",
    related: ["colours", "effects"],
  },
  {
    id: "effects",
    hall: "look",
    title: "Effects & layout",
    description: "Background, wallpaper, marine snow and other effects, motion, and the board grid.",
    keywords: "background wallpaper aurora snow shafts grain scanlines motion grid columns row width",
    related: ["type-shape", "layout"],
  },
  {
    id: "widgets",
    hall: "widgets",
    title: "All widgets",
    description: "Every widget on every board. Open one to change what it shows.",
    keywords: "add remove options cards",
    related: ["layout", "search-links", "privacy"],
  },
  {
    id: "search-links",
    hall: "widgets",
    title: "Search & links",
    description: "The search bar's engine and bangs, and the quicklinks row.",
    keywords: "duckduckgo google brave startpage bangs quicklinks bookmarks",
    related: ["widgets", "identity"],
  },
  {
    id: "privacy",
    hall: "privacy",
    title: "Privacy",
    description: "Private widgets are left out for visitors: not even their type is sent.",
    keywords: "private public hide visitors",
    related: ["widgets", "layout", "account"],
  },
  {
    id: "identity",
    hall: "you",
    title: "Identity",
    description: "The page title, the greeting and which board opens first.",
    keywords: "name title greeting clock start board",
    related: ["boards", "search-links"],
  },
  {
    id: "account",
    hall: "you",
    title: "Account",
    description:
      "Signing in and out: Discord, and the recovery password. Both are set in the server's environment.",
    keywords: "login logout sign password session discord oauth",
    related: ["privacy"],
  },
];

export const HALLS: readonly Hall[] = [
  { id: "overview", label: "overview", icon: "overview", pages: ["overview"] },
  { id: "look", label: "look", icon: "look", pages: ["themes", "colours", "type-shape", "effects"] },
  { id: "boards", label: "boards", icon: "boards", pages: ["boards", "layout"] },
  { id: "widgets", label: "widgets", icon: "widgets", pages: ["widgets", "search-links"] },
  { id: "privacy", label: "privacy", icon: "privacy", pages: ["privacy"] },
  { id: "you", label: "you", icon: "you", pages: ["identity", "account"] },
];

export const PAGE_BY_ID: ReadonlyMap<string, PageInfo> = new Map(PAGES.map((p) => [p.id, p]));
export const HALL_BY_ID: ReadonlyMap<string, Hall> = new Map(HALLS.map((h) => [h.id, h]));

export type Route = { page: string; widget?: string };

/** The page a settings path points at; unknown paths fall back to the overview. */
export function parseRoute(path: string): Route {
  const parts = path
    .replace(/^\/settings\/?/, "")
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  if (parts[0] === "widget" && parts[1]) return { page: "widget", widget: parts[1] };
  return { page: parts[0] && PAGE_BY_ID.has(parts[0]) ? parts[0] : "overview" };
}

export const pagePath = (id: string) => (id === "overview" ? "/settings" : `/settings/${id}`);
export const widgetPath = (id: string) => `/settings/widget/${encodeURIComponent(id)}`;

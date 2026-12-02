// The widget catalog: every widget type, its default size and its options.
// The server validates stored options with these schemas and the settings app
// generates each widget's form from them.

export type OptionValue = string | number | boolean | string[] | Link[];

export interface Link {
  label: string;
  url: string;
  color: string;
}

interface Base {
  key: string;
  label: string;
  hint?: string;
}

export type OptionField =
  | (Base & { kind: "text"; default: string; maxLength: number; placeholder?: string })
  | (Base & { kind: "number"; default: number; min: number; max: number; step: number })
  | (Base & { kind: "toggle"; default: boolean })
  | (Base & { kind: "select"; default: string; choices: readonly { value: string; label: string }[] })
  | (Base & {
      kind: "list";
      default: string[];
      maxItems: number;
      itemMaxLength: number;
      placeholder?: string;
    })
  | (Base & { kind: "links"; default: Link[]; maxItems: number });

export interface WidgetType {
  type: string;
  label: string;
  /** Provider id that feeds this widget, if it shows remote data. */
  provider?: string;
  size: { w: number; h: number };
  minSize: { w: number; h: number };
  privateByDefault?: boolean;
  options: readonly OptionField[];
}

const text = (key: string, label: string, def = "", hint?: string, maxLength = 120): OptionField => ({
  key,
  label,
  kind: "text",
  default: def,
  maxLength,
  hint,
});
const number = (
  key: string,
  label: string,
  def: number,
  min: number,
  max: number,
  step = 1,
): OptionField => ({
  key,
  label,
  kind: "number",
  default: def,
  min,
  max,
  step,
});
const toggle = (key: string, label: string, def: boolean, hint?: string): OptionField => ({
  key,
  label,
  kind: "toggle",
  default: def,
  hint,
});
const list = (key: string, label: string, def: string[], hint?: string, maxItems = 30): OptionField => ({
  key,
  label,
  kind: "list",
  default: def,
  maxItems,
  itemMaxLength: 300,
  hint,
});

const ENV_FALLBACK = "empty uses the server default";

export const SEARCH_PROVIDERS = [
  { value: "duckduckgo", label: "DuckDuckGo" },
  { value: "brave", label: "Brave Search" },
  { value: "startpage", label: "Startpage" },
  { value: "google", label: "Google" },
] as const;

export const DEFAULT_LINKS: Link[] = [
  { label: "github", url: "https://github.com", color: "#a78bfa" },
  { label: "youtube", url: "https://youtube.com", color: "#ef4444" },
  { label: "reddit", url: "https://reddit.com", color: "#fb923c" },
  { label: "mail", url: "https://mail.google.com", color: "#60a5fa" },
  { label: "claude", url: "https://claude.ai", color: "#d97706" },
  { label: "twitch", url: "https://twitch.tv", color: "#c084fc" },
  { label: "hn", url: "https://news.ycombinator.com", color: "#f97316" },
];

export const WIDGET_TYPES: readonly WidgetType[] = [
  {
    type: "clock",
    label: "Greeting and clock",
    size: { w: 12, h: 2 },
    minSize: { w: 2, h: 1 },
    options: [
      text("name", "Name", "fiw"),
      text("note", "Note", "", "one line under the greeting"),
      toggle("greeting", "Show greeting", true),
      toggle("seconds", "Show seconds", false),
      toggle("hour12", "12-hour clock", false),
      toggle("date", "Show date", true),
    ],
  },
  {
    type: "search",
    label: "Search",
    size: { w: 12, h: 1 },
    minSize: { w: 3, h: 1 },
    options: [
      {
        key: "provider",
        label: "Search provider",
        kind: "select",
        default: "duckduckgo",
        choices: SEARCH_PROVIDERS,
      },
      toggle("bangs", "Bangs", true, "g, yt, gh, w, r, map, npm, so, mdn"),
      toggle("history", "Remember searches", false, "stored in this browser only"),
      text("placeholder", "Placeholder", "Search or enter an address"),
    ],
  },
  {
    type: "links",
    label: "Quicklinks",
    size: { w: 12, h: 1 },
    minSize: { w: 2, h: 1 },
    options: [
      { key: "links", label: "Links", kind: "links", default: DEFAULT_LINKS, maxItems: 40 },
      toggle("newTab", "Open in a new tab", false),
    ],
  },
  {
    type: "github",
    label: "GitHub",
    provider: "github",
    size: { w: 4, h: 6 },
    minSize: { w: 2, h: 2 },
    options: [
      text("user", "User", "", ENV_FALLBACK, 39),
      number("weeks", "Heatmap weeks", 14, 4, 53),
      number("commits", "Recent commits", 6, 0, 15),
    ],
  },
  {
    type: "music",
    label: "Music (ListenBrainz)",
    provider: "listenbrainz",
    size: { w: 4, h: 6 },
    minSize: { w: 2, h: 2 },
    options: [
      text("user", "ListenBrainz user", "", ENV_FALLBACK, 64),
      number("recent", "Recent tracks", 12, 0, 25),
      toggle(
        "discordNow",
        "Now playing from Discord",
        true,
        "Live, from the Spotify status Discord shows (link Spotify in Discord's Connections). Falls back to ListenBrainz, whose Spotify import can run an hour behind.",
      ),
    ],
  },
  {
    type: "discord",
    label: "Discord presence",
    provider: "discord",
    size: { w: 4, h: 6 },
    minSize: { w: 2, h: 2 },
    privateByDefault: true,
    options: [text("userId", "User ID", "", ENV_FALLBACK, 24), number("history", "History rows", 4, 0, 12)],
  },
  {
    type: "docker",
    label: "Docker",
    provider: "docker",
    size: { w: 6, h: 6 },
    minSize: { w: 2, h: 2 },
    privateByDefault: true,
    options: [
      toggle("stats", "CPU and RAM totals", true),
      toggle("stopped", "Show stopped containers", true),
      list("hide", "Hidden containers", [], "container names to leave out"),
    ],
  },
  {
    type: "minecraft",
    label: "Minecraft server",
    provider: "minecraft",
    size: { w: 6, h: 4 },
    minSize: { w: 2, h: 2 },
    options: [
      text("host", "Host", "", ENV_FALLBACK, 253),
      number("port", "Port", 25565, 1, 65535),
      text("container", "Docker container", "", "for CPU and RAM bars; empty uses the host name", 128),
    ],
  },
  {
    type: "twitch",
    label: "Twitch",
    provider: "twitch",
    size: { w: 6, h: 6 },
    minSize: { w: 2, h: 2 },
    options: [
      list("channels", "Channels", [], ENV_FALLBACK, 100),
      toggle("offline", "Show offline channels", true),
    ],
  },
  {
    type: "steam",
    label: "Steam recently played",
    provider: "steam",
    size: { w: 6, h: 7 },
    minSize: { w: 2, h: 3 },
    options: [
      number("count", "Games", 10, 1, 25),
      toggle("achievement", "Last achievement", true),
      toggle(
        "hideAdult",
        "Hide adult-only games",
        true,
        "Skips games the Steam store marks as adult-only; the next game takes their place.",
      ),
    ],
  },
  {
    type: "wishlist",
    label: "Steam wishlist",
    provider: "wishlist",
    size: { w: 6, h: 5 },
    minSize: { w: 2, h: 2 },
    options: [number("count", "Games", 10, 1, 15), toggle("salesOnly", "Only discounted", false)],
  },
  {
    type: "freegames",
    label: "Free games",
    provider: "freegames",
    size: { w: 6, h: 4 },
    minSize: { w: 2, h: 2 },
    options: [
      toggle("steam", "Steam", true, "Games 100% off on Steam, free to keep"),
      toggle("epic", "Epic Games", true, "Epic's weekly free games"),
      toggle("gog", "GOG", true, "Games discounted to free on GOG"),
      toggle("upcoming", "Show what's next", true, "Free games a store has announced for later (Epic does)"),
    ],
  },
  {
    type: "news",
    label: "News",
    provider: "news",
    size: { w: 6, h: 5 },
    minSize: { w: 2, h: 2 },
    options: [
      text("title", "Title", "tech"),
      list("feeds", "RSS feeds", [
        "https://feeds.arstechnica.com/arstechnica/index",
        "https://www.theverge.com/rss/index.xml",
      ]),
      toggle("hn", "Hacker News top stories", true),
      number("count", "Items", 8, 1, 20),
    ],
  },
  {
    type: "note",
    label: "Note",
    size: { w: 3, h: 3 },
    minSize: { w: 1, h: 1 },
    options: [text("text", "Text", "", undefined, 4000)],
  },
];

export const WIDGET_BY_TYPE: ReadonlyMap<string, WidgetType> = new Map(WIDGET_TYPES.map((w) => [w.type, w]));

export type WidgetOptions = Record<string, OptionValue>;

export function defaultOptions(type: WidgetType): WidgetOptions {
  const out: WidgetOptions = {};
  for (const f of type.options) out[f.key] = structuredClone(f.default);
  return out;
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const LINK_URL = /^(?:https?:\/\/|\/)[^\s"'<>\\]{0,1999}$/i;

function cleanOption(field: OptionField, value: unknown): OptionValue | undefined {
  switch (field.kind) {
    case "text":
      return typeof value === "string" ? value.slice(0, field.maxLength) : undefined;
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        ? Math.min(field.max, Math.max(field.min, value))
        : undefined;
    case "toggle":
      return typeof value === "boolean" ? value : undefined;
    case "select":
      return typeof value === "string" && field.choices.some((c) => c.value === value) ? value : undefined;
    case "list":
      if (!Array.isArray(value)) return undefined;
      return value
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim().slice(0, field.itemMaxLength))
        .filter(Boolean)
        .slice(0, field.maxItems);
    case "links":
      if (!Array.isArray(value)) return undefined;
      return value
        .filter(
          (l): l is Link =>
            !!l && typeof l === "object" && typeof l.label === "string" && typeof l.url === "string",
        )
        .filter((l) => LINK_URL.test(l.url))
        .map((l) => ({
          label: l.label.slice(0, 40),
          url: l.url,
          color: typeof l.color === "string" && HEX.test(l.color) ? l.color : "#888888",
        }))
        .slice(0, field.maxItems);
  }
}

/** Merges input over the current options, keeping only valid values for known fields. */
export function cleanOptions(type: WidgetType, input: unknown, current: WidgetOptions): WidgetOptions {
  const out: WidgetOptions = { ...defaultOptions(type), ...current };
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  const record = input as Record<string, unknown>;
  for (const field of type.options) {
    if (!(field.key in record)) continue;
    const clean = cleanOption(field, record[field.key]);
    if (clean !== undefined) out[field.key] = clean;
  }
  return out;
}

import type {
  DiscordMemory,
  FeedData,
  FreeGame,
  FreeGameStore,
  MusicMemory,
  NewsItem,
  Streamer,
  WishlistItem,
} from "../../shared/feeds.ts";
import type { WidgetOptions } from "../../shared/widgets.ts";
import { cover, storeUrl } from "./steam.ts";
import { bool, num, type Provider } from "./types.ts";

// Fixture data for DEMO=1: every provider answers with made-up but realistic
// data, so the board can be built and screenshotted without API keys.
// Never meant for production; the server warns loudly when it is on.

const MIN = 60_000;

/** A flat SVG tile as a data URL, standing in for avatars, album art and stream previews. */
function tile(label: string, from: string, to: string, w = 64, h = 64): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><text x="${w / 2}" y="${h / 2 + 9}" font-family="monospace" font-size="24" font-weight="700" fill="#fff" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function heatmap(weeks: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < weeks * 7; i++)
    out.push([0, 1, 2, 1, 3, 0, 2, 4, 1, 0, 2, 3][(i * 7 + (i >> 3)) % 12] ?? 0);
  return out;
}

const STREAMERS: Streamer[] = [
  {
    login: "tidecaster",
    name: "TideCaster",
    avatar: tile("T", "#0e7490", "#164e63"),
    live: true,
    game: "Subnautica 2",
    title: "first dive into the deep biome, no spoilers",
    viewers: 4210,
    uptime: 134,
    preview: tile("live", "#0e7490", "#0b1324", 160, 90),
  },
  {
    login: "kelpcode",
    name: "kelpcode",
    avatar: tile("K", "#15803d", "#14532d"),
    live: true,
    game: "Software and Game Development",
    title: "writing a wayland compositor in rust, day 41",
    viewers: 318,
    uptime: 47,
    preview: tile("live", "#15803d", "#0b1324", 160, 90),
  },
  {
    login: "ember_vent",
    name: "Ember_Vent",
    avatar: tile("E", "#c2410c", "#7c2d12"),
    live: false,
    game: "Terraria",
    title: "calamity death mode, attempt 12",
  },
  {
    login: "lanternfish",
    name: "Lanternfish",
    avatar: tile("L", "#6d28d9", "#312e81"),
    live: false,
    game: "Just Chatting",
    title: "late night coffee and chat",
  },
  {
    login: "reefwalker",
    name: "reefwalker",
    avatar: tile("R", "#be185d", "#831843"),
    live: false,
    game: "Minecraft",
    title: "building the trench base",
  },
];

const WISHLIST: WishlistItem[] = [
  [1145360, "Hades II", "€29.99", null, null, false],
  [1966720, "Lethal Company", "€7.99", "€9.99", 20, false],
  [2379780, "Balatro", "€11.24", "€14.99", 25, false],
  [892970, "Valheim", "€19.99", null, null, false],
  [1794680, "Vampire Survivors", "€3.49", "€4.99", 30, false],
  [2246340, "Monster Hunter Wilds", null, null, null, true],
  [1086940, "Baldur's Gate 3", "€47.99", "€59.99", 20, false],
  [1675200, "Steam Deck Dock", "€89.00", null, null, false],
].map(([appid, name, price, priceOriginal, discount, unreleased]) => ({
  appid: appid as number,
  name: name as string,
  cover: cover(appid as number),
  url: storeUrl(appid as number),
  price: price as string | null,
  priceOriginal: priceOriginal as string | null,
  discount: discount as number | null,
  unreleased: unreleased as boolean,
}));

const TECH: [string, string, number][] = [
  ["HN", "Show HN: a tiny SQLite extension for vector search", 40],
  ["Ars Technica", "The next Rust release makes async closures stable", 95],
  ["The Verge", "Valve quietly updates SteamOS with a new compositor", 130],
  ["HN", "Why Wayland finally won on the desktop", 180],
  ["Ars Technica", "Researchers map the deepest hydrothermal vents yet", 260],
  ["The Verge", "A new e-ink monitor aimed at programmers", 320],
  ["HN", "Bun 2.0 ships a built-in Postgres client", 400],
  ["Ars Technica", "How a 30-year-old protocol still runs the internet", 520],
  ["HN", "Writing a Minecraft server in 4,000 lines of Go", 640],
  ["The Verge", "The best mechanical keyboards of the year", 800],
];

const GAMES: [string, string, number][] = [
  ["PC Gamer", "Terraria's final update gets a release window", 55],
  ["Rock Paper Shotgun", "The best cozy games to play this winter", 150],
  ["Eurogamer", "Deadlock opens its doors to everyone", 240],
  ["PC Gamer", "Steam Next Fest: twenty demos worth your time", 330],
  ["Rock Paper Shotgun", "Hades II leaves early access next month", 470],
  ["Eurogamer", "Digital Foundry tests the new handheld chips", 600],
];

function newsItems(options: WidgetOptions): NewsItem[] {
  const games = !bool(options, "hn", true);
  const now = Date.now();
  return (games ? GAMES : TECH).slice(0, num(options, "count", 8)).map(([source, title, ago]) => ({
    source,
    title,
    url: "https://example.com/",
    at: now - ago * MIN,
  }));
}

const FIXTURES: { [K in keyof FeedData]: (options: WidgetOptions) => FeedData[K] } = {
  github: (o) => ({
    user: "Fi3w0",
    today: 7,
    week: 41,
    streak: 23,
    heatmap: heatmap(num(o, "weeks", 14)),
    commits: [
      ["fix: keep the clock aligned with the tabs", "homepage", 25],
      ["feat: add marine snow to the abyssal front", "abyssal-shell", 140],
      ["refactor: split the wave config parser", "TideWM", 310],
      ["fix: restore pipewire links after resume", "fiw-soundpad", 600],
      ["docs: describe the scorium conformance suite", "scorium-spec", 1500],
      ["feat: add rift decay to limbo rooms", "project-timeless", 2900],
    ]
      .slice(0, num(o, "commits", 6))
      .map(([message, repo, ago], i) => ({
        sha: `a1b2c3${i}`,
        message: message as string,
        repo: `Fi3w0/${repo}`,
        url: "https://github.com/",
        branch: "main",
        at: new Date(Date.now() - (ago as number) * MIN).toISOString(),
      })),
  }),
  listenbrainz: (o) => ({
    user: "fiw",
    now: {
      song: "Abyssal Plain",
      artist: "Lowtide",
      album: "Hadal Zone",
      art: tile("♪", "#7c3aed", "#db2777"),
    },
    recent: [
      ["Pressure", "Lowtide", 6],
      ["Bioluminescence", "Kelp Choir", 11],
      ["Thermocline", "Lowtide", 15],
      ["Black Smoker", "Vent Saints", 22],
      ["Marine Snow", "Kelp Choir", 29],
      ["Hadal Zone", "Lowtide", 34],
      ["Siphonophore", "Kelp Choir", 41],
      ["Abyssal Plain", "Lowtide", 47],
      ["Lanternfish", "Vent Saints", 52],
      ["Upwelling", "Kelp Choir", 58],
      ["Brine Pool", "Vent Saints", 64],
      ["Thermocline", "Lowtide", 71],
    ]
      .slice(0, num(o, "recent", 12))
      .map(([song, artist, ago], i) => ({
        song: song as string,
        artist: artist as string,
        album: "Hadal Zone",
        art: tile(String(i + 1), "#1e3a8a", "#0f766e"),
        playedAt: new Date(Date.now() - (ago as number) * MIN).toISOString(),
      })),
    memory: demoMusicMemory(),
  }),
  discord: (o) => ({
    username: "fiw",
    display_name: "Fiw",
    avatar_url: tile("F", "#334155", "#0f172a"),
    status: "online",
    current_activities: [
      { type: 0, name: "Terraria", details: "Calamity, Death mode", state: "Fighting the Devourer" },
    ],
    last_activity: { type: 0, name: "Terraria", duration: 39, label: "playing", time_ago: "2h ago" },
    recent_activities: [
      [0, "Terraria", 39, "playing", "2h ago"],
      [0, "IntelliJ IDEA", 74, "playing", "5h ago"],
      [2, "Spotify", 120, "listening to", "yesterday"],
      [0, "Deadlock", 51, "playing", "2d ago"],
      [0, "Minecraft", 188, "playing", "3d ago"],
    ]
      .slice(0, num(o, "history", 4))
      .map(([type, name, duration, label, time_ago]) => ({
        type: type as number,
        name: name as string,
        duration: duration as number,
        label: label as string,
        time_ago: time_ago as string,
      })),
    memory: demoDiscordMemory(),
  }),
  docker: (o) => {
    const all = [
      ["traefik", "traefik:v3.3", true, "2mo"],
      ["homepage", "homepage:2.0", true, "3d"],
      ["minecraft-survival", "itzg/minecraft-server:java21", true, "9d"],
      ["discord-presence", "discord-presence:latest", true, "2mo"],
      ["forgejo", "codeberg.org/forgejo/forgejo:10", true, "2mo"],
      ["glances", "nicolargo/glances:latest", true, "2mo"],
      ["portainer", "portainer/portainer-ce:latest", true, "2mo"],
      ["timeless-workshop", "itzg/minecraft-server:java25", false, ""],
    ].map(([name, image, up, uptime]) => ({
      name: name as string,
      image: image as string,
      up: up as boolean,
      uptime: uptime as string,
    }));
    const containers = all.filter(
      (c) => (bool(o, "stopped", true) || c.up) && !(o.hide as string[] | undefined)?.includes(c.name),
    );
    return {
      running: all.filter((c) => c.up).length,
      stopped: all.filter((c) => !c.up).length,
      ...(bool(o, "stats", true) ? { cpu: 23.4, ram: 10.1 } : {}),
      containers,
    };
  },
  minecraft: () => ({
    online: true,
    version: { name: "Paper 1.21.4", protocol: 769 },
    players: {
      online: 3,
      max: 20,
      sample: [
        { name: "Fi3w0", id: "1" },
        { name: "kelpcode", id: "2" },
        { name: "lanternfish", id: "3" },
      ],
    },
    description: "fiw survival · season 4",
    ping_ms: 4,
    cpu: 38,
    ram: 3.6,
    ram_limit: 8,
  }),
  twitch: (o) => (bool(o, "offline", true) ? STREAMERS : STREAMERS.filter((s) => s.live)),
  steam: (o) => {
    const now = Date.now() / 1000;
    const games = [
      [570, "Dota 2", 0.3, 398.7, 0.1],
      [105600, "Terraria", 9.4, 1747.9, 0.2],
      [1062090, "Timberborn", 4.1, 86.2, 1],
      [730, "Counter-Strike 2", 0.1, 185.4, 2],
      [1422450, "Deadlock", null, 292.9, 14],
      [892970, "Valheim", null, 57.3, 28],
      [1086940, "Baldur's Gate 3", null, 141.6, 35],
      [413150, "Stardew Valley", null, 212.4, 41],
      [1145360, "Hades", null, 64.8, 52],
      [367520, "Hollow Knight", null, 48.1, 60],
      [646570, "Slay the Spire", null, 120.5, 75],
      [294100, "RimWorld", null, 330.2, 90],
    ]
      .slice(0, num(o, "count", 10))
      .map(([appid, name, hours2w, hoursTotal, days]) => ({
        appid: appid as number,
        name: name as string,
        hours2w: hours2w as number | null,
        hoursTotal: hoursTotal as number,
        lastPlayed: Math.round(now - (days as number) * 86_400),
        cover: cover(appid as number),
        url: storeUrl(appid as number),
      }));
    return bool(o, "achievement", true) ? { games, achievement: "Terraria · Slayer of Worlds" } : { games };
  },
  wishlist: (o) => {
    const items = bool(o, "salesOnly", false) ? WISHLIST.filter((w) => w.discount) : WISHLIST;
    return { items: items.slice(0, num(o, "count", 10)) };
  },
  news: (o) => ({ items: newsItems(o) }),
  freegames: (o) => {
    const day = 86_400_000;
    const now = Date.now();
    const game = (
      store: FreeGameStore,
      name: string,
      worth: string,
      color: string,
      end: number | null,
      upcoming = false,
    ): FreeGame => ({
      store,
      id: name,
      name,
      cover: tile(name.slice(0, 1), color, "#0b1324", 120, 45),
      url: "https://example.com/",
      worth,
      start: upcoming ? now + 1 * day : null,
      end,
      upcoming,
    });
    const games = [
      game("steam", "Lantern Depths", "$14.99", "#0e7490", null),
      game("epic", "Kelp Forest Tactics", "$19.99", "#334155", now + 1.2 * day),
      game("gog", "Pressure Hull", "$9.99", "#7c2d12", null),
      game("epic", "Hadal Zone", "$24.99", "#1e3a8a", now + 8 * day, true),
    ];
    return {
      games: games.filter((g) => bool(o, g.store, true) && (bool(o, "upcoming", true) || !g.upcoming)),
    };
  },
};

function demoMusicMemory(): MusicMemory {
  const art = (i: number) => tile(String(i + 1), "#1e3a8a", "#0f766e");
  const artists = (list: [string, number][]) => list.map(([name, count]) => ({ name, count }));
  const tracks = (list: [string, string, number][]) =>
    list.map(([song, artist, count], i) => ({ song, artist, count, art: art(i) }));
  return {
    today: 34,
    week: 212,
    streak: 9,
    since: Date.now() - 365 * 24 * 60 * MIN,
    backfilling: false,
    top: {
      week: {
        artists: artists([
          ["Lowtide", 58],
          ["Kelp Choir", 41],
          ["Vent Saints", 27],
          ["We", 19],
          ["DJ ZUP RAlii", 12],
        ]),
        tracks: tracks([
          ["Pressure", "Lowtide", 14],
          ["Алые пожары", "We", 11],
          ["Bioluminescence", "Kelp Choir", 9],
          ["Black Smoker", "Vent Saints", 7],
          ["Thermocline", "Lowtide", 6],
        ]),
      },
      month: {
        artists: artists([
          ["Lowtide", 230],
          ["Kelp Choir", 166],
          ["We", 98],
          ["Vent Saints", 87],
          ["Röyksopp", 54],
        ]),
        tracks: tracks([
          ["Pressure", "Lowtide", 41],
          ["Алые пожары", "We", 38],
          ["Some Resolve", "Röyksopp", 22],
          ["Upwelling", "Kelp Choir", 19],
          ["Hadal Zone", "Lowtide", 17],
        ]),
      },
      year: {
        artists: artists([
          ["Lowtide", 1890],
          ["Kelp Choir", 1204],
          ["Röyksopp", 860],
          ["We", 512],
          ["Vent Saints", 470],
        ]),
        tracks: tracks([
          ["Pressure", "Lowtide", 301],
          ["Some Resolve", "Röyksopp", 188],
          ["Алые пожары", "We", 160],
          ["Marine Snow", "Kelp Choir", 151],
          ["Hadal Zone", "Lowtide", 132],
        ]),
      },
    },
  };
}

function demoDiscordMemory(): DiscordMemory {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const day = start.getTime();
  const now = Date.now();
  // Hours before now, clipped to today, so the timeline has something at any hour.
  const ago = (h: number) => Math.max(day, now - h * 60 * MIN);
  const today = [
    ["IntelliJ IDEA", "playing", 4.6, 3.1],
    ["Spotify", "listening", 4.1, 2.4],
    ["Deadlock", "playing", 2.2, 1.6],
    ["Terraria", "playing", 1.2, 0],
  ]
    .map(([name, kind, from, to]) => ({
      name: name as string,
      kind: kind as string,
      from: ago(from as number),
      to: ago(to as number),
    }))
    .filter((b) => b.to > b.from);
  return {
    dayStart: day,
    today,
    week: [
      { name: "Terraria", kind: "playing", minutes: 742, previous: 515 },
      { name: "IntelliJ IDEA", kind: "playing", minutes: 690, previous: 802 },
      { name: "Spotify", kind: "listening", minutes: 615, previous: 590 },
      { name: "Deadlock", kind: "playing", minutes: 204, previous: 0 },
      { name: "Minecraft", kind: "playing", minutes: 188, previous: 260 },
    ],
    streaks: [
      { name: "Terraria", days: 6 },
      { name: "IntelliJ IDEA", days: 4 },
    ],
    since: Date.now() - 40 * 24 * 60 * MIN,
  };
}

/** The same provider with its fetch answered from fixtures and no env needed. */
export function demoProvider(provider: Provider): Provider {
  const fixture = FIXTURES[provider.id as keyof FeedData];
  if (!fixture) return provider;
  return { ...provider, ttlMs: 5 * MIN, requires: () => [], fetch: async (options) => fixture(options) };
}

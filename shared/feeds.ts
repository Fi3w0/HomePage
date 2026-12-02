// What each provider sends to the browser, shared by server and web.

export interface GithubCommit {
  sha: string;
  message: string;
  repo: string;
  url: string;
  branch: string;
  at?: string;
}

export interface GithubActivity {
  user: string;
  today: number;
  week: number;
  streak: number;
  /** One level 0-4 per day, oldest first, `weeks * 7` long. */
  heatmap: number[];
  commits: GithubCommit[];
}

export interface Track {
  song: string;
  artist: string;
  album: string;
  art: string;
  url?: string;
  /** ISO time it was played; absent for the track playing now. */
  playedAt?: string;
}

export interface MusicData {
  user: string;
  now: Track | null;
  recent: Track[];
  /** What the server remembers of past listens; absent until it has some. */
  memory?: MusicMemory;
}

export interface TopArtist {
  name: string;
  count: number;
}

export interface TopTrack {
  song: string;
  artist: string;
  art: string;
  count: number;
}

export type MemoryRange = "week" | "month" | "year";

export interface MusicMemory {
  today: number;
  week: number;
  /** Days in a row with at least one listen, ending today (or yesterday). */
  streak: number;
  top: Record<MemoryRange, { artists: TopArtist[]; tracks: TopTrack[] }>;
  /** Oldest listen remembered, ms since epoch. */
  since: number;
  /** True while the past year is still being filled in. */
  backfilling: boolean;
}

export interface ActivityBlock {
  name: string;
  /** playing, listening, watching or competing. */
  kind: string;
  from: number;
  to: number;
}

export interface ActivityTotal {
  name: string;
  kind: string;
  /** Minutes in the last 7 days. */
  minutes: number;
  /** Minutes in the 7 days before that. */
  previous: number;
}

export interface DiscordMemory {
  /** Local midnight today, ms since epoch. */
  dayStart: number;
  today: ActivityBlock[];
  week: ActivityTotal[];
  streaks: { name: string; days: number }[];
  /** Last time seen online, when offline now. */
  lastSeen?: number;
  /** When the server started remembering, ms since epoch. */
  since: number;
}

export interface DiscordActivity {
  type: number;
  name: string;
  details?: string;
  state?: string;
  label?: string;
}

export interface DiscordHistory {
  type: number;
  name: string;
  duration: number;
  label: string;
  time_ago: string;
}

export interface DiscordPresence {
  username: string;
  display_name?: string;
  avatar_url: string;
  status: "online" | "idle" | "dnd" | "offline";
  current_activities: DiscordActivity[];
  spotify?: { song: string; artist: string; album: string; album_art_url: string };
  last_activity?: DiscordHistory;
  recent_activities: DiscordHistory[];
  /** What the server remembers of past sessions; absent until it has some. */
  memory?: DiscordMemory;
}

export interface Container {
  name: string;
  image: string;
  up: boolean;
  uptime: string;
}

export interface DockerData {
  running: number;
  stopped: number;
  /** Sum of running containers, percent of one core. Absent when stats are off. */
  cpu?: number;
  /** Sum of running containers, GiB. */
  ram?: number;
  containers: Container[];
}

export interface McOnline {
  online: true;
  version: { name: string; protocol: number };
  players: { online: number; max: number; sample?: { name: string; id: string }[] };
  description: string;
  favicon?: string;
  ping_ms: number;
  cpu?: number;
  ram?: number;
  ram_limit?: number;
}

export interface McOffline {
  online: false;
  error: string;
}

export type McStatus = McOnline | McOffline;

export interface Streamer {
  login: string;
  name: string;
  avatar: string;
  live: boolean;
  game?: string;
  title?: string;
  viewers?: number;
  /** Minutes since the stream started. */
  uptime?: number;
  /** Live preview image (640x360), only while live. */
  preview?: string;
}

export interface SteamGame {
  appid: number;
  name: string;
  hours2w: number | null;
  hoursTotal: number;
  lastPlayed: number;
  cover: string;
  url: string;
}

export interface SteamRecent {
  games: SteamGame[];
  achievement?: string;
}

export interface WishlistItem {
  appid: number;
  name: string;
  cover: string;
  url: string;
  price: string | null;
  priceOriginal: string | null;
  discount: number | null;
  unreleased: boolean;
}

export interface NewsItem {
  title: string;
  url: string;
  source: string;
  /** Publish time, ms since epoch; 0 when the feed did not say. */
  at: number;
}

export interface WishlistData {
  items: WishlistItem[];
}

export interface NewsData {
  items: NewsItem[];
}

export type FreeGameStore = "steam" | "epic" | "gog";

export interface FreeGame {
  store: FreeGameStore;
  /** Unique within its store. */
  id: string;
  name: string;
  cover: string;
  url: string;
  /** Usual price, when the store says. */
  worth: string | null;
  /** When the free window opens and closes, ms since epoch; null when the store doesn't say. */
  start: number | null;
  end: number | null;
  /** Not free yet: the store announced it for later. */
  upcoming: boolean;
}

export interface FreeGamesData {
  games: FreeGame[];
}
/** Feed data by provider id. */
export interface FeedData {
  github: GithubActivity;
  listenbrainz: MusicData;
  discord: DiscordPresence;
  docker: DockerData;
  minecraft: McStatus;
  twitch: Streamer[];
  steam: SteamRecent;
  wishlist: WishlistData;
  news: NewsData;
  freegames: FreeGamesData;
}

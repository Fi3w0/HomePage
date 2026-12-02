import type { Front } from "./fronts.ts";
import type { TokenMap } from "./tokens.ts";
import type { WidgetOptions } from "./widgets.ts";

export interface Board {
  id: string;
  name: string;
  sort: number;
  /** Board-level token overrides on top of the active front. */
  tokens: TokenMap;
}

export interface Widget {
  id: string;
  boardId: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  options: WidgetOptions;
  /** Token overrides for this widget only. */
  tokens: TokenMap;
  private: boolean;
}

export interface Settings {
  activeFront: string;
  startBoard: string;
  title: string;
}

/** Who signed in, when it was through Discord. */
export interface Account {
  name: string;
  /** A Discord CDN image address, or null when the account has no avatar. */
  avatar: string | null;
}

export interface State {
  admin: boolean;
  /** The signed-in Discord account; null for visitors and password sign-ins. */
  account: Account | null;
  /** False when no way to sign in is configured: editing is off for everyone. */
  editable: boolean;
  /** Which sign-in methods the server has turned on. */
  login: { discord: boolean; password: boolean };
  settings: Settings;
  boards: Board[];
  widgets: Widget[];
  fronts: Front[];
}

export type FeedErrorKind = "config" | "auth" | "upstream" | "unavailable";

export type FeedStatus = "ok" | "error" | "loading";

/** What the live stream sends for one widget. */
export interface Feed<T = unknown> {
  widgetId: string;
  status: FeedStatus;
  data?: T;
  error?: { kind: FeedErrorKind; message: string };
  /** When data was last fetched successfully, ms since epoch. */
  updatedAt?: number;
  /** True when data is from an earlier fetch because the latest one failed. */
  stale?: boolean;
}

export interface ProviderInfo {
  id: string;
  configured: boolean;
  /** Names of env vars the provider still needs. Sent to admins only. */
  missing?: string[];
}

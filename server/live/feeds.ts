import type { Feed, FeedErrorKind } from "../../shared/api.ts";
import type { WidgetOptions } from "../../shared/widgets.ts";
import type { Env } from "../env.ts";
import type { Memory } from "../memory/index.ts";
import { demoProvider } from "../providers/demo.ts";
import { type Provider, ProviderError } from "../providers/types.ts";

// One entry per distinct (provider, options) pair, shared by every widget and
// every open page that shows it. Entries refresh only while someone listens.

type Snapshot = Omit<Feed, "widgetId">;
type Listener = (snapshot: Snapshot) => void;

interface Entry {
  provider: Provider;
  options: WidgetOptions;
  data?: unknown;
  updatedAt?: number;
  error?: { kind: FeedErrorKind; message: string };
  nextAt: number;
  inflight?: Promise<void>;
  listeners: Set<Listener>;
  idleSince: number;
}

const FETCH_TIMEOUT_MS = 12_000;
const IDLE_DROP_MS = 10 * 60_000;
const RETRY_MS = 60_000;

/** JSON with sorted keys, so equal options always give the same key. */
export function stableKey(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableKey).join(",")}]`;
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableKey(obj[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

export interface FeedHub {
  subscribe(provider: Provider, options: WidgetOptions, listener: Listener): () => void;
  /** Refreshes due entries. Called on a timer by the server, directly by tests. */
  tick(now?: number): Promise<void>;
  size(): number;
}

export function createFeedHub(env: Env, fetchImpl: typeof fetch = fetch, memory?: Memory): FeedHub {
  const entries = new Map<string, Entry>();

  const snapshot = (e: Entry): Snapshot => {
    if (e.data === undefined && !e.error) return { status: "loading" };
    if (e.error) {
      return e.data === undefined
        ? { status: "error", error: e.error }
        : { status: "ok", data: e.data, updatedAt: e.updatedAt, error: e.error, stale: true };
    }
    return { status: "ok", data: e.data, updatedAt: e.updatedAt };
  };

  const emit = (e: Entry) => {
    const s = snapshot(e);
    for (const l of e.listeners) l(s);
  };

  const refresh = (key: string, e: Entry, now: number): Promise<void> => {
    if (e.inflight) return e.inflight;
    const missing = e.provider.requires(env);
    if (missing.length) {
      e.error = { kind: "config", message: `Server is missing ${missing.join(", ")}` };
      e.nextAt = now + RETRY_MS;
      emit(e);
      return Promise.resolve();
    }
    e.inflight = e.provider
      .fetch(e.options, { env, fetch: fetchImpl, memory, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
      .then((data) => {
        e.data = data;
        e.updatedAt = Date.now();
        e.error = undefined;
        e.nextAt = Date.now() + e.provider.ttlMs;
      })
      .catch((err: unknown) => {
        const kind = err instanceof ProviderError ? err.kind : "upstream";
        const message = err instanceof Error ? err.message : String(err);
        if (e.error?.message !== message) console.warn(`[${key.split("|")[0]}] ${message}`);
        e.error = { kind, message };
        // A rejected key won't fix itself in a minute; don't hammer the API.
        e.nextAt =
          Date.now() +
          (kind === "auth" || kind === "config" ? e.provider.ttlMs : Math.min(RETRY_MS, e.provider.ttlMs));
      })
      .finally(() => {
        e.inflight = undefined;
        emit(e);
      });
    return e.inflight;
  };

  return {
    subscribe(real, options, listener) {
      const provider = env.demo ? demoProvider(real) : real;
      const key = `${provider.id}|${stableKey(options)}`;
      let e = entries.get(key);
      if (!e) {
        e = { provider, options, nextAt: 0, listeners: new Set(), idleSince: Date.now() };
        entries.set(key, e);
      }
      const entry = e;
      entry.listeners.add(listener);
      listener(snapshot(entry));
      if (Date.now() >= entry.nextAt) void refresh(key, entry, Date.now());
      return () => {
        entry.listeners.delete(listener);
        if (!entry.listeners.size) entry.idleSince = Date.now();
      };
    },
    async tick(now = Date.now()) {
      const due: Promise<void>[] = [];
      for (const [key, e] of entries) {
        if (!e.listeners.size) {
          if (now - e.idleSince > IDLE_DROP_MS && !e.inflight) entries.delete(key);
          continue;
        }
        if (now >= e.nextAt) due.push(refresh(key, e, now));
      }
      await Promise.all(due);
    },
    size: () => entries.size,
  };
}

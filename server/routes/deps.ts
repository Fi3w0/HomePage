import type { Context } from "hono";
import type { Limiter } from "../auth/ratelimit.ts";
import type { Db } from "../db/index.ts";
import type { Env } from "../env.ts";
import type { Changes } from "../live/changes.ts";
import type { FeedHub } from "../live/feeds.ts";

export interface Deps {
  db: Db;
  env: Env;
  hub: FeedHub;
  changes: Changes;
  limiter: Limiter;
  /** For calls to Discord during sign-in; tests pass a fake. */
  fetch?: typeof fetch;
}

/** The request body as a plain object, or null when it isn't one. */
export async function body(c: Context): Promise<Record<string, unknown> | null> {
  try {
    const v: unknown = await c.req.json();
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const bad = (c: Context, error = "bad_request") => c.json({ error }, 400);
export const notFound = (c: Context) => c.json({ error: "not_found" }, 404);
export const taken = (c: Context) => c.json({ error: "id_taken" }, 409);

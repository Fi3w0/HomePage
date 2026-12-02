import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { Db } from "../db/index.ts";
import type { Env } from "../env.ts";
import { isValidSession, SESSION_COOKIE } from "./sessions.ts";

export function isAdmin(c: Context, db: Db): boolean {
  return isValidSession(db, getCookie(c, SESSION_COOKIE));
}

/**
 * Writes must come from this site: the browser's Origin has to match the Host
 * the request arrived on, or one of ALLOWED_ORIGINS. Together with the
 * SameSite=Strict cookie this stops cross-site requests.
 */
export function sameOrigin(c: Context, env: Env): boolean {
  const origin = c.req.header("origin");
  if (!origin) return false;
  if (env.allowedOrigins.includes(origin)) return true;
  try {
    return new URL(origin).host === c.req.header("host");
  } catch {
    return false;
  }
}

export function isHttps(c: Context): boolean {
  return c.req.header("x-forwarded-proto") === "https" || new URL(c.req.url).protocol === "https:";
}

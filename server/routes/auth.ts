import type { Context, Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Account } from "../../shared/api.ts";
import { isHttps } from "../auth/guard.ts";
import { clientKey } from "../auth/ratelimit.ts";
import { createSession, deleteSession, SESSION_COOKIE, SESSION_TTL_MS } from "../auth/sessions.ts";
import type { Db } from "../db/index.ts";
import { body, type Deps } from "./deps.ts";

/** Signs this browser in: a new session in an httpOnly, SameSite=Strict cookie. */
export function startSession(c: Context, db: Db, account: Account | null = null) {
  setCookie(c, SESSION_COOKIE, createSession(db, account), {
    httpOnly: true,
    sameSite: "Strict",
    secure: isHttps(c),
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export function authRoutes(app: Hono, { db, env, limiter }: Deps) {
  app.post("/api/auth/login", async (c) => {
    if (!env.adminPasswordHash) return c.json({ error: "no_admin_password" }, 503);
    const client = clientKey(c.req.raw.headers);
    if (limiter.blocked(client)) return c.json({ error: "too_many_attempts" }, 429);
    const password = (await body(c))?.password;
    const ok =
      typeof password === "string" &&
      password.length <= 1024 &&
      (await Bun.password.verify(password, env.adminPasswordHash).catch(() => false));
    if (!ok) {
      limiter.fail(client);
      return c.json({ error: "wrong_password" }, 401);
    }
    limiter.reset(client);
    startSession(c, db);
    return c.json({ ok: true });
  });

  app.post("/api/auth/logout", (c) => {
    deleteSession(db, getCookie(c, SESSION_COOKIE));
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
    return c.json({ ok: true });
  });
}

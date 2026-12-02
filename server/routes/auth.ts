import type { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { isHttps } from "../auth/guard.ts";
import { clientKey } from "../auth/ratelimit.ts";
import { createSession, deleteSession, SESSION_COOKIE, SESSION_TTL_MS } from "../auth/sessions.ts";
import { body, type Deps } from "./deps.ts";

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
    setCookie(c, SESSION_COOKIE, createSession(db), {
      httpOnly: true,
      sameSite: "Strict",
      secure: isHttps(c),
      path: "/",
      maxAge: SESSION_TTL_MS / 1000,
    });
    return c.json({ ok: true });
  });

  app.post("/api/auth/logout", (c) => {
    deleteSession(db, getCookie(c, SESSION_COOKIE));
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
    return c.json({ ok: true });
  });
}

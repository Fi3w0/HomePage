import type { Context, Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { safeNext } from "../../shared/paths.ts";
import {
  authorizeUrl,
  type DiscordUser,
  discordReady,
  discordUser,
  exchangeCode,
  revoke,
} from "../auth/discord.ts";
import { isHttps } from "../auth/guard.ts";
import { clientKey } from "../auth/ratelimit.ts";
import { startSession } from "./auth.ts";
import type { Deps } from "./deps.ts";

const STATE_COOKIE = "hp_oauth";
const STATE_PATH = "/api/auth/discord";

const redirectUri = (c: Context) =>
  `${isHttps(c) ? "https" : "http"}://${c.req.header("host") ?? "localhost"}${STATE_PATH}/callback`;

const toLogin = (c: Context, next: string, extra: Record<string, string> = {}) =>
  c.redirect(`/login?${new URLSearchParams({ ...extra, next })}`, 302);

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/**
 * GET /api/auth/discord?next=/settings sends the browser to Discord; Discord
 * sends it back to /callback with a code. The browser then goes to /login,
 * which sees the new session and forwards to `next`. (A redirect chain that
 * started on discord.com can't carry the SameSite=Strict session cookie, but
 * the login page's own request can.)
 */
export function discordRoutes(app: Hono, { db, env, limiter, fetch: f = fetch }: Deps) {
  const config = env.discordLogin;

  app.get(STATE_PATH, (c) => {
    if (!discordReady(config)) return c.json({ error: "discord_login_off" }, 404);
    const state = Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString("base64url");
    const next = safeNext(c.req.query("next"));
    setCookie(c, STATE_COOKIE, `${state}.${Buffer.from(next).toString("base64url")}`, {
      httpOnly: true,
      // Lax: it has to come back on the top-level redirect from discord.com.
      sameSite: "Lax",
      secure: isHttps(c),
      path: STATE_PATH,
      maxAge: 600,
    });
    return c.redirect(authorizeUrl(config, redirectUri(c), state), 302);
  });

  app.get(`${STATE_PATH}/callback`, async (c) => {
    if (!discordReady(config)) return c.json({ error: "discord_login_off" }, 404);
    const [state = "", nextRaw = ""] = (getCookie(c, STATE_COOKIE) ?? "").split(".");
    deleteCookie(c, STATE_COOKIE, { path: STATE_PATH });
    const next = safeNext(Buffer.from(nextRaw, "base64url").toString());

    if (c.req.query("error")) return toLogin(c, next, { error: "discord_denied" });
    const code = c.req.query("code");
    const returned = c.req.query("state") ?? "";
    if (!state || !code || !sameText(state, returned)) return toLogin(c, next, { error: "bad_state" });

    const client = clientKey(c.req.raw.headers);
    if (limiter.blocked(client)) return toLogin(c, next, { error: "too_many_attempts" });

    let user: DiscordUser;
    try {
      const token = await exchangeCode(config, code, redirectUri(c), f);
      try {
        user = await discordUser(config, token, f);
      } finally {
        void revoke(config, token, f);
      }
    } catch (e) {
      console.warn(`[discord login] ${(e as Error).message}`);
      return toLogin(c, next, { error: "discord_failed" });
    }

    const { id } = user;
    if (!config.adminIds.includes(id)) {
      limiter.fail(client);
      console.warn(`[discord login] refused Discord user ${id}: not in HOME_ADMIN_DISCORD_IDS`);
      return toLogin(c, next, { error: "not_allowed", id });
    }
    limiter.reset(client);
    startSession(c, db, user.account);
    return toLogin(c, next);
  });
}

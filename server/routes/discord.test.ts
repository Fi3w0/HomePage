import { describe, expect, test } from "bun:test";
import type { State } from "../../shared/api.ts";
import { createApp } from "../app.ts";
import { avatarUrl } from "../auth/discord.ts";
import { createLimiter } from "../auth/ratelimit.ts";
import { openDb } from "../db/index.ts";
import { seed } from "../db/seed.ts";
import { readEnv } from "../env.ts";
import { createChanges } from "../live/changes.ts";
import { createFeedHub } from "../live/feeds.ts";

const ADMIN = "111111111111111111";

/** A fake Discord: any code works, and it says the user is `who`. */
function fakeDiscord(who: { id: string }) {
  const calls: string[] = [];
  const f = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push(`${init?.method ?? "GET"} ${url}`);
    if (url.endsWith("/api/oauth2/token")) {
      const form = new URLSearchParams(String(init?.body));
      if (form.get("code") === "bad") return Response.json({ error: "invalid_grant" }, { status: 400 });
      return Response.json({ access_token: "tok", token_type: "Bearer" });
    }
    if (url.endsWith("/api/users/@me"))
      return Response.json({ id: who.id, username: "x", global_name: "Fiw", avatar: "a".repeat(32) });
    if (url.endsWith("/api/oauth2/token/revoke")) return new Response("", { status: 200 });
    return new Response("", { status: 404 });
  }) as typeof fetch;
  return { f, calls };
}

function setup(vars: Record<string, string> = {}, who = { id: ADMIN }) {
  const env = readEnv({
    WEB_DIR: "/nonexistent",
    DOCKER_SOCKET: "/nonexistent.sock",
    HOME_DISCORD_CLIENT_ID: "client",
    HOME_DISCORD_CLIENT_SECRET: "secret",
    HOME_ADMIN_DISCORD_IDS: `${ADMIN}, 222`,
    ...vars,
  });
  const db = openDb(":memory:");
  seed(db);
  const discord = fakeDiscord(who);
  const app = createApp({
    db,
    env,
    hub: createFeedHub(env, discord.f),
    changes: createChanges(),
    limiter: createLimiter(),
    fetch: discord.f,
  });
  const get = (path: string, cookie = "") =>
    app.request(`https://home.test${path}`, {
      headers: { host: "home.test", "x-forwarded-proto": "https", ...(cookie ? { cookie } : {}) },
    });
  return { app, get, discord };
}

const cookieOf = (res: Response, name: string) =>
  res.headers
    .getSetCookie()
    .find((c) => c.startsWith(`${name}=`))
    ?.split(";")[0] ?? "";

async function start(get: ReturnType<typeof setup>["get"], next = "/settings/privacy") {
  const res = await get(`/api/auth/discord?next=${encodeURIComponent(next)}`);
  expect(res.status).toBe(302);
  const url = new URL(res.headers.get("location") ?? "");
  return { url, state: url.searchParams.get("state") ?? "", cookie: cookieOf(res, "hp_oauth"), res };
}

describe("discord sign-in", () => {
  test("start sends the browser to Discord with identify only and a state cookie", async () => {
    const { get } = setup();
    const { url, res } = await start(get);
    expect(url.origin + url.pathname).toBe("https://discord.com/oauth2/authorize");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      response_type: "code",
      client_id: "client",
      scope: "identify",
      redirect_uri: "https://home.test/api/auth/discord/callback",
    });
    const set = res.headers.getSetCookie().join("\n");
    expect(set).toContain("HttpOnly");
    expect(set).toContain("SameSite=Lax");
    expect(set).toContain("Secure");
    expect(set).toContain("Path=/api/auth/discord");
  });

  test("an allowed id gets a session and goes to /login, which forwards to next", async () => {
    const { get, discord } = setup();
    const { state, cookie } = await start(get);
    const res = await get(`/api/auth/discord/callback?code=abc&state=${state}`, cookie);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/login?next=%2Fsettings%2Fprivacy");
    const session = cookieOf(res, "hp_session");
    expect(session).not.toBe("");
    expect(res.headers.getSetCookie().join("\n")).toContain("SameSite=Strict");
    const s = (await (await get("/api/state", session)).json()) as State;
    expect(s.admin).toBe(true);
    // The settings app shows the Discord name and avatar; visitors get neither.
    expect(s.account).toEqual({
      name: "Fiw",
      avatar: `https://cdn.discordapp.com/avatars/${ADMIN}/${"a".repeat(32)}.png?size=128`,
    });
    expect(((await (await get("/api/state")).json()) as State).account).toBeNull();
    // The token is used once and revoked; the secret goes by Basic auth, never in the URL.
    expect(discord.calls.some((c) => c.startsWith("POST https://discord.com/api/oauth2/token/revoke"))).toBe(
      true,
    );
    expect(discord.calls.join(" ")).not.toContain("secret");
  });

  test("an id not on the list is refused and shown its id", async () => {
    const { get } = setup({}, { id: "999" });
    const { state, cookie } = await start(get);
    const res = await get(`/api/auth/discord/callback?code=abc&state=${state}`, cookie);
    expect(res.headers.get("location")).toBe("/login?error=not_allowed&id=999&next=%2Fsettings%2Fprivacy");
    expect(cookieOf(res, "hp_session")).toBe("");
  });

  test("a wrong or missing state is refused before Discord is asked", async () => {
    const { get, discord } = setup();
    const { cookie } = await start(get);
    const wrong = await get("/api/auth/discord/callback?code=abc&state=forged", cookie);
    expect(wrong.headers.get("location")).toContain("error=bad_state");
    const none = await get("/api/auth/discord/callback?code=abc&state=x");
    expect(none.headers.get("location")).toContain("error=bad_state");
    expect(discord.calls.some((c) => c.includes("/oauth2/token"))).toBe(false);
  });

  test("cancelling on Discord and a failed exchange come back as errors", async () => {
    const { get } = setup();
    const a = await start(get);
    const denied = await get(`/api/auth/discord/callback?error=access_denied&state=${a.state}`, a.cookie);
    expect(denied.headers.get("location")).toContain("error=discord_denied");
    const b = await start(get);
    const failed = await get(`/api/auth/discord/callback?code=bad&state=${b.state}`, b.cookie);
    expect(failed.headers.get("location")).toContain("error=discord_failed");
  });

  test("next can't leave the site", async () => {
    const { get } = setup();
    const { state, cookie } = await start(get, "//evil.example/x");
    const res = await get(`/api/auth/discord/callback?code=abc&state=${state}`, cookie);
    expect(res.headers.get("location")).toBe("/login?next=%2Fsettings");
  });

  test("off unless client id, secret and an admin id are all set; state says which methods exist", async () => {
    const { get } = setup({ HOME_ADMIN_DISCORD_IDS: "" });
    expect((await get("/api/auth/discord")).status).toBe(404);
    const s = (await (await get("/api/state")).json()) as State;
    expect(s.login).toEqual({ discord: false, password: false });
    expect(s.editable).toBe(false);
    const on = (await (await setup().get("/api/state")).json()) as State;
    expect(on.login).toEqual({ discord: true, password: false });
    expect(on.editable).toBe(true);
  });

  test("repeated refusals lock the callback like wrong passwords do", async () => {
    const { get } = setup({}, { id: "999" });
    for (let i = 0; i < 5; i++) {
      const { state, cookie } = await start(get);
      await get(`/api/auth/discord/callback?code=abc&state=${state}`, cookie);
    }
    const { state, cookie } = await start(get);
    const res = await get(`/api/auth/discord/callback?code=abc&state=${state}`, cookie);
    expect(res.headers.get("location")).toContain("error=too_many_attempts");
  });
});

test("avatarUrl only builds Discord CDN addresses from real avatar hashes", () => {
  expect(avatarUrl("123", "0123456789abcdef0123456789abcdef")).toBe(
    "https://cdn.discordapp.com/avatars/123/0123456789abcdef0123456789abcdef.png?size=128",
  );
  expect(avatarUrl("123", "a_0123456789abcdef0123456789abcdef")).toContain("/a_0123");
  expect(avatarUrl("123", null)).toBeNull();
  expect(avatarUrl("123", "../../evil")).toBeNull();
});

import { beforeAll, describe, expect, test } from "bun:test";
import type { Hono } from "hono";
import type { State, Widget } from "../shared/api.ts";
import { createApp } from "./app.ts";
import { createLimiter } from "./auth/ratelimit.ts";
import { type Db, openDb } from "./db/index.ts";
import { seed } from "./db/seed.ts";
import { readEnv } from "./env.ts";
import { createChanges } from "./live/changes.ts";
import { createFeedHub } from "./live/feeds.ts";

const PASSWORD = "correct horse battery";
const ORIGIN = "http://home.test";
let hash = "";

beforeAll(async () => {
  hash = await Bun.password.hash(PASSWORD, { algorithm: "argon2id", memoryCost: 4096, timeCost: 2 });
});

function setup(withPassword = true, extra: Record<string, string> = {}): { app: Hono; db: Db } {
  const env = readEnv({
    HOME_ADMIN_PASSWORD_HASH: withPassword ? hash : "",
    WEB_DIR: "/nonexistent",
    DOCKER_SOCKET: "/nonexistent.sock",
    ...extra,
  });
  const db = openDb(":memory:");
  seed(db);
  const offline = (() => Promise.resolve(new Response("", { status: 503 }))) as unknown as typeof fetch;
  const app = createApp({
    db,
    env,
    hub: createFeedHub(env, offline),
    changes: createChanges(),
    limiter: createLimiter(),
  });
  return { app, db };
}

const req = (app: Hono, path: string, init: RequestInit & { cookie?: string } = {}) =>
  app.request(`${ORIGIN}${path}`, {
    ...init,
    headers: {
      host: "home.test",
      origin: ORIGIN,
      "content-type": "application/json",
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.headers as Record<string, string>),
    },
  });

async function login(app: Hono): Promise<string> {
  const res = await req(app, "/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ password: PASSWORD }),
  });
  expect(res.status).toBe(200);
  const cookie = res.headers.get("set-cookie") ?? "";
  expect(cookie).toContain("HttpOnly");
  expect(cookie).toContain("SameSite=Strict");
  return cookie.split(";")[0] ?? "";
}

describe("visitors", () => {
  test("see the seeded board without private widgets", async () => {
    const { app } = setup();
    const state = (await (await req(app, "/api/state")).json()) as State;
    expect(state.admin).toBe(false);
    expect(state.editable).toBe(true);
    expect(state.boards.map((b) => b.id)).toEqual(["home"]);
    const types = state.widgets.map((w) => w.type);
    expect(types).toContain("github");
    expect(types).not.toContain("docker");
    expect(types).not.toContain("discord");
    expect(state.fronts.map((f) => f.id)).toEqual(["abyssal", "night", "lumen", "ambient"]);
  });

  test("get the board re-tiled around the private widgets", async () => {
    const { app } = setup();
    const state = (await (await req(app, "/api/state")).json()) as State;
    const at = (type: string) => {
      const w = state.widgets.find((x) => x.type === type);
      return w && [w.x, w.y, w.w, w.h];
    };
    // Discord hidden: GitHub and music split its row. Docker hidden: the left column shares its rows.
    expect(at("github")).toEqual([0, 4, 6, 6]);
    expect(at("music")).toEqual([6, 4, 6, 6]);
    expect(at("minecraft")).toEqual([0, 10, 6, 6]);
    expect(at("wishlist")).toEqual([0, 26, 6, 7]);
  });

  test("can't write", async () => {
    const { app } = setup();
    const res = await req(app, "/api/boards", { method: "POST", body: "{}" });
    expect(res.status).toBe(401);
  });

  test("catalog hides which env vars are missing", async () => {
    const { app } = setup();
    const cat = (await (await req(app, "/api/catalog")).json()) as { providers: { missing?: string[] }[] };
    expect(cat.providers.some((p) => p.missing)).toBe(false);
  });

  test("security headers are set", async () => {
    const { app } = setup();
    const res = await req(app, "/api/state");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'self'");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
  });

  test("HOME_EMBED_ORIGINS lets the extension frame the board, and nothing else", async () => {
    const ext = "chrome-extension://jannhkfcjpmopaokpgkecohlphgbfpfl";
    const fox = "moz-extension://0b6c8f6e-1d2a-4b3c-9d4e-5f6a7b8c9d0e";
    const { app } = setup(true, { HOME_EMBED_ORIGINS: `${ext}, ${fox}/, https://evil.example, *` });
    const res = await req(app, "/api/state");
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain(`frame-ancestors 'self' ${ext} ${fox};`);
    expect(csp).not.toContain("evil");
    // X-Frame-Options can't name an extension, so it goes; frame-ancestors still guards.
    expect(res.headers.get("x-frame-options")).toBeNull();
  });
});

describe("login", () => {
  test("wrong password is rejected and rate limited", async () => {
    const { app } = setup();
    const bad = () =>
      req(app, "/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ password: "nope" }),
        headers: { "x-forwarded-for": "1.2.3.4" },
      });
    for (let i = 0; i < 5; i++) expect((await bad()).status).toBe(401);
    expect((await bad()).status).toBe(429);
  });

  test("cross-site requests are refused even with a session", async () => {
    const { app } = setup();
    const cookie = await login(app);
    const res = await req(app, "/api/boards", {
      method: "POST",
      body: JSON.stringify({ name: "x" }),
      cookie,
      headers: { origin: "https://evil.test" },
    });
    expect(res.status).toBe(403);
  });

  test("editing is off when no password is configured", async () => {
    const { app } = setup(false);
    const res = await req(app, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ password: PASSWORD }),
    });
    expect(res.status).toBe(503);
  });

  test("logout ends the session", async () => {
    const { app } = setup();
    const cookie = await login(app);
    await req(app, "/api/auth/logout", { method: "POST", cookie });
    const state = (await (await req(app, "/api/state", { cookie })).json()) as State;
    expect(state.admin).toBe(false);
  });
});

describe("admin", () => {
  test("sees private widgets and missing env names", async () => {
    const { app } = setup();
    const cookie = await login(app);
    const state = (await (await req(app, "/api/state", { cookie })).json()) as State;
    expect(state.admin).toBe(true);
    expect(state.widgets.map((w) => w.type)).toContain("docker");
    const cat = (await (await req(app, "/api/catalog", { cookie })).json()) as {
      providers: { id: string; missing?: string[] }[];
    };
    expect(cat.providers.find((p) => p.id === "github")?.missing).toEqual(["GITHUB_TOKEN"]);
  });

  test("boards, widgets, layout, privacy, fronts and settings", async () => {
    const { app } = setup();
    const cookie = await login(app);
    const json = async (path: string, method: string, data: unknown) => {
      const res = await req(app, path, { method, body: JSON.stringify(data), cookie });
      return { status: res.status, data: (await res.json()) as Record<string, unknown> };
    };

    const board = await json("/api/boards", "POST", { name: "  games  " });
    expect(board).toMatchObject({ status: 201, data: { name: "games" } });
    const id = board.data.id as string;

    const widget = await json(`/api/boards/${id}/widgets`, "POST", { type: "twitch", x: 99, w: 4 });
    expect(widget.status).toBe(201);
    expect(widget.data).toMatchObject({ x: 20, w: 4, private: false });
    const wid = widget.data.id as string;

    expect((await json(`/api/boards/${id}/widgets`, "POST", { type: "nope" })).status).toBe(400);
    // Undo brings a deleted widget back under its own id.
    const again = await json(`/api/boards/${id}/widgets`, "POST", { type: "note", id: "restored-1" });
    expect(again).toMatchObject({ status: 201, data: { id: "restored-1" } });
    expect((await json(`/api/boards/${id}/widgets`, "POST", { type: "note", id: "restored-1" })).status).toBe(
      409,
    );
    expect((await json(`/api/boards/${id}/widgets`, "POST", { type: "note", id: "../x" })).status).toBe(400);
    expect((await json("/api/boards", "POST", { name: "dup", id })).status).toBe(409);

    const patched = await json(`/api/widgets/${wid}`, "PATCH", {
      options: { channels: ["a", "b"] },
      tokens: { accent: "#ff0000", bogus: 1 },
      private: true,
    });
    expect(patched.data).toMatchObject({
      options: { channels: ["a", "b"] },
      tokens: { accent: "#ff0000" },
      private: true,
    });

    const layout = await req(app, `/api/boards/${id}/layout`, {
      method: "PUT",
      body: JSON.stringify({ items: [{ id: wid, x: 2, y: 3, w: 1, h: 1 }] }),
      cookie,
    });
    const placed = ((await layout.json()) as Widget[]).find((w) => w.id === wid);
    expect(placed).toMatchObject({ x: 2, y: 3, w: 2, h: 2 });

    const visitor = (await (await req(app, "/api/state")).json()) as State;
    expect(visitor.widgets.some((w) => w.id === wid)).toBe(false);

    const front = await json("/api/fronts", "POST", { name: "mine", base: "lumen", tokens: { gap: 3 } });
    expect(front.status).toBe(201);
    expect((await json("/api/fronts/abyssal", "PATCH", { name: "x" })).status).toBe(400);
    expect((await json("/api/fronts", "POST", { name: "copy", base: "night", id: "abyssal" })).status).toBe(
      409,
    );
    expect(
      (await json("/api/fronts", "POST", { name: "mine2", base: "night", id: "my-theme" })).data,
    ).toMatchObject({
      id: "my-theme",
    });
    expect(
      (await json("/api/settings", "PATCH", { activeFront: front.data.id, startBoard: "missing" })).data,
    ).toMatchObject({
      activeFront: front.data.id,
      startBoard: "home",
    });
    expect((await json(`/api/fronts/${front.data.id}`, "DELETE", {})).status).toBe(200);
    const settings = (await (await req(app, "/api/state")).json()) as State;
    expect(settings.settings.activeFront).toBe("abyssal");

    expect((await json(`/api/boards/${id}`, "DELETE", {})).status).toBe(200);
    expect((await json("/api/boards/home", "DELETE", {})).data).toEqual({ error: "last_board" });
  });
});

test("live stream sends feeds for visible widgets only", async () => {
  const { app, db } = setup();
  const docker = db.query<{ id: string }, []>("SELECT id FROM widgets WHERE type = 'docker'").get()?.id;
  const res = await req(app, "/api/live?board=home");
  expect(res.headers.get("content-type")).toContain("text/event-stream");
  const reader = res.body?.getReader();
  if (!reader) throw new Error("no body");
  let text = "";
  const deadline = Date.now() + 2000;
  while (!text.includes('"widgetId"') || (text.match(/event: feed/g)?.length ?? 0) < 8) {
    if (Date.now() > deadline) break;
    const { value, done } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
  }
  await reader.cancel();
  expect(text).toContain("event: ready");
  expect(text).toContain("event: feed");
  expect(text).not.toContain(docker ?? "x");
  expect((await req(app, "/api/live?board=missing")).status).toBe(404);
});

test("the change stream tells signed-in tabs about any change, and only them", async () => {
  const { app } = setup();
  expect((await req(app, "/api/changes")).status).toBe(401);
  const cookie = await login(app);
  const res = await req(app, "/api/changes", { cookie });
  expect(res.headers.get("content-type")).toContain("text/event-stream");
  const reader = res.body?.getReader();
  if (!reader) throw new Error("no body");
  const read = async (until: string) => {
    let text = "";
    const deadline = Date.now() + 2000;
    while (!text.includes(until) && Date.now() < deadline) {
      const { value, done } = await reader.read();
      if (done) break;
      text += new TextDecoder().decode(value);
    }
    return text;
  };
  expect(await read("event: ready")).toContain("event: ready");
  await req(app, "/api/settings", { method: "PATCH", body: JSON.stringify({ title: "start" }), cookie });
  expect(await read("event: changed")).toContain("event: changed");
  await reader.cancel();
});

test("app routes load the web app with an absolute web dir, as in the Docker image", async () => {
  const dir = `${process.env.TMPDIR ?? "/tmp"}/homepage-web-${Date.now()}`;
  await Bun.write(`${dir}/index.html`, "<!doctype html><html><title>app</title></html>");
  const env = readEnv({ WEB_DIR: dir, DOCKER_SOCKET: "/nonexistent.sock" });
  const db = openDb(":memory:");
  seed(db);
  const app = createApp({
    db,
    env,
    hub: createFeedHub(env),
    changes: createChanges(),
    limiter: createLimiter(),
  });
  for (const path of ["/", "/settings", "/login", "/b/home", "/settings/look"]) {
    const res = await req(app, path);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<title>app</title>");
    expect(html).not.toContain('data-status="404"');
    // A deploy must reach open browsers: the page is revalidated every time.
    expect(res.headers.get("cache-control")).toBe("no-cache");
  }
  // Unknown pages, missing boards and missing files: the app's 404 page, with a 404 status.
  for (const path of ["/nope", "/b/missing", "/b/home/extra", "/favicon.png", "/assets/gone.js"]) {
    const res = await req(app, path);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('<html data-status="404"');
  }
  await Bun.$`rm -rf ${dir}`.quiet();
});

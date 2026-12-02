import { join } from "node:path";
import { createApp } from "./app.ts";
import { discordReady } from "./auth/discord.ts";
import { createLimiter } from "./auth/ratelimit.ts";
import { openDb } from "./db/index.ts";
import { seed } from "./db/seed.ts";
import { readEnv } from "./env.ts";
import { createChanges } from "./live/changes.ts";
import { createFeedHub } from "./live/feeds.ts";
import { createMemory } from "./memory/index.ts";
import { startRecorders } from "./memory/recorder.ts";

const env = readEnv();
const db = openDb(join(env.dataDir, "home.db"));
seed(db);

const memory = createMemory(db);
const hub = createFeedHub(env, fetch, memory);
// Demo mode shows fixtures, so there's nothing real to remember.
if (!env.demo) startRecorders(db, env);
setInterval(() => void hub.tick(), 2_000);

const app = createApp({ db, env, hub, changes: createChanges(), limiter: createLimiter() });

const server = Bun.serve({
  port: env.port,
  hostname: "0.0.0.0",
  fetch: app.fetch,
  // Live streams stay open; heartbeats keep them under this.
  idleTimeout: 60,
});

if (env.demo) console.warn("DEMO=1: every widget shows fixture data, not real feeds");
if (!discordReady(env.discordLogin) && !env.adminPasswordHash)
  console.warn("no sign-in configured (Discord login or HOME_ADMIN_PASSWORD_HASH): editing is disabled");
console.log(`homepage listening on http://${server.hostname}:${server.port}`);

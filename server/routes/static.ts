import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Hono } from "hono";
import { serveStatic } from "hono/bun";
import type { Deps } from "./deps.ts";

/** Serves the built web app; any unknown non-API path gets index.html (client routing). */
export function staticRoutes(app: Hono, { env }: Deps) {
  if (!existsSync(join(env.webDir, "index.html"))) {
    app.get("*", (c) => c.text("web app not built: run `bun run build`", 503));
    return;
  }
  app.use(
    "/assets/*",
    serveStatic({
      root: env.webDir,
      onFound: (_path, c) => c.header("Cache-Control", "public, max-age=31536000, immutable"),
    }),
  );
  app.use("*", serveStatic({ root: env.webDir }));
  // root + path, so it works whether WEB_DIR is relative (dev) or absolute (the Docker image).
  app.get("*", serveStatic({ root: env.webDir, path: "index.html" }));
}

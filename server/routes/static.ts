import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { boardFromPath, isAppPath } from "../../shared/paths.ts";
import { getBoard } from "../db/boards.ts";
import type { Deps } from "./deps.ts";

/**
 * Serves the built web app. App pages get index.html (client routing); any other
 * path, or a board that doesn't exist, gets it with a 404 status and a
 * data-status marker so the app shows its not-found page.
 */
export function staticRoutes(app: Hono, { env, db }: Deps) {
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
  // The page itself is checked on every load, so a deploy reaches open browsers and
  // the extension's new tab at once; the hashed assets above stay cached.
  app.use(
    "*",
    serveStatic({
      root: env.webDir,
      onFound: (path, c) => {
        if (path.endsWith(".html")) c.header("Cache-Control", "no-cache");
      },
    }),
  );
  const index = readFileSync(join(env.webDir, "index.html"), "utf8");
  const missing = index.replace("<html", '<html data-status="404"');
  app.get("*", (c) => {
    const path = c.req.path;
    const board = boardFromPath(path);
    const found = isAppPath(path) && (board === null || getBoard(db, board) !== null);
    c.header("Cache-Control", "no-cache");
    return found ? c.html(index) : c.html(missing, 404);
  });
}

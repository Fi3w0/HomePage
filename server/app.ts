import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { isAdmin, sameOrigin } from "./auth/guard.ts";
import { authRoutes } from "./routes/auth.ts";
import type { Deps } from "./routes/deps.ts";
import { discordRoutes } from "./routes/discord.ts";
import { editRoutes } from "./routes/edit.ts";
import { liveRoutes } from "./routes/live.ts";
import { stateRoutes } from "./routes/state.ts";
import { staticRoutes } from "./routes/static.ts";

const READ = new Set(["GET", "HEAD", "OPTIONS"]);

export function createApp(deps: Deps): Hono {
  const app = new Hono();

  app.use(
    "*",
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        // Fronts set CSS variables through style attributes.
        styleSrc: ["'self'", "'unsafe-inline'"],
        // Album art, avatars, game covers and wallpapers come from many hosts.
        imgSrc: ["'self'", "data:", "https:"],
        fontSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        // Same-site, plus the companion extension's new tab page when HOME_EMBED_ORIGINS lists it.
        frameAncestors: ["'self'", ...deps.env.embedOrigins],
        baseUri: ["'none'"],
        formAction: ["'self'", "https:"],
      },
      // X-Frame-Options can't name an extension; browsers follow frame-ancestors when both are sent.
      xFrameOptions: deps.env.embedOrigins.length ? false : "SAMEORIGIN",
      referrerPolicy: "no-referrer",
      permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
    }),
  );

  app.use("/api/*", bodyLimit({ maxSize: 256 * 1024, onError: (c) => c.json({ error: "too_large" }, 413) }));
  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    if (READ.has(c.req.method)) return next();
    if (!sameOrigin(c, deps.env)) return c.json({ error: "bad_origin" }, 403);
    const open = c.req.path === "/api/auth/login" || c.req.path === "/api/auth/logout";
    if (!open && !isAdmin(c, deps.db)) return c.json({ error: "login_required" }, 401);
    return next();
  });

  stateRoutes(app, deps);
  liveRoutes(app, deps);
  authRoutes(app, deps);
  discordRoutes(app, deps);
  editRoutes(app, deps);
  app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
  staticRoutes(app, deps);
  return app;
}

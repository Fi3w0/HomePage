import type { Hono } from "hono";
import { getCookie } from "hono/cookie";
import type { ProviderInfo, State, Widget } from "../../shared/api.ts";
import { gridColumns } from "../../shared/fronts.ts";
import { tile } from "../../shared/tile.ts";
import { TOKENS } from "../../shared/tokens.ts";
import { WIDGET_TYPES } from "../../shared/widgets.ts";
import { discordReady } from "../auth/discord.ts";
import { isAdmin } from "../auth/guard.ts";
import { SESSION_COOKIE, sessionAccount } from "../auth/sessions.ts";
import { listBoards } from "../db/boards.ts";
import { listFronts } from "../db/fronts.ts";
import { getSettings } from "../db/settings.ts";
import { listWidgets } from "../db/widgets.ts";
import { PROVIDERS } from "../providers/registry.ts";
import type { Deps } from "./deps.ts";

/** Visitors never learn that private widgets exist, not even their type. */
export const visible = (widgets: Widget[], admin: boolean) =>
  admin ? widgets : widgets.filter((w) => !w.private);

/**
 * What a visitor gets: private widgets left out and each board re-tiled so the
 * others close up around them. The positions are worked out here, so the page
 * never sees where a private widget was.
 */
export function forVisitors(widgets: Widget[], columns: number): Widget[] {
  const hidden = new Set(widgets.filter((w) => w.private).map((w) => w.id));
  const boards = [...new Set(widgets.map((w) => w.boardId))];
  return boards.flatMap((id) =>
    tile(
      widgets.filter((w) => w.boardId === id),
      hidden,
      columns,
    ),
  );
}

export function stateRoutes(app: Hono, { db, env }: Deps) {
  app.get("/api/health", (c) => c.json({ ok: true }));

  app.get("/api/state", (c) => {
    const admin = isAdmin(c, db);
    const settings = getSettings(db);
    const fronts = listFronts(db);
    const widgets = listWidgets(db);
    const state: State = {
      admin,
      account: admin ? sessionAccount(db, getCookie(c, SESSION_COOKIE)) : null,
      editable: discordReady(env.discordLogin) || !!env.adminPasswordHash,
      login: { discord: discordReady(env.discordLogin), password: !!env.adminPasswordHash },
      settings,
      boards: listBoards(db),
      widgets: admin ? widgets : forVisitors(widgets, gridColumns(fronts, settings.activeFront)),
      fronts,
    };
    return c.json(state);
  });

  // Everything the editors need: widget and token schemas, and which providers work.
  app.get("/api/catalog", (c) => {
    const admin = isAdmin(c, db);
    const providers: ProviderInfo[] = [...PROVIDERS.values()].map((p) => {
      const missing = p.requires(env);
      return { id: p.id, configured: !missing.length, ...(admin && missing.length ? { missing } : {}) };
    });
    return c.json({ widgets: WIDGET_TYPES, tokens: TOKENS, providers });
  });
}

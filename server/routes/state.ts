import type { Hono } from "hono";
import type { ProviderInfo, State, Widget } from "../../shared/api.ts";
import { TOKENS } from "../../shared/tokens.ts";
import { WIDGET_TYPES } from "../../shared/widgets.ts";
import { discordReady } from "../auth/discord.ts";
import { isAdmin } from "../auth/guard.ts";
import { listBoards } from "../db/boards.ts";
import { listFronts } from "../db/fronts.ts";
import { getSettings } from "../db/settings.ts";
import { listWidgets } from "../db/widgets.ts";
import { PROVIDERS } from "../providers/registry.ts";
import type { Deps } from "./deps.ts";

/** Visitors never learn that private widgets exist, not even their type. */
export const visible = (widgets: Widget[], admin: boolean) =>
  admin ? widgets : widgets.filter((w) => !w.private);

export function stateRoutes(app: Hono, { db, env }: Deps) {
  app.get("/api/health", (c) => c.json({ ok: true }));

  app.get("/api/state", (c) => {
    const admin = isAdmin(c, db);
    const state: State = {
      admin,
      editable: discordReady(env.discordLogin) || !!env.adminPasswordHash,
      login: { discord: discordReady(env.discordLogin), password: !!env.adminPasswordHash },
      settings: getSettings(db),
      boards: listBoards(db),
      widgets: visible(listWidgets(db), admin),
      fronts: listFronts(db),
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

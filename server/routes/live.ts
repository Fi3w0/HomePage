import type { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import type { Feed } from "../../shared/api.ts";
import { WIDGET_BY_TYPE } from "../../shared/widgets.ts";
import { isAdmin } from "../auth/guard.ts";
import { getBoard } from "../db/boards.ts";
import { listWidgets } from "../db/widgets.ts";
import { PROVIDERS } from "../providers/registry.ts";
import type { Deps } from "./deps.ts";
import { visible } from "./state.ts";

const MAX_STREAMS = 64;
const HEARTBEAT_MS = 25_000;

/**
 * GET /api/live?board=<id>: one "feed" event per widget now and on every update,
 * and a "changed" event (then close) when the board's setup changes, so the page
 * reloads its state and reconnects.
 */
export function liveRoutes(app: Hono, { db, hub, changes }: Deps) {
  let open = 0;

  app.get("/api/live", (c) => {
    const board = getBoard(db, c.req.query("board") ?? "");
    if (!board) return c.json({ error: "not_found" }, 404);
    if (open >= MAX_STREAMS) return c.json({ error: "busy" }, 503);
    const admin = isAdmin(c, db);
    c.header("X-Accel-Buffering", "no");

    return streamSSE(c, async (stream) => {
      open++;
      // Flushes the headers now, so the page knows it's connected even on a board without feeds.
      await stream.writeSSE({ event: "ready", data: "" });
      const cleanups: (() => void)[] = [];
      let done = false;
      const closed = new Promise<void>((resolve) => {
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        stream.onAbort(finish);
        cleanups.push(
          changes.on((boardId) => {
            if (boardId !== null && boardId !== board.id) return;
            void stream.writeSSE({ event: "changed", data: "{}" }).finally(finish);
          }),
        );
      });

      for (const w of visible(listWidgets(db, board.id), admin)) {
        const providerId = WIDGET_BY_TYPE.get(w.type)?.provider;
        const provider = providerId && PROVIDERS.get(providerId);
        if (!provider) continue;
        cleanups.push(
          hub.subscribe(provider, w.options, (snap) => {
            if (done) return;
            const feed: Feed = { widgetId: w.id, ...snap };
            void stream.writeSSE({ event: "feed", data: JSON.stringify(feed) }).catch(() => {});
          }),
        );
      }

      const beat = setInterval(
        () => void stream.writeSSE({ event: "ping", data: "" }).catch(() => {}),
        HEARTBEAT_MS,
      );
      await closed;
      clearInterval(beat);
      for (const fn of cleanups) fn();
      open--;
    });
  });

  /**
   * GET /api/changes: a "changed" event whenever boards, widgets, fronts or
   * settings change, for any board. Open settings tabs use it to stay current.
   * Signed-in only; it says nothing but "something changed".
   */
  app.get("/api/changes", (c) => {
    if (!isAdmin(c, db)) return c.json({ error: "login_required" }, 401);
    if (open >= MAX_STREAMS) return c.json({ error: "busy" }, 503);
    c.header("X-Accel-Buffering", "no");
    return streamSSE(c, async (stream) => {
      open++;
      await stream.writeSSE({ event: "ready", data: "" });
      let done = false;
      const off = changes.on(() => {
        if (!done) void stream.writeSSE({ event: "changed", data: "{}" }).catch(() => {});
      });
      const beat = setInterval(
        () => void stream.writeSSE({ event: "ping", data: "" }).catch(() => {}),
        HEARTBEAT_MS,
      );
      await new Promise<void>((resolve) => stream.onAbort(resolve));
      done = true;
      off();
      clearInterval(beat);
      open--;
    });
  });
}

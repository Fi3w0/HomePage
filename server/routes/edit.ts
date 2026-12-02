import type { Hono } from "hono";
import { createBoard, deleteBoard, getBoard, updateBoard } from "../db/boards.ts";
import { createFront, deleteFront, getFront, updateFront } from "../db/fronts.ts";
import { chooseId } from "../db/index.ts";
import { getSettings, updateSettings } from "../db/settings.ts";
import { applyLayout, createWidget, deleteWidget, getWidget, updateWidget } from "../db/widgets.ts";
import { bad, body, type Deps, notFound, taken } from "./deps.ts";

// Every route here is behind the admin guard in app.ts.
export function editRoutes(app: Hono, { db, changes }: Deps) {
  app.post("/api/boards", async (c) => {
    const input = await body(c);
    if (!input) return bad(c);
    const id = chooseId(input.id);
    if (!id) return bad(c, "bad_id");
    if (getBoard(db, id)) return taken(c);
    const board = createBoard(db, { name: input.name, id });
    changes.emit(null);
    return c.json(board, 201);
  });

  app.patch("/api/boards/:id", async (c) => {
    const input = await body(c);
    if (!input) return bad(c);
    const board = updateBoard(db, c.req.param("id"), input);
    if (!board) return notFound(c);
    changes.emit(board.id);
    return c.json(board);
  });

  app.delete("/api/boards/:id", (c) => {
    const id = c.req.param("id");
    if (!getBoard(db, id)) return notFound(c);
    if (!deleteBoard(db, id)) return bad(c, "last_board");
    changes.emit(null);
    return c.json({ ok: true });
  });

  app.put("/api/boards/:id/layout", async (c) => {
    const id = c.req.param("id");
    if (!getBoard(db, id)) return notFound(c);
    const widgets = applyLayout(db, id, (await body(c))?.items);
    if (!widgets) return bad(c);
    changes.emit(id);
    return c.json(widgets);
  });

  app.post("/api/boards/:id/widgets", async (c) => {
    const id = c.req.param("id");
    if (!getBoard(db, id)) return notFound(c);
    const input = await body(c);
    if (!input) return bad(c);
    const widgetId = chooseId(input.id);
    if (!widgetId) return bad(c, "bad_id");
    if (getWidget(db, widgetId)) return taken(c);
    const widget = createWidget(db, id, input, widgetId);
    if (!widget) return bad(c, "unknown_widget_type");
    changes.emit(id);
    return c.json(widget, 201);
  });

  app.patch("/api/widgets/:id", async (c) => {
    const input = await body(c);
    if (!input) return bad(c);
    const widget = updateWidget(db, c.req.param("id"), input);
    if (!widget) return notFound(c);
    changes.emit(widget.boardId);
    return c.json(widget);
  });

  app.delete("/api/widgets/:id", (c) => {
    const widget = getWidget(db, c.req.param("id"));
    if (!widget) return notFound(c);
    deleteWidget(db, widget.id);
    changes.emit(widget.boardId);
    return c.json({ ok: true });
  });

  app.post("/api/fronts", async (c) => {
    const input = await body(c);
    if (!input) return bad(c);
    const frontId = chooseId(input.id);
    if (!frontId) return bad(c, "bad_id");
    if (getFront(db, frontId)) return taken(c);
    const front = createFront(db, input, frontId);
    if (!front) return bad(c, "unknown_base");
    changes.emit(null);
    return c.json(front, 201);
  });

  app.patch("/api/fronts/:id", async (c) => {
    const input = await body(c);
    if (!input) return bad(c);
    const id = c.req.param("id");
    if (getFront(db, id)?.builtin) return bad(c, "builtin_front");
    const front = updateFront(db, id, input);
    if (!front) return notFound(c);
    changes.emit(null);
    return c.json(front);
  });

  app.delete("/api/fronts/:id", (c) => {
    const id = c.req.param("id");
    if (getFront(db, id)?.builtin) return bad(c, "builtin_front");
    if (!deleteFront(db, id)) return notFound(c);
    if (getSettings(db).activeFront === id) updateSettings(db, { activeFront: "abyssal" });
    changes.emit(null);
    return c.json({ ok: true });
  });

  app.patch("/api/settings", async (c) => {
    const input = await body(c);
    if (!input) return bad(c);
    const settings = updateSettings(db, input);
    changes.emit(null);
    return c.json(settings);
  });
}

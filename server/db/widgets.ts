import type { Widget } from "../../shared/api.ts";
import { cleanTokens } from "../../shared/tokens.ts";
import { cleanOptions, defaultOptions, WIDGET_BY_TYPE, type WidgetOptions } from "../../shared/widgets.ts";
import { type Db, newId, parseJson } from "./index.ts";

interface Row {
  id: string;
  board_id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  options: string;
  tokens: string;
  private: number;
}

const toWidget = (r: Row): Widget => ({
  id: r.id,
  boardId: r.board_id,
  type: r.type,
  x: r.x,
  y: r.y,
  w: r.w,
  h: r.h,
  options: parseJson<WidgetOptions>(r.options, {}),
  tokens: parseJson(r.tokens, {}),
  private: r.private === 1,
});

export const MAX_COLUMNS = 24;
export const MAX_ROWS = 400;

const int = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;

export function listWidgets(db: Db, boardId?: string): Widget[] {
  const rows = boardId
    ? db.query<Row, [string]>("SELECT * FROM widgets WHERE board_id = ? ORDER BY y, x").all(boardId)
    : db.query<Row, []>("SELECT * FROM widgets ORDER BY board_id, y, x").all();
  return rows.map(toWidget);
}

export function getWidget(db: Db, id: string): Widget | null {
  const r = db.query<Row, [string]>("SELECT * FROM widgets WHERE id = ?").get(id);
  return r ? toWidget(r) : null;
}

function save(db: Db, w: Widget) {
  db.query(
    `INSERT INTO widgets (id, board_id, type, x, y, w, h, options, tokens, private)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET x = excluded.x, y = excluded.y, w = excluded.w, h = excluded.h,
       options = excluded.options, tokens = excluded.tokens, private = excluded.private`,
  ).run(
    w.id,
    w.boardId,
    w.type,
    w.x,
    w.y,
    w.w,
    w.h,
    JSON.stringify(w.options),
    JSON.stringify(w.tokens),
    w.private ? 1 : 0,
  );
}

export function createWidget(
  db: Db,
  boardId: string,
  input: Record<string, unknown>,
  id = newId(),
): Widget | null {
  const type = typeof input.type === "string" ? WIDGET_BY_TYPE.get(input.type) : undefined;
  if (!type) return null;
  const w = int(input.w, type.minSize.w, MAX_COLUMNS, type.size.w);
  const widget: Widget = {
    id,
    boardId,
    type: type.type,
    x: int(input.x, 0, MAX_COLUMNS - w, 0),
    y: int(input.y, 0, MAX_ROWS, 0),
    w,
    h: int(input.h, type.minSize.h, MAX_ROWS, type.size.h),
    options: cleanOptions(type, input.options, defaultOptions(type)),
    tokens: cleanTokens(input.tokens),
    private: typeof input.private === "boolean" ? input.private : !!type.privateByDefault,
  };
  save(db, widget);
  return widget;
}

/** Applies a partial update. Geometry, options, tokens and privacy are each validated. */
export function updateWidget(db: Db, id: string, patch: Record<string, unknown>): Widget | null {
  const cur = getWidget(db, id);
  const type = cur && WIDGET_BY_TYPE.get(cur.type);
  if (!cur || !type) return null;
  const w = int(patch.w, type.minSize.w, MAX_COLUMNS, cur.w);
  const next: Widget = {
    ...cur,
    w,
    x: int(patch.x, 0, MAX_COLUMNS - w, Math.min(cur.x, MAX_COLUMNS - w)),
    y: int(patch.y, 0, MAX_ROWS, cur.y),
    h: int(patch.h, type.minSize.h, MAX_ROWS, cur.h),
    options: "options" in patch ? cleanOptions(type, patch.options, cur.options) : cur.options,
    tokens: "tokens" in patch ? cleanTokens(patch.tokens) : cur.tokens,
    private: typeof patch.private === "boolean" ? patch.private : cur.private,
  };
  save(db, next);
  return next;
}

/** Moves and resizes many widgets of one board in a single transaction. */
export function applyLayout(db: Db, boardId: string, items: unknown): Widget[] | null {
  if (!Array.isArray(items) || items.length > 500) return null;
  const run = db.transaction(() => {
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      const { id, x, y, w, h } = item as Record<string, unknown>;
      if (typeof id !== "string") continue;
      const cur = getWidget(db, id);
      if (cur?.boardId === boardId) updateWidget(db, id, { x, y, w, h });
    }
  });
  run();
  return listWidgets(db, boardId);
}

export function deleteWidget(db: Db, id: string): boolean {
  return db.query("DELETE FROM widgets WHERE id = ?").run(id).changes > 0;
}

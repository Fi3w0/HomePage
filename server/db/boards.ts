import type { Board } from "../../shared/api.ts";
import { cleanTokens } from "../../shared/tokens.ts";
import { type Db, newId, parseJson } from "./index.ts";

interface Row {
  id: string;
  name: string;
  sort: number;
  tokens: string;
}

const toBoard = (r: Row): Board => ({
  id: r.id,
  name: r.name,
  sort: r.sort,
  tokens: parseJson(r.tokens, {}),
});

export function listBoards(db: Db): Board[] {
  return db.query<Row, []>("SELECT * FROM boards ORDER BY sort, name").all().map(toBoard);
}

export function getBoard(db: Db, id: string): Board | null {
  const r = db.query<Row, [string]>("SELECT * FROM boards WHERE id = ?").get(id);
  return r ? toBoard(r) : null;
}

export const cleanName = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, 40) : fallback;

export function createBoard(db: Db, input: { name?: unknown; id?: string }): Board {
  const max = db.query<{ m: number | null }, []>("SELECT MAX(sort) AS m FROM boards").get()?.m ?? -1;
  const board: Board = {
    id: input.id ?? newId(),
    name: cleanName(input.name, "board"),
    sort: max + 1,
    tokens: {},
  };
  db.query("INSERT INTO boards (id, name, sort, tokens) VALUES (?, ?, ?, '{}')").run(
    board.id,
    board.name,
    board.sort,
  );
  return board;
}

export function updateBoard(db: Db, id: string, patch: Record<string, unknown>): Board | null {
  const cur = getBoard(db, id);
  if (!cur) return null;
  const next: Board = {
    ...cur,
    name: "name" in patch ? cleanName(patch.name, cur.name) : cur.name,
    sort: typeof patch.sort === "number" && Number.isInteger(patch.sort) ? patch.sort : cur.sort,
    tokens: "tokens" in patch ? cleanTokens(patch.tokens) : cur.tokens,
  };
  db.query("UPDATE boards SET name = ?, sort = ?, tokens = ? WHERE id = ?").run(
    next.name,
    next.sort,
    JSON.stringify(next.tokens),
    id,
  );
  return next;
}

/** Deletes a board and its widgets. The last board can't be deleted. */
export function deleteBoard(db: Db, id: string): boolean {
  const count = db.query<{ n: number }, []>("SELECT COUNT(*) AS n FROM boards").get()?.n ?? 0;
  if (count <= 1) return false;
  return db.query("DELETE FROM boards WHERE id = ?").run(id).changes > 0;
}

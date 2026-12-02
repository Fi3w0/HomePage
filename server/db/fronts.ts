import { BUILTIN_FRONTS, type Front, isFrontBase } from "../../shared/fronts.ts";
import { cleanTokens } from "../../shared/tokens.ts";
import { cleanName } from "./boards.ts";
import { type Db, newId, parseJson } from "./index.ts";

interface Row {
  id: string;
  name: string;
  base: string;
  tokens: string;
}

const toFront = (r: Row): Front | null =>
  isFrontBase(r.base) ? { id: r.id, name: r.name, base: r.base, tokens: parseJson(r.tokens, {}) } : null;

/** Built-in fronts first, then saved ones. */
export function listFronts(db: Db): Front[] {
  const custom = db
    .query<Row, []>("SELECT * FROM fronts ORDER BY name")
    .all()
    .map(toFront)
    .filter((f): f is Front => !!f);
  return [...BUILTIN_FRONTS, ...custom];
}

export function getFront(db: Db, id: string): Front | null {
  const builtin = BUILTIN_FRONTS.find((f) => f.id === id);
  if (builtin) return builtin;
  const r = db.query<Row, [string]>("SELECT * FROM fronts WHERE id = ?").get(id);
  return r ? toFront(r) : null;
}

export function createFront(db: Db, input: Record<string, unknown>, id = newId()): Front | null {
  if (!isFrontBase(input.base)) return null;
  const front: Front = {
    id,
    name: cleanName(input.name, "my front"),
    base: input.base,
    tokens: cleanTokens(input.tokens),
  };
  db.query("INSERT INTO fronts (id, name, base, tokens) VALUES (?, ?, ?, ?)").run(
    front.id,
    front.name,
    front.base,
    JSON.stringify(front.tokens),
  );
  return front;
}

/** Built-in fronts are read-only; editing one means saving a copy first. */
export function updateFront(db: Db, id: string, patch: Record<string, unknown>): Front | null {
  const cur = getFront(db, id);
  if (!cur || cur.builtin) return null;
  const next: Front = {
    ...cur,
    name: "name" in patch ? cleanName(patch.name, cur.name) : cur.name,
    base: isFrontBase(patch.base) ? patch.base : cur.base,
    tokens: "tokens" in patch ? cleanTokens(patch.tokens) : cur.tokens,
  };
  db.query("UPDATE fronts SET name = ?, base = ?, tokens = ? WHERE id = ?").run(
    next.name,
    next.base,
    JSON.stringify(next.tokens),
    id,
  );
  return next;
}

export function deleteFront(db: Db, id: string): boolean {
  return db.query("DELETE FROM fronts WHERE id = ?").run(id).changes > 0;
}

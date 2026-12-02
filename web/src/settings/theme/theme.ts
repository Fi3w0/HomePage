import type { State } from "../../../../shared/api.ts";
import { type Front, resolveFront } from "../../../../shared/fronts.ts";
import { TOKENS, type TokenGroup, type TokenMap } from "../../../../shared/tokens.ts";
import { newId, type Op } from "../../editor/ops.ts";
import { settingsOp } from "../edits.ts";

// Operations for the theme editor. Built-in fronts are read-only: the first
// change to one saves a copy under your name and switches to it.

export const activeFront = (s: State): Front =>
  s.fronts.find((f) => f.id === s.settings.activeFront) ?? (s.fronts[0] as Front);

export const resolved = (f: Front): TokenMap => resolveFront(f);

/** A name not used by any front yet: "Night console custom", "… custom 2", … */
export function freeName(s: State, wanted: string): string {
  const taken = new Set(s.fronts.map((f) => f.name.toLowerCase()));
  if (!taken.has(wanted.toLowerCase())) return wanted.slice(0, 40);
  for (let i = 2; ; i++) if (!taken.has(`${wanted} ${i}`.toLowerCase())) return `${wanted} ${i}`.slice(0, 40);
}

/** Adds a front and makes it the active one. */
export function addFrontOps(s: State, front: Omit<Front, "id">): Op[] {
  const f: Front = { ...front, id: newId() };
  return [{ kind: "addFront", front: f }, settingsOp(s, { activeFront: f.id })];
}

/** Sets tokens on the active front (a copy first when it is built in). `null` clears a token back to the base. */
export function tokenOps(s: State, patch: Record<string, TokenMap[string] | null>): Op[] {
  const front = activeFront(s);
  const apply = (tokens: TokenMap) => {
    const next = { ...tokens };
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) delete next[k];
      else next[k] = v;
    }
    return next;
  };
  if (front.builtin) {
    return addFrontOps(s, { name: freeName(s, `${front.name} custom`), base: front.base, tokens: apply({}) });
  }
  return [
    { kind: "front", id: front.id, before: { tokens: front.tokens }, after: { tokens: apply(front.tokens) } },
  ];
}

/** Clears every token of these groups on the active front, back to its base. */
export function resetGroupsOps(s: State, groups: readonly TokenGroup[]): Op[] {
  const front = activeFront(s);
  if (front.builtin) return [];
  const keys = TOKENS.filter((t) => groups.includes(t.group)).map((t) => t.key);
  const patch: Record<string, null> = {};
  for (const k of keys) if (k in front.tokens) patch[k] = null;
  return Object.keys(patch).length ? tokenOps(s, patch) : [];
}

/** Deletes a custom front; when it was active, the board goes back to Abyssal first. */
export function removeFrontOps(s: State, front: Front): Op[] {
  const ops: Op[] = [];
  if (s.settings.activeFront === front.id) ops.push(settingsOp(s, { activeFront: "abyssal" }));
  ops.push({ kind: "removeFront", front });
  return ops;
}

/** Lets the browser save a file (theme export). */
export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "theme"
  }.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

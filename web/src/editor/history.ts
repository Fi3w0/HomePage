import { invertAll, type Op } from "./ops.ts";

// Undo and redo for one editing session. Typing in one field makes many small
// entries; those with the same key close together merge into one, so a single
// undo takes back the whole word rather than one letter.

export interface Entry {
  label: string;
  ops: Op[];
  /** Entries with the same key merge while they keep coming within COALESCE_MS. */
  key?: string;
  at: number;
}

export const COALESCE_MS = 2000;
const LIMIT = 200;

function merge(first: Op, next: Op): Op | null {
  if (first.kind !== next.kind) return null;
  if (first.kind === "widget" && next.kind === "widget" && first.id === next.id)
    return { ...next, before: { ...next.before, ...first.before } };
  if (first.kind === "board" && next.kind === "board" && first.id === next.id)
    return { ...next, before: { ...next.before, ...first.before } };
  if (first.kind === "front" && next.kind === "front" && first.id === next.id)
    return { ...next, before: { ...next.before, ...first.before } };
  if (first.kind === "settings" && next.kind === "settings")
    return { ...next, before: { ...next.before, ...first.before } };
  return null;
}

export class History {
  #done: Entry[] = [];
  #undone: Entry[] = [];

  get canUndo() {
    return this.#done.length > 0;
  }
  get canRedo() {
    return this.#undone.length > 0;
  }
  /** Label of the entry Undo would take back. */
  get undoLabel() {
    return this.#done.at(-1)?.label ?? "";
  }
  get redoLabel() {
    return this.#undone.at(-1)?.label ?? "";
  }

  push(entry: Entry) {
    this.#undone = [];
    const last = this.#done.at(-1);
    if (
      last &&
      entry.key &&
      last.key === entry.key &&
      entry.at - last.at < COALESCE_MS &&
      last.ops.length === 1 &&
      entry.ops.length === 1
    ) {
      const merged = merge(last.ops[0] as Op, entry.ops[0] as Op);
      if (merged) {
        this.#done[this.#done.length - 1] = { ...entry, ops: [merged] };
        return;
      }
    }
    this.#done.push(entry);
    if (this.#done.length > LIMIT) this.#done.shift();
  }

  /** The operations that take back the latest entry, or null when there is none. */
  undo(): Op[] | null {
    const entry = this.#done.pop();
    if (!entry) return null;
    this.#undone.push(entry);
    return invertAll(entry.ops);
  }

  /** The operations that redo the latest undone entry. */
  redo(): Op[] | null {
    const entry = this.#undone.pop();
    if (!entry) return null;
    this.#done.push({ ...entry, key: undefined });
    return entry.ops;
  }

  clear() {
    this.#done = [];
    this.#undone = [];
  }
}

import { compact } from "../lib/layout.ts";
import type { Box } from "./ops.ts";

// Placement rules for the layout editor: a moved or resized widget takes the
// cells it was dropped on, widgets in the way are pushed down below it, and
// then everything moves up again so no holes are left.

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export interface Size {
  w: number;
  h: number;
}

/** Keeps a box inside the grid and at least its widget's minimum size. */
export function clampBox(box: Box, columns: number, min: Size): Box {
  const w = Math.min(columns, Math.max(min.w, Math.round(box.w)));
  const h = Math.max(min.h, Math.round(box.h));
  const x = Math.min(columns - w, Math.max(0, Math.round(box.x)));
  const y = Math.max(0, Math.round(box.y));
  return { ...box, x, y, w, h };
}

/** The layout after `target` (one of the boxes, by id) is put where it was dropped. */
export function place(boxes: readonly Box[], target: Box, columns: number, min: Size): Box[] {
  const moved = clampBox(target, columns, min);
  const from = boxes.find((b) => b.id === moved.id) ?? moved;
  const placed: Box[] = [moved];
  const others = boxes.filter((b) => b.id !== moved.id).sort((a, b) => a.y - b.y || a.x - b.x);
  // Dropped onto a widget that fits where this one came from: the two swap.
  const swap = others.find(
    (o) =>
      overlaps(moved, o) &&
      o.w <= from.w &&
      o.h <= from.h &&
      !overlaps(moved, { ...o, x: from.x, y: from.y }) &&
      others.every((p) => p === o || !overlaps(p, { ...o, x: from.x, y: from.y })),
  );
  for (const other of others) {
    const box = other === swap ? { ...other, x: from.x, y: from.y } : { ...other };
    // Dragged down onto a widget it used to sit above: that widget swaps up
    // over it when there is room, otherwise compaction would undo the move.
    if (from.y < box.y && overlaps(moved, box)) {
      const up = { ...box, y: moved.y - box.h };
      if (up.y >= 0 && !placed.some((p) => overlaps(p, up))) {
        placed.push(up);
        continue;
      }
    }
    for (;;) {
      const hits = placed.filter((p) => overlaps(p, box));
      if (!hits.length) break;
      box.y = Math.max(...hits.map((p) => p.y + p.h));
    }
    placed.push(box);
  }
  return closeGaps(boxes, placed, columns, moved.id);
}

const key = (boxes: readonly Box[]) =>
  boxes
    .map((b) => `${b.id}:${b.x},${b.y},${b.w},${b.h}`)
    .sort()
    .join("|");

const cellsOf = (boxes: readonly Box[]) => {
  const cells = new Set<string>();
  for (const b of boxes)
    for (let x = b.x; x < b.x + b.w; x++) for (let y = b.y; y < b.y + b.h; y++) cells.add(`${x},${y}`);
  return cells;
};

/**
 * Closes the holes a move or resize left: everything moves up, then widgets
 * widen into cells that were covered before and are empty now, and a shorter
 * column's last widget grows down to the bottom. Empty space that was there
 * before stays. `keep` (the widget being moved or resized) never grows by
 * itself, so shrinking it hands the space to its neighbours.
 */
export function closeGaps(
  before: readonly Box[],
  after: readonly Box[],
  columns: number,
  keep?: string,
): Box[] {
  const had = cellsOf(before);
  let out = compact(after);
  for (let i = 0; i < 8; i++) {
    const next = compact(widen(out, columns, had, keep));
    if (key(next) === key(out)) break;
    out = next;
  }
  return deepen(out, had, keep);
}

/** Widens widgets into free, previously covered columns beside them, right first, then left. */
function widen(boxes: readonly Box[], columns: number, had: ReadonlySet<string>, keep?: string): Box[] {
  const out = boxes.map((b) => ({ ...b }));
  const free = (self: Box, box: Box) =>
    out.every((o) => o === self || !overlaps(o, box)) && [...cellsOf([box])].every((c) => had.has(c));
  for (const b of [...out].sort((a, c) => c.x - a.x)) {
    if (b.id === keep) continue;
    while (b.x + b.w < columns && free(b, { ...b, w: b.w + 1 })) b.w++;
  }
  for (const b of [...out].sort((a, c) => a.x - c.x)) {
    if (b.id === keep) continue;
    while (b.x > 0 && free(b, { ...b, x: b.x - 1, w: b.w + 1 })) {
      b.x--;
      b.w++;
    }
  }
  return out;
}

/** Lets widgets grow down into free, previously covered space under them, as far as the board's bottom. */
function deepen(boxes: readonly Box[], had: ReadonlySet<string>, keep?: string): Box[] {
  const out = boxes.map((b) => ({ ...b }));
  const bottom = out.reduce((m, b) => Math.max(m, b.y + b.h), 0);
  const free = (self: Box, box: Box) =>
    out.every((o) => o === self || !overlaps(o, box)) && [...cellsOf([box])].every((c) => had.has(c));
  for (const b of [...out].sort((a, c) => c.y + c.h - (a.y + a.h))) {
    if (b.id === keep) continue;
    while (b.y + b.h < bottom && free(b, { ...b, h: b.h + 1 })) b.h++;
  }
  return out;
}

/** Where a new widget goes: the left edge, under everything else. */
export function spotFor(
  boxes: readonly Box[],
  size: Size,
  columns: number,
): Pick<Box, "x" | "y" | "w" | "h"> {
  const y = boxes.reduce((max, b) => Math.max(max, b.y + b.h), 0);
  return { x: 0, y, w: Math.min(size.w, columns), h: size.h };
}

export interface Metrics {
  /** Grid element left and top, in page pixels. */
  left: number;
  top: number;
  width: number;
  columns: number;
  rowHeight: number;
  gap: number;
}

/** Width of one column in pixels. */
export const columnWidth = (m: Metrics) => (m.width - m.gap * (m.columns - 1)) / m.columns;

/** Grid steps covered by a pointer movement of dx, dy pixels. */
export function steps(m: Metrics, dx: number, dy: number): { cols: number; rows: number } {
  return {
    cols: Math.round(dx / (columnWidth(m) + m.gap)),
    rows: Math.round(dy / (m.rowHeight + m.gap)),
  };
}

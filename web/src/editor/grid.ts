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
  for (const other of others) {
    const box = { ...other };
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
  return compact(placed);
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

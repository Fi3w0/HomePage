import type { Widget } from "../../../shared/api.ts";

type Box = Pick<Widget, "x" | "y" | "w" | "h">;

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Moves every widget up as far as it can go without overlapping one above it,
 * keeping columns and order. Closes the holes left by hidden private widgets;
 * a layout with no holes comes back unchanged.
 */
export function compact<T extends Box>(widgets: readonly T[]): T[] {
  const sorted = [...widgets].sort((a, b) => a.y - b.y || a.x - b.x);
  const placed: T[] = [];
  for (const w of sorted) {
    let y = w.y;
    while (y > 0 && !placed.some((p) => overlaps(p, { ...w, y: y - 1 }))) y--;
    placed.push({ ...w, y });
  }
  return placed;
}

/**
 * Widens widgets into empty columns beside them (right first, then left), so a
 * hidden widget doesn't leave a gap in its row. Positions are never moved past
 * another widget, and a full row comes back unchanged.
 */
export function fill<T extends Box>(widgets: readonly T[], columns: number): T[] {
  const out = widgets.map((w) => ({ ...w }));
  const free = (self: T, box: Box) => out.every((o) => o === self || !overlaps(o, box));
  for (const w of [...out].sort((a, b) => b.x - a.x)) {
    while (w.x + w.w < columns && free(w, { ...w, w: w.w + 1 })) w.w++;
  }
  for (const w of [...out].sort((a, b) => a.x - b.x)) {
    while (w.x > 0 && free(w, { ...w, x: w.x - 1, w: w.w + 1 })) {
      w.x--;
      w.w++;
    }
  }
  return out;
}

/**
 * Lets widgets grow down into empty space beneath them, as far as the bottom
 * of the board, so a shorter column doesn't leave a hole under its last card
 * (for example when a private widget above it is hidden).
 */
export function stretch<T extends Box>(widgets: readonly T[]): T[] {
  const out = widgets.map((w) => ({ ...w }));
  const bottom = out.reduce((max, w) => Math.max(max, w.y + w.h), 0);
  const free = (self: T, box: Box) => out.every((o) => o === self || !overlaps(o, box));
  for (const w of [...out].sort((a, b) => b.y + b.h - (a.y + a.h))) {
    while (w.y + w.h < bottom && free(w, { ...w, h: w.h + 1 })) w.h++;
  }
  return out;
}

/** The board as shown: holes from hidden widgets closed sideways, then upward, then from below. */
export const arrange = <T extends Box>(widgets: readonly T[], columns: number): T[] =>
  stretch(compact(fill(widgets, columns)));

import type { Widget } from "../../../shared/api.ts";

type Box = Pick<Widget, "x" | "y" | "w" | "h">;

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Moves every widget up as far as it can go without overlapping one above it,
 * keeping columns and order. The layout editor uses it after a drag so no
 * holes are left; a layout with no holes comes back unchanged.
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

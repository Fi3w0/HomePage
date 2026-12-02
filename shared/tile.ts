// Tiling for hidden and deleted widgets, the way a tiling window manager does
// it: the board is read as nested rows and columns (cuts that cross the whole
// area without splitting a widget), and when a widget goes, the others in its
// row or column share its space in proportion to their sizes.

export interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

type Node =
  | { kind: "leaf"; box: Box }
  | { kind: "rows" | "cols"; parts: { node: Node | null; size: number }[] }
  /** Can't be cut into rows or columns: these keep their positions. */
  | { kind: "loose"; boxes: Box[] };

interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Positions where a straight cut crosses no widget, splitting [start, end) into bands. */
function bands(boxes: Box[], start: number, end: number, axis: "y" | "x"): [number, number][] {
  const lo = (b: Box) => (axis === "y" ? b.y : b.x);
  const hi = (b: Box) => (axis === "y" ? b.y + b.h : b.x + b.w);
  const cuts = [...new Set(boxes.flatMap((b) => [lo(b), hi(b)]))]
    .filter((p) => p > start && p < end && boxes.every((b) => !(lo(b) < p && p < hi(b))))
    .sort((a, b) => a - b);
  const edges = [start, ...cuts, end];
  return edges.slice(1).map((e, i) => [edges[i] as number, e]);
}

function build(boxes: Box[], area: Area): Node | null {
  if (!boxes.length) return null;
  if (boxes.length === 1) return { kind: "leaf", box: boxes[0] as Box };
  for (const axis of ["y", "x"] as const) {
    const start = axis === "y" ? area.y : area.x;
    const end = start + (axis === "y" ? area.h : area.w);
    const split = bands(boxes, start, end, axis);
    if (split.length < 2) continue;
    return {
      kind: axis === "y" ? "rows" : "cols",
      parts: split.map(([a, b]) => {
        const inside = boxes.filter(
          (box) => (axis === "y" ? box.y : box.x) >= a && (axis === "y" ? box.y : box.x) < b,
        );
        const sub = axis === "y" ? { ...area, y: a, h: b - a } : { ...area, x: a, w: b - a };
        return { node: build(inside, sub), size: b - a };
      }),
    };
  }
  return { kind: "loose", boxes };
}

const shows = (node: Node | null, hidden: ReadonlySet<string>): boolean => {
  if (!node) return false;
  if (node.kind === "leaf") return !hidden.has(node.box.id);
  if (node.kind === "loose") return node.boxes.some((b) => !hidden.has(b.id));
  return node.parts.some((p) => shows(p.node, hidden));
};

/** Splits `total` cells by weight, in whole cells, at least one each (largest remainder). */
export function share(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const exact = weights.map((w) => (w / sum) * total);
  const out = exact.map((e) => Math.max(1, Math.floor(e)));
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = exact.map((e, i) => ({ i, r: e - Math.floor(e) })).sort((a, b) => b.r - a.r);
  for (let k = 0; left > 0 && order.length; k = (k + 1) % order.length, left--) {
    const i = (order[k] as { i: number }).i;
    out[i] = (out[i] as number) + 1;
  }
  return out;
}

function lay(node: Node, area: Area, hidden: ReadonlySet<string>, out: Box[]) {
  if (node.kind === "leaf") {
    out.push({ ...node.box, ...area });
    return;
  }
  if (node.kind === "loose") {
    for (const b of node.boxes) if (!hidden.has(b.id)) out.push({ ...b });
    return;
  }
  const visible = node.parts.filter((p) => shows(p.node, hidden));
  const rows = node.kind === "rows";
  const sizes = share(
    rows ? area.h : area.w,
    visible.map((p) => p.size),
  );
  let at = rows ? area.y : area.x;
  visible.forEach((p, i) => {
    const size = sizes[i] as number;
    lay(p.node as Node, rows ? { ...area, y: at, h: size } : { ...area, x: at, w: size }, hidden, out);
    at += size;
  });
}

/**
 * The visible widgets after `hidden` ones are taken out, re-tiled so their
 * row or column closes up. Nothing hidden: positions come back unchanged.
 * Only id and position change; every other field is kept.
 */
export function tile<T extends Box>(boxes: readonly T[], hidden: ReadonlySet<string>, columns: number): T[] {
  if (!boxes.some((b) => hidden.has(b.id))) return boxes.map((b) => ({ ...b }));
  const height = boxes.reduce((m, b) => Math.max(m, b.y + b.h), 0);
  const tree = build([...boxes], {
    x: 0,
    y: 0,
    w: Math.max(columns, ...boxes.map((b) => b.x + b.w)),
    h: height,
  });
  const placed: Box[] = [];
  if (tree && shows(tree, hidden)) lay(tree, { x: 0, y: 0, w: columns, h: height }, hidden, placed);
  const at = new Map(placed.map((b) => [b.id, b]));
  return boxes
    .filter((b) => !hidden.has(b.id))
    .map((b) => {
      const p = at.get(b.id);
      return p ? { ...b, x: p.x, y: p.y, w: p.w, h: p.h } : { ...b };
    });
}

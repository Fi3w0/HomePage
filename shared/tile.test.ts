import { describe, expect, test } from "bun:test";
import { V1_LAYOUT } from "../server/db/seed.ts";
import { share, tile } from "./tile.ts";

// The seeded board, ids by type (the second news card is "games").
const board = V1_LAYOUT.map((w, i) => ({
  id: w.type === "news" && i > 10 ? "games" : w.type,
  x: w.x,
  y: w.y,
  w: w.w,
  h: w.h,
}));
const at = (boxes: { id: string }[], id: string) => {
  const b = boxes.find((x) => x.id === id) as { x: number; y: number; w: number; h: number } | undefined;
  return b && [b.x, b.y, b.w, b.h];
};

describe("tile", () => {
  test("nothing hidden: unchanged", () => {
    expect(tile(board, new Set(), 12)).toEqual(board);
  });

  test("a hidden card's row neighbours share its columns", () => {
    const out = tile(board, new Set(["discord"]), 12);
    expect(at(out, "github")).toEqual([0, 4, 6, 6]);
    expect(at(out, "music")).toEqual([6, 4, 6, 6]);
    expect(out.some((b) => b.id === "discord")).toBe(false);
  });

  test("a hidden card's column neighbours share its rows, in proportion", () => {
    const out = tile(board, new Set(["docker"]), 12);
    // Left column is 23 rows: minecraft 4, steam 7, wishlist 5 share them 6 / 10 / 7.
    expect(at(out, "minecraft")).toEqual([0, 10, 6, 6]);
    expect(at(out, "steam")).toEqual([0, 16, 6, 10]);
    expect(at(out, "wishlist")).toEqual([0, 26, 6, 7]);
    // The right column doesn't move.
    expect(at(out, "twitch")).toEqual([6, 10, 6, 6]);
    expect(at(out, "games")).toEqual([6, 22, 6, 11]);
  });

  test("the board keeps its height and no cells overlap", () => {
    const out = tile(board, new Set(["discord", "docker"]), 12);
    const cells = new Set<string>();
    for (const b of out)
      for (let x = b.x; x < b.x + b.w; x++)
        for (let y = b.y; y < b.y + b.h; y++) {
          expect(cells.has(`${x},${y}`)).toBe(false);
          cells.add(`${x},${y}`);
        }
    expect(Math.max(...out.map((b) => b.y + b.h))).toBe(33);
    expect(cells.size).toBe(12 * 33);
  });

  test("a whole hidden column gives its width to the other", () => {
    const out = tile(board, new Set(["twitch", "news", "games"]), 12);
    expect(at(out, "minecraft")).toEqual([0, 10, 12, 4]);
  });

  test("a layout that can't be cut keeps its positions", () => {
    // A pinwheel: no straight cut crosses the area without splitting a card.
    const pin = [
      { id: "a", x: 0, y: 0, w: 2, h: 1 },
      { id: "b", x: 2, y: 0, w: 1, h: 2 },
      { id: "c", x: 1, y: 2, w: 2, h: 1 },
      { id: "d", x: 0, y: 1, w: 1, h: 2 },
      { id: "e", x: 1, y: 1, w: 1, h: 1 },
    ];
    expect(tile(pin, new Set(["e"]), 3)).toEqual(pin.filter((b) => b.id !== "e"));
  });

  test("share splits whole cells by weight", () => {
    expect(share(12, [4, 4])).toEqual([6, 6]);
    expect(share(21, [4, 5, 5])).toEqual([6, 8, 7]);
    expect(share(10, [1, 1, 1]).reduce((a, b) => a + b)).toBe(10);
  });
});

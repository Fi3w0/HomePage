import { expect, test } from "bun:test";
import { compact } from "./layout.ts";

const box = (id: string, x: number, y: number, w: number, h: number) => ({ id, x, y, w, h });

test("a layout without holes is unchanged", () => {
  const layout = [box("a", 0, 0, 12, 2), box("b", 0, 2, 6, 4), box("c", 6, 2, 6, 4)];
  expect(compact(layout)).toEqual(layout);
});

test("widgets rise into a hole left above them", () => {
  const out = compact([
    box("head", 0, 0, 12, 10),
    box("mc", 0, 10, 6, 4),
    box("twitch", 6, 10, 6, 11),
    box("steam", 0, 21, 6, 5),
  ]);
  expect(out.find((w) => w.id === "steam")?.y).toBe(14);
  expect(out.find((w) => w.id === "twitch")?.y).toBe(10);
});

test("a widget never rises through one above it", () => {
  const out = compact([box("wide", 0, 0, 12, 3), box("small", 4, 8, 2, 2)]);
  expect(out.find((w) => w.id === "small")?.y).toBe(3);
});

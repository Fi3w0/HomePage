import { expect, test } from "bun:test";
import { arrange, compact, fill } from "./layout.ts";

const box = (id: string, x: number, y: number, w: number, h: number) => ({ id, x, y, w, h });

test("a layout without holes is unchanged", () => {
  const layout = [box("a", 0, 0, 12, 2), box("b", 0, 2, 6, 4), box("c", 6, 2, 6, 4)];
  expect(compact(layout)).toEqual(layout);
});

test("widgets rise into the hole a hidden widget leaves", () => {
  // v1 layout without docker (private): steam rises under minecraft.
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

test("a row with a hidden widget closes up", () => {
  // github, music, (discord hidden): music takes the free columns.
  const out = fill([box("gh", 0, 4, 4, 6), box("music", 4, 4, 4, 6)], 12);
  expect(out.map((w) => [w.id, w.x, w.w])).toEqual([
    ["gh", 0, 4],
    ["music", 4, 8],
  ]);
});

test("a widget alone on the right grows left", () => {
  expect(fill([box("a", 6, 0, 6, 2)], 12)[0]).toMatchObject({ x: 0, w: 12 });
});

test("full rows and partial overlaps stay put", () => {
  const layout = [box("a", 0, 0, 6, 4), box("b", 6, 0, 6, 2), box("c", 6, 2, 3, 2)];
  // c widens into columns 9-11, which nothing else uses in its rows.
  expect(fill(layout, 12).find((w) => w.id === "c")).toMatchObject({ x: 6, w: 6 });
  expect(fill(layout, 12).find((w) => w.id === "b")).toMatchObject({ x: 6, w: 6 });
});

test("v1 board as a visitor: music widens, steam rises, nothing jumps to full width", async () => {
  const { V1_LAYOUT } = await import("../../../server/db/seed.ts");
  const visitor = V1_LAYOUT.filter((w) => w.type !== "discord" && w.type !== "docker").map((w, i) => ({
    ...w,
    id: `${w.type}${i}`,
  }));
  const out = compact(fill(visitor, 12));
  const by = (id: string) => out.find((w) => w.id.startsWith(id));
  expect(by("music")).toMatchObject({ x: 4, w: 8 });
  expect(by("steam")).toMatchObject({ x: 0, y: 14, w: 6 });
  for (const w of out.filter((w) => w.type === "news")) expect(w.w).toBe(6);
});

test("a shorter column's last widget stretches to the bottom", () => {
  // Docker hidden: the left column ends early; wishlist grows to meet games.
  const out = arrange(
    // The seeded board with docker (0, 14, 6×7) left out, as a visitor gets it.
    [
      box("head", 0, 0, 12, 10),
      box("mc", 0, 10, 6, 4),
      box("twitch", 6, 10, 6, 8),
      box("tech", 6, 18, 6, 6),
      box("steam", 0, 21, 6, 5),
      box("games", 6, 24, 6, 7),
      box("wish", 0, 26, 6, 5),
    ],
    12,
  );
  expect(out.find((w) => w.id === "steam")).toEqual(box("steam", 0, 14, 6, 5));
  expect(out.find((w) => w.id === "wish")).toEqual(box("wish", 0, 19, 6, 12));
  expect(out.find((w) => w.id === "games")).toEqual(box("games", 6, 24, 6, 7));
});

test("level columns are left alone", () => {
  const layout = [box("a", 0, 0, 6, 4), box("b", 6, 0, 6, 2), box("c", 6, 2, 6, 2)];
  expect(arrange(layout, 12)).toEqual(layout);
});

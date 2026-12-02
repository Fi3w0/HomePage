import { expect, test } from "bun:test";
import { boardFromPath, boardPath } from "./boards.ts";

test("board paths round-trip", () => {
  expect(boardFromPath(boardPath("my games"))).toBe("my games");
  expect(boardFromPath("/")).toBeNull();
  expect(boardFromPath("/settings")).toBeNull();
});

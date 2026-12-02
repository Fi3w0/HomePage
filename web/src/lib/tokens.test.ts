import { expect, test } from "bun:test";
import { tokenAttrs, tokenStyle } from "./tokens.ts";

test("tokens become css variables with units", () => {
  expect(tokenStyle({ "text.size": 13, accent: "#abcdef", density: 1.2 })).toBe(
    "--text-size: 13px; --accent: #abcdef; --density: 1.2",
  );
});

test("wallpaper becomes a url and unknown keys are dropped", () => {
  expect(tokenStyle({ "bg.wallpaper": "/bg.jpg", nope: 1 })).toBe('--bg-wallpaper: url("/bg.jpg")');
  expect(tokenStyle({ "bg.wallpaper": "" })).toBe("--bg-wallpaper: none");
});

test("selects and toggles also become data attributes", () => {
  expect(tokenAttrs({ shape: "pill", brackets: true, gap: 4 })).toEqual({
    "data-shape": "pill",
    "data-brackets": "true",
  });
});

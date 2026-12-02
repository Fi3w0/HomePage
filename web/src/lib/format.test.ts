import { expect, test } from "bun:test";
import {
  ago,
  change,
  clockTime,
  compactNumber,
  dayPart,
  duration,
  hours,
  hueOf,
  hues,
  longDate,
  until,
} from "./format.ts";

const MIN = 60_000;

test("ago", () => {
  const now = 1_000 * 86_400_000;
  expect([0, 5, 180, 2 * 1440, 21 * 1440, 120 * 1440].map((m) => ago(now - m * MIN, now))).toEqual([
    "now",
    "5m",
    "3h",
    "2d",
    "3w",
    "4mo",
  ]);
});

test("duration, numbers and hours", () => {
  expect([45, 120, 134].map(duration)).toEqual(["45m", "2h", "2h 14m"]);
  expect([980, 4210, 31_000, 1_300_000].map(compactNumber)).toEqual(["980", "4.2k", "31k", "1.3m"]);
  expect([0.3, 9.4, 1747.9].map(hours)).toEqual(["0.3h", "9.4h", "1,748h"]);
});

test("clock and date", () => {
  const d = new Date(2026, 11, 2, 3, 25, 9);
  expect(clockTime(d)).toBe("03:25");
  expect(clockTime(d, { seconds: true })).toBe("03:25:09");
  expect(clockTime(new Date(2026, 11, 2, 15, 5), { hour12: true })).toBe("3:05 pm");
  expect(longDate(d)).toBe("wednesday · 2 dec 2026");
  expect([3, 9, 14, 19, 23].map(dayPart)).toEqual(["night", "morning", "afternoon", "evening", "night"]);
});

test("week change and stable hues", () => {
  expect(change(742, 515)).toBe("+3h 47m");
  expect(change(690, 802)).toBe("−1h 52m");
  expect(change(204, 0)).toBe("new");
  expect(change(60, 60)).toBe("same");
  expect(hueOf("Terraria")).toBe(hueOf("Terraria"));
  expect(hueOf("Terraria")).toBeGreaterThanOrEqual(0);
  expect(hueOf("Terraria")).toBeLessThan(5);
  const h = hues(["Terraria", "IntelliJ IDEA", "Spotify", "Deadlock", "Minecraft"]);
  expect(new Set(h.values()).size).toBe(5);
});

test("until", () => {
  const now = 1_000 * 86_400_000;
  expect([-5, 0, 30, 26 * 60, 9 * 1440].map((m) => until(now + m * MIN, now))).toEqual([
    "now",
    "now",
    "30m",
    "1d",
    "1w",
  ]);
});

import { expect, test } from "bun:test";
import { inExtensionFrame } from "./frame.ts";

const site = { origin: "https://home.example.com" };

test("the top page isn't embedded", () => {
  const w = { top: null as unknown, parent: { location: site }, location: site };
  w.top = w;
  expect(inExtensionFrame(w)).toBe(false);
});

test("the settings preview frame (same site) isn't embedded", () => {
  expect(inExtensionFrame({ top: {}, parent: { location: site }, location: site })).toBe(false);
});

test("a frame in the extension's page is", () => {
  const parent = {
    get location(): { origin: string } {
      throw new Error("cross-origin");
    },
  };
  expect(inExtensionFrame({ top: {}, parent, location: site })).toBe(true);
  expect(
    inExtensionFrame({ top: {}, parent: { location: { origin: "moz-extension://x" } }, location: site }),
  ).toBe(true);
});

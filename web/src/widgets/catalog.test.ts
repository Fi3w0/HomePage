import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WIDGET_TYPES } from "../../../shared/widgets.ts";

// index.ts imports .svelte files, which bun test can't load; read its keys instead.
test("every widget type in the catalog has a component", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const keys = [...source.matchAll(/^ {2}(\w+): \w+,$/gm)].map((m) => m[1]);
  expect(keys.sort()).toEqual(WIDGET_TYPES.map((w) => w.type).sort());
});

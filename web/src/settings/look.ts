import type { State } from "../../../shared/api.ts";
import { BUILTIN_FRONTS, resolveFront } from "../../../shared/fronts.ts";
import type { TokenMap } from "../../../shared/tokens.ts";

// The settings app always wears the built-in Abyssal front, whatever front the board uses.
export const SETTINGS_TOKENS: TokenMap = resolveFront(
  BUILTIN_FRONTS.find((f) => f.id === "abyssal") ?? { base: "abyssal", tokens: {} },
);

const num = (key: string, fallback: number) => {
  const v = SETTINGS_TOKENS[key];
  return typeof v === "number" ? v : fallback;
};

/** Pixel size of a w × h widget on a full-width board in this look. */
export function widgetPixels(w: number, h: number): { width: number; height: number } {
  const columns = num("grid.columns", 12);
  const gap = num("gap", 14) * num("density", 1);
  const inner = num("page.width", 1500) - 2 * num("page.pad", 32);
  const col = (inner - gap * (columns - 1)) / columns;
  return { width: w * col + (w - 1) * gap, height: h * num("grid.row", 56) + (h - 1) * gap };
}

/** Grid columns of the board's active front, which new widgets must fit. */
export function boardColumns(state: State): number {
  const front = state.fronts.find((f) => f.id === state.settings.activeFront);
  const v = front ? resolveFront(front)["grid.columns"] : undefined;
  return typeof v === "number" ? v : 12;
}

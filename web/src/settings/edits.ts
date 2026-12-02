import type { Board, Settings, State, Widget } from "../../../shared/api.ts";
import {
  defaultOptions,
  type OptionValue,
  WIDGET_BY_TYPE,
  type WidgetType,
} from "../../../shared/widgets.ts";
import type { BoardPatch, Op } from "../editor/ops.ts";

// Builders for the operations settings pages make. Each records the value it
// replaces so undo can put it back.

// Values here may be Svelte state proxies, which structuredClone refuses.
// Options are plain JSON, so a JSON copy is exact.
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const typeOf = (w: Widget): WidgetType | undefined => WIDGET_BY_TYPE.get(w.type);
export const labelOf = (w: Widget) => typeOf(w)?.label ?? w.type;

/** The label plus what tells two of the same kind apart (a news card's title). */
export function nameOf(w: Widget): string {
  const title = w.type === "news" ? w.options.title : undefined;
  return typeof title === "string" && title.trim() ? `${labelOf(w)} · ${title.trim()}` : labelOf(w);
}

export function optionOp(w: Widget, key: string, value: OptionValue): Op {
  return {
    kind: "widget",
    id: w.id,
    before: { options: { [key]: copy(w.options[key] ?? null) as OptionValue } },
    after: { options: { [key]: copy(value) } },
  };
}

export function defaultsOp(w: Widget): Op | null {
  const type = typeOf(w);
  return type
    ? {
        kind: "widget",
        id: w.id,
        before: { options: copy(w.options) },
        after: { options: defaultOptions(type) },
      }
    : null;
}

export const privacyOp = (w: Widget, value: boolean): Op => ({
  kind: "widget",
  id: w.id,
  before: { private: w.private },
  after: { private: value },
});

export function settingsOp(state: State, patch: Partial<Settings>): Op {
  const before: Partial<Settings> = {};
  for (const key of Object.keys(patch) as (keyof Settings)[]) before[key] = state.settings[key];
  return { kind: "settings", before, after: patch };
}

export function boardOp(b: Board, patch: BoardPatch): Op {
  const before: BoardPatch = {};
  if (patch.name !== undefined) before.name = b.name;
  if (patch.sort !== undefined) before.sort = b.sort;
  return { kind: "board", id: b.id, before, after: patch };
}

/** Swaps a board with its neighbour; sort values are renumbered so they're distinct. */
export function moveBoardOps(boards: readonly Board[], id: string, dir: -1 | 1): Op[] {
  const order = [...boards];
  const i = order.findIndex((b) => b.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return [];
  [order[i], order[j]] = [order[j] as Board, order[i] as Board];
  return order.flatMap((b, sort) => (b.sort === sort ? [] : [boardOp(b, { sort })]));
}

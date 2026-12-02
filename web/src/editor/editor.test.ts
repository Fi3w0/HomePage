import { describe, expect, test } from "bun:test";
import type { Board, State, Widget } from "../../../shared/api.ts";
import { place, spotFor, steps } from "./grid.ts";
import { COALESCE_MS, History } from "./history.ts";
import { applyAll, invertAll, layoutOp, type Op, removeBoardOps, requests } from "./ops.ts";

const widget = (id: string, x: number, y: number, w: number, h: number, boardId = "home"): Widget => ({
  id,
  boardId,
  type: "note",
  x,
  y,
  w,
  h,
  options: { text: "" },
  tokens: {},
  private: false,
});
const board = (id: string, sort: number): Board => ({ id, name: id, sort, tokens: {} });

const state = (): State => ({
  admin: true,
  account: null,
  editable: true,
  login: { discord: true, password: false },
  settings: { activeFront: "abyssal", startBoard: "home", title: "home" },
  boards: [board("home", 0), board("games", 1)],
  widgets: [widget("c", 0, 0, 4, 4, "games"), widget("a", 0, 0, 6, 2), widget("b", 6, 0, 6, 2)],
  fronts: [],
});

describe("ops", () => {
  test("every op inverted gives back the state it started from", () => {
    const s = state();
    const cases: Op[][] = [
      [{ kind: "widget", id: "a", before: { options: { text: "" } }, after: { options: { text: "hi" } } }],
      [{ kind: "widget", id: "a", before: { private: false }, after: { private: true } }],
      [{ kind: "board", id: "games", before: { name: "games" }, after: { name: "play" } }],
      [{ kind: "settings", before: { title: "home" }, after: { title: "start" } }],
      [{ kind: "add", widget: widget("d", 0, 2, 3, 3) }],
      [{ kind: "remove", widget: s.widgets[2] as Widget }],
      [{ kind: "addBoard", board: board("work", 2) }],
      removeBoardOps(s, s.boards[1] as Board),
      [
        {
          kind: "addFront",
          front: { id: "mine", name: "Mine", base: "night", tokens: { accent: "#ff0000" } },
        },
      ],
    ];
    for (const ops of cases) {
      const after = applyAll(s, ops);
      expect(after).not.toEqual(s);
      expect(applyAll(after, invertAll(ops))).toEqual(s);
    }
  });

  test("removing a board removes its widgets first so undo restores them", () => {
    const s = state();
    const ops = removeBoardOps(s, s.boards[1] as Board);
    expect(ops.map((o) => o.kind)).toEqual(["remove", "removeBoard"]);
    expect(
      invertAll(ops)
        .flatMap(requests)
        .map((r) => `${r.method} ${r.url}`),
    ).toEqual(["POST /api/boards", "PATCH /api/boards/games", "POST /api/boards/games/widgets"]);
  });

  test("a restored widget is created under its old id", () => {
    const [req] = requests({ kind: "add", widget: widget("a", 1, 2, 3, 4) });
    expect(req?.body).toMatchObject({ id: "a", type: "note", x: 1, y: 2, w: 3, h: 4 });
    expect(req?.body).not.toHaveProperty("boardId");
  });

  test("layout ops only carry the widgets that moved", () => {
    const before = [widget("a", 0, 0, 6, 2), widget("b", 6, 0, 6, 2)];
    const op = layoutOp("home", before, [
      { id: "a", x: 0, y: 0, w: 6, h: 2 },
      { id: "b", x: 0, y: 2, w: 6, h: 2 },
    ]);
    expect(op).toEqual({
      kind: "layout",
      board: "home",
      before: [{ id: "b", x: 6, y: 0, w: 6, h: 2 }],
      after: [{ id: "b", x: 0, y: 2, w: 6, h: 2 }],
    });
    expect(layoutOp("home", before, before)).toBeNull();
  });
});

describe("history", () => {
  const title = (from: string, to: string): Op => ({
    kind: "settings",
    before: { title: from },
    after: { title: to },
  });

  test("typing in one field undoes as one step", () => {
    const h = new History();
    h.push({ label: "title", key: "title", ops: [title("home", "h")], at: 0 });
    h.push({ label: "title", key: "title", ops: [title("h", "hi")], at: 500 });
    h.push({ label: "title", key: "title", ops: [title("hi", "hiya")], at: 900 });
    expect(h.undo()).toEqual([title("hiya", "home")]);
    expect(h.canUndo).toBe(false);
  });

  test("a pause or another field starts a new step", () => {
    const h = new History();
    h.push({ label: "title", key: "title", ops: [title("home", "a")], at: 0 });
    h.push({ label: "title", key: "title", ops: [title("a", "ab")], at: COALESCE_MS + 1 });
    h.push({ label: "other", key: "x", ops: [title("ab", "abc")], at: COALESCE_MS + 2 });
    expect(h.undo()).toEqual([title("abc", "ab")]);
    expect(h.undo()).toEqual([title("ab", "a")]);
    expect(h.undo()).toEqual([title("a", "home")]);
  });

  test("redo replays, and a new change drops what was undone", () => {
    const h = new History();
    h.push({ label: "t", ops: [title("a", "b")], at: 0 });
    h.undo();
    expect(h.canRedo).toBe(true);
    expect(h.redo()).toEqual([title("a", "b")]);
    h.undo();
    h.push({ label: "t", ops: [title("a", "c")], at: 10 });
    expect(h.canRedo).toBe(false);
  });
});

describe("grid", () => {
  const min = { w: 2, h: 1 };
  const box = (id: string, x: number, y: number, w: number, h: number) => ({ id, x, y, w, h });
  const find = (boxes: { id: string }[], id: string) => boxes.find((b) => b.id === id);

  test("dropping onto a widget that fits where this one was swaps them", () => {
    const boxes = [box("a", 0, 0, 6, 2), box("b", 6, 0, 6, 2), box("c", 6, 2, 6, 2)];
    const out = place(boxes, box("a", 6, 0, 6, 2), 12, min);
    expect(find(out, "a")).toEqual(box("a", 6, 0, 6, 2));
    expect(find(out, "b")).toEqual(box("b", 0, 0, 6, 2));
    expect(find(out, "c")).toEqual(box("c", 6, 2, 6, 2));
  });

  test("dropping onto a bigger widget pushes it below", () => {
    const boxes = [box("a", 0, 0, 6, 2), box("b", 6, 0, 6, 4)];
    const out = place(boxes, box("a", 6, 0, 6, 2), 12, min);
    expect(find(out, "a")).toEqual(box("a", 6, 0, 6, 2));
    expect(find(out, "b")).toMatchObject({ y: 2 });
  });

  test("dragging down past a widget swaps the two", () => {
    const boxes = [box("a", 0, 0, 4, 2), box("b", 0, 2, 4, 3)];
    const out = place(boxes, box("a", 0, 3, 4, 2), 12, min);
    expect(find(out, "b")).toEqual(box("b", 0, 0, 4, 3));
    expect(find(out, "a")).toEqual(box("a", 0, 3, 4, 2));
  });

  test("no holes are left and sizes stay in bounds", () => {
    const boxes = [box("a", 0, 0, 4, 2), box("b", 0, 2, 4, 2)];
    const out = place(boxes, box("a", 10, 9, 1, 0), 12, min);
    expect(find(out, "a")).toEqual(box("a", 10, 0, 2, 1));
    expect(find(out, "b")).toEqual(box("b", 0, 0, 4, 2));
  });

  const full = (boxes: { x: number; y: number; w: number; h: number }[], columns: number) => {
    const cells = new Set<string>();
    for (const b of boxes)
      for (let x = b.x; x < b.x + b.w; x++) for (let y = b.y; y < b.y + b.h; y++) cells.add(`${x},${y}`);
    const height = Math.max(...boxes.map((b) => b.y + b.h));
    return cells.size === columns * height;
  };

  test("dragging a card sideways leaves no gap behind", () => {
    // GitHub, music, discord in a row; minecraft and twitch under them. Drag GitHub onto music.
    const boxes = [
      box("gh", 0, 0, 4, 6),
      box("music", 4, 0, 4, 6),
      box("discord", 8, 0, 4, 6),
      box("mc", 0, 6, 6, 4),
      box("twitch", 6, 6, 6, 4),
    ];
    const out = place(boxes, box("gh", 4, 0, 4, 6), 12, min);
    expect(find(out, "gh")).toMatchObject({ y: 0 });
    expect(full(out, 12)).toBe(true);
  });

  test("shrinking a card gives the space to a neighbour instead of undoing it", () => {
    const boxes = [box("a", 0, 0, 6, 4), box("b", 6, 0, 6, 4)];
    const out = place(boxes, box("a", 0, 0, 4, 4), 12, min);
    expect(find(out, "a")).toEqual(box("a", 0, 0, 4, 4));
    expect(find(out, "b")).toEqual(box("b", 4, 0, 8, 4));
  });

  test("new widgets go under everything", () => {
    expect(spotFor([box("a", 0, 0, 4, 2), box("b", 4, 0, 4, 5)], { w: 20, h: 3 }, 12)).toEqual({
      x: 0,
      y: 5,
      w: 12,
      h: 3,
    });
  });

  test("pointer movement snaps to whole cells", () => {
    const m = { left: 0, top: 0, width: 1190, columns: 12, rowHeight: 40, gap: 10 };
    expect(steps(m, 95, 0)).toEqual({ cols: 1, rows: 0 });
    expect(steps(m, -260, 76)).toEqual({ cols: -3, rows: 2 });
  });
});

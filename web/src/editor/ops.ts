import type { Board, Settings, State, Widget } from "../../../shared/api.ts";
import type { Front } from "../../../shared/fronts.ts";

// Every edit is an operation that carries what it changes from and to, so it
// can be applied to the local state, sent to the server and inverted for undo.

export interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type WidgetPatch = Partial<Pick<Widget, "options" | "private" | "tokens">>;
export type BoardPatch = Partial<Pick<Board, "name" | "sort">>;
export type FrontPatch = Partial<Pick<Front, "name" | "tokens">>;

export type Op =
  | { kind: "widget"; id: string; before: WidgetPatch; after: WidgetPatch }
  | { kind: "layout"; board: string; before: Box[]; after: Box[] }
  | { kind: "board"; id: string; before: BoardPatch; after: BoardPatch }
  | { kind: "settings"; before: Partial<Settings>; after: Partial<Settings> }
  | { kind: "add"; widget: Widget }
  | { kind: "remove"; widget: Widget }
  | { kind: "addBoard"; board: Board }
  | { kind: "removeBoard"; board: Board }
  | { kind: "front"; id: string; before: FrontPatch; after: FrontPatch }
  | { kind: "addFront"; front: Front }
  | { kind: "removeFront"; front: Front };

export interface Request {
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  url: string;
  body?: unknown;
}

export function invert(op: Op): Op {
  switch (op.kind) {
    case "widget":
    case "board":
    case "settings":
    case "layout":
    case "front":
      return { ...op, before: op.after, after: op.before } as Op;
    case "add":
      return { kind: "remove", widget: op.widget };
    case "remove":
      return { kind: "add", widget: op.widget };
    case "addBoard":
      return { kind: "removeBoard", board: op.board };
    case "removeBoard":
      return { kind: "addBoard", board: op.board };
    case "addFront":
      return { kind: "removeFront", front: op.front };
    case "removeFront":
      return { kind: "addFront", front: op.front };
  }
}

/** The inverse of a group of operations: each inverted, in reverse order. */
export const invertAll = (ops: readonly Op[]): Op[] => [...ops].reverse().map(invert);

// Same order as the server's list: board, then row, then column.
const byPosition = (a: Widget, b: Widget) =>
  (a.boardId < b.boardId ? -1 : a.boardId > b.boardId ? 1 : 0) || a.y - b.y || a.x - b.x;
const bySort = (a: Board, b: Board) => a.sort - b.sort || a.name.localeCompare(b.name);

function patchWidget(w: Widget, p: WidgetPatch): Widget {
  return {
    ...w,
    ...(p.options ? { options: { ...w.options, ...p.options } } : {}),
    ...(p.private !== undefined ? { private: p.private } : {}),
    ...(p.tokens ? { tokens: p.tokens } : {}),
  };
}

/** The state after an operation, as the server will store it. */
export function apply(state: State, op: Op): State {
  switch (op.kind) {
    case "widget":
      return { ...state, widgets: state.widgets.map((w) => (w.id === op.id ? patchWidget(w, op.after) : w)) };
    case "layout": {
      const boxes = new Map(op.after.map((b) => [b.id, b]));
      const widgets = state.widgets.map((w) => {
        const b = boxes.get(w.id);
        return b ? { ...w, x: b.x, y: b.y, w: b.w, h: b.h } : w;
      });
      return { ...state, widgets: widgets.sort(byPosition) };
    }
    case "board":
      return {
        ...state,
        boards: state.boards.map((b) => (b.id === op.id ? { ...b, ...op.after } : b)).sort(bySort),
      };
    case "settings":
      return { ...state, settings: { ...state.settings, ...op.after } };
    case "add":
      return { ...state, widgets: [...state.widgets, op.widget].sort(byPosition) };
    case "remove":
      return { ...state, widgets: state.widgets.filter((w) => w.id !== op.widget.id) };
    case "addBoard":
      return { ...state, boards: [...state.boards, op.board].sort(bySort) };
    case "removeBoard":
      return {
        ...state,
        boards: state.boards.filter((b) => b.id !== op.board.id),
        widgets: state.widgets.filter((w) => w.boardId !== op.board.id),
      };
    case "front":
      return { ...state, fronts: state.fronts.map((f) => (f.id === op.id ? { ...f, ...op.after } : f)) };
    case "addFront":
      return { ...state, fronts: [...state.fronts, op.front] };
    case "removeFront":
      return { ...state, fronts: state.fronts.filter((f) => f.id !== op.front.id) };
  }
}

export const applyAll = (state: State, ops: readonly Op[]) => ops.reduce(apply, state);

const enc = encodeURIComponent;

/** The API calls that store an operation on the server, in order. */
export function requests(op: Op): Request[] {
  switch (op.kind) {
    case "widget":
      return [{ method: "PATCH", url: `/api/widgets/${enc(op.id)}`, body: op.after }];
    case "layout":
      return [{ method: "PUT", url: `/api/boards/${enc(op.board)}/layout`, body: { items: op.after } }];
    case "board":
      return [{ method: "PATCH", url: `/api/boards/${enc(op.id)}`, body: op.after }];
    case "settings":
      return [{ method: "PATCH", url: "/api/settings", body: op.after }];
    case "add": {
      const { boardId, ...widget } = op.widget;
      return [{ method: "POST", url: `/api/boards/${enc(boardId)}/widgets`, body: widget }];
    }
    case "remove":
      return [{ method: "DELETE", url: `/api/widgets/${enc(op.widget.id)}` }];
    case "addBoard": {
      const { id, name, sort, tokens } = op.board;
      return [
        { method: "POST", url: "/api/boards", body: { id, name } },
        { method: "PATCH", url: `/api/boards/${enc(id)}`, body: { sort, tokens } },
      ];
    }
    case "removeBoard":
      return [{ method: "DELETE", url: `/api/boards/${enc(op.board.id)}` }];
    case "front":
      return [{ method: "PATCH", url: `/api/fronts/${enc(op.id)}`, body: op.after }];
    case "addFront": {
      const { id, name, base, tokens } = op.front;
      return [{ method: "POST", url: "/api/fronts", body: { id, name, base, tokens } }];
    }
    case "removeFront":
      return [{ method: "DELETE", url: `/api/fronts/${enc(op.front.id)}` }];
  }
}

/**
 * Removing a board takes its widgets with it. Undo has to bring them back
 * too, so the removal lists them first.
 */
export function removeBoardOps(state: State, board: Board): Op[] {
  return [
    ...state.widgets.filter((w) => w.boardId === board.id).map((widget): Op => ({ kind: "remove", widget })),
    { kind: "removeBoard", board },
  ];
}

/** Layout operation for the boxes that moved, or null when nothing did. */
export function layoutOp(board: string, before: readonly Box[], after: readonly Box[]): Op | null {
  const old = new Map(before.map((b) => [b.id, b]));
  const moved = after.filter((b) => {
    const o = old.get(b.id);
    return !o || o.x !== b.x || o.y !== b.y || o.w !== b.w || o.h !== b.h;
  });
  if (!moved.length) return null;
  const ids = new Set(moved.map((b) => b.id));
  const box = ({ id, x, y, w, h }: Box): Box => ({ id, x, y, w, h });
  return {
    kind: "layout",
    board,
    before: before.filter((b) => ids.has(b.id)).map(box),
    after: moved.map(box),
  };
}

/** A fresh id for a new widget or board, in the shape the server accepts. */
export const newId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);

import { getContext, setContext } from "svelte";
import type { Board } from "../../../shared/api.ts";

// Board navigation, shared through context so the clock widget can show the
// tabs beside the time while the board itself stays unaware of them.

export interface BoardNav {
  readonly boards: Board[];
  readonly active: string;
  select(id: string): void;
}

const KEY = Symbol("boards");

export const setBoardNav = (nav: BoardNav) => setContext(KEY, nav);
export const getBoardNav = () => getContext<BoardNav | undefined>(KEY);

export { boardFromPath } from "../../../shared/paths.ts";

export const boardPath = (id: string) => `/b/${encodeURIComponent(id)}`;

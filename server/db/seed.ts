import { createBoard, listBoards } from "./boards.ts";
import type { Db } from "./index.ts";
import { createWidget } from "./widgets.ts";

// The v1 layout on a 12-column grid: header rows, then the three primary cards,
// home operations beside live channels, then the game shelf and reading desk.
// Live channels is shorter than in v1 so the news cards sit right under it.
export const V1_LAYOUT: {
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  options?: Record<string, unknown>;
}[] = [
  { type: "clock", x: 0, y: 0, w: 12, h: 2 },
  { type: "search", x: 0, y: 2, w: 12, h: 1 },
  { type: "links", x: 0, y: 3, w: 12, h: 1 },
  { type: "github", x: 0, y: 4, w: 4, h: 6 },
  { type: "music", x: 4, y: 4, w: 4, h: 6 },
  { type: "discord", x: 8, y: 4, w: 4, h: 6 },
  { type: "minecraft", x: 0, y: 10, w: 6, h: 4 },
  { type: "docker", x: 0, y: 14, w: 6, h: 7 },
  { type: "twitch", x: 6, y: 10, w: 6, h: 6 },
  { type: "steam", x: 0, y: 21, w: 6, h: 7 },
  { type: "news", x: 6, y: 16, w: 6, h: 6 },
  { type: "wishlist", x: 0, y: 28, w: 6, h: 5 },
  {
    type: "news",
    x: 6,
    y: 22,
    w: 6,
    h: 11,
    options: {
      title: "games",
      hn: false,
      feeds: [
        "https://www.pcgamer.com/rss/",
        "https://www.rockpapershotgun.com/feed",
        "https://www.eurogamer.net/feed",
      ],
    },
  },
];

/** Creates the default board on an empty database. Does nothing otherwise. */
export function seed(db: Db) {
  if (listBoards(db).length) return;
  db.transaction(() => {
    const board = createBoard(db, { id: "home", name: "home" });
    for (const w of V1_LAYOUT) createWidget(db, board.id, w);
  })();
}

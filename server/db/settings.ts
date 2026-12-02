import type { Settings } from "../../shared/api.ts";
import { getBoard } from "./boards.ts";
import { getFront } from "./fronts.ts";
import type { Db } from "./index.ts";

export const DEFAULT_SETTINGS: Settings = { activeFront: "abyssal", startBoard: "home", title: "home" };

export function getSettings(db: Db): Settings {
  const rows = db.query<{ key: string; value: string }, []>("SELECT key, value FROM settings").all();
  const out: Settings = { ...DEFAULT_SETTINGS };
  for (const { key, value } of rows) {
    if (key in out) (out as unknown as Record<string, string>)[key] = value;
  }
  return out;
}

/** Saves the valid keys of a patch; references to fronts and boards must exist. */
export function updateSettings(db: Db, patch: Record<string, unknown>): Settings {
  const set = db.query(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  );
  const { activeFront, startBoard, title } = patch;
  if (typeof activeFront === "string" && getFront(db, activeFront)) set.run("activeFront", activeFront);
  if (typeof startBoard === "string" && getBoard(db, startBoard)) set.run("startBoard", startBoard);
  if (typeof title === "string") set.run("title", title.trim().slice(0, 60) || DEFAULT_SETTINGS.title);
  return getSettings(db);
}

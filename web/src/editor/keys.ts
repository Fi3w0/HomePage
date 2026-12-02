// Keyboard shortcuts shared by the board and the settings app.

/** True while the user types in a field, where single keys and Ctrl+Z belong to the field. */
export function isTyping(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  return (
    el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT"
  );
}

const mod = (e: KeyboardEvent) => e.ctrlKey || e.metaKey;

/** Ctrl+Z undoes; Ctrl+Shift+Z and Ctrl+Y redo (Cmd on macOS). */
export function undoKeys(e: KeyboardEvent): "undo" | "redo" | null {
  if (!mod(e) || e.altKey) return null;
  const key = e.key.toLowerCase();
  if (key === "z") return e.shiftKey ? "redo" : "undo";
  if (key === "y") return "redo";
  return null;
}

export type BoardKey = "settings" | "edit" | null;

/** Board shortcuts: Ctrl+, opens settings (sign-in first when signed out); E toggles the layout editor when signed in. */
export function boardKey(e: KeyboardEvent): BoardKey {
  if (isTyping(e) || e.altKey) return null;
  if (mod(e) && e.key === ",") return "settings";
  if (!mod(e) && !e.shiftKey && e.key.toLowerCase() === "e") return "edit";
  return null;
}

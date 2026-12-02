/** A same-site path to go to after signing in, or the fallback. Blocks //host and /\host. */
export function safeNext(value: string | null | undefined, fallback = "/settings"): string {
  return value && value.length <= 500 && /^\/(?![/\\])/.test(value) ? value : fallback;
}

/** The board id in a path like /b/games, or null. */
export function boardFromPath(path: string): string | null {
  const m = /^\/b\/([^/]+)\/?$/.exec(path);
  if (!m?.[1]) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null;
  }
}

/** Paths the web app has a page for; anything else is a 404. */
export function isAppPath(path: string): boolean {
  return (
    path === "/" ||
    path === "/login" ||
    path === "/settings" ||
    path.startsWith("/settings/") ||
    boardFromPath(path) !== null
  );
}

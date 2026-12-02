import { TOKEN_BY_KEY, type TokenMap } from "../../../shared/tokens.ts";

// Tokens become CSS custom properties: `font.ui` -> `--font-ui`. Numbers get the
// token's unit, a wallpaper becomes a url(). Selects and toggles also become
// data attributes (`data-shape="pill"`) so stylesheets can switch on them.

export const varName = (key: string) => `--${key.replaceAll(".", "-")}`;
export const attrName = (key: string) => `data-${key.replaceAll(".", "-")}`;

function cssValue(key: string, value: string | number | boolean): string | undefined {
  const def = TOKEN_BY_KEY.get(key);
  if (!def) return undefined;
  switch (def.kind) {
    case "number":
      return typeof value === "number" ? `${value}${def.unit ?? ""}` : undefined;
    case "toggle":
      return value ? "1" : "0";
    case "text":
      if (key === "bg.wallpaper") return value ? `url("${String(value)}")` : "none";
      return JSON.stringify(String(value));
    default:
      return String(value);
  }
}

/** CSS declarations for a token map, ready for a style attribute. Unknown keys are skipped. */
export function tokenStyle(tokens: TokenMap): string {
  const out: string[] = [];
  for (const [key, value] of Object.entries(tokens)) {
    const css = cssValue(key, value);
    if (css !== undefined) out.push(`${varName(key)}: ${css}`);
  }
  return out.join("; ");
}

/** Data attributes for the select and toggle tokens in a map. */
export function tokenAttrs(tokens: TokenMap): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tokens)) {
    const kind = TOKEN_BY_KEY.get(key)?.kind;
    if (kind === "select" || kind === "toggle") out[attrName(key)] = String(value);
  }
  return out;
}

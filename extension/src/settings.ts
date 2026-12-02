import type { Features } from "../../shared/extension.ts";
import { api } from "./browser.ts";

// What the user sets in the options page, kept in synced extension storage.

export type Mode = "open" | "embed";

export interface Settings extends Features {
  /** The HomePage address, like https://home.example.com/ */
  url: string;
  mode: Mode;
}

export const DEFAULTS: Settings = {
  url: "",
  mode: "open",
  suggest: true,
  history: true,
  top: true,
  searches: true,
};

// Addresses that usually run without TLS: localhost, private and public IPs, .local and .lan names.
const PLAIN_HOST =
  /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:.]+\]|[^.]+|.+\.(local|lan|home|internal))(:\d+)?$/i;

/**
 * An http(s) address, or null. Takes a domain, localhost or an IP, with or without
 * a port; without a scheme, plain hosts get http:// and domains get https://.
 */
export function cleanUrl(value: string): string | null {
  let text = value.trim();
  if (!text) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    const host = text.split("/")[0] ?? "";
    text = `${PLAIN_HOST.test(host) ? "http" : "https"}://${text}`;
  }
  try {
    const u = new URL(text);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.username || u.password || !u.hostname) return null;
    u.hash = "";
    return u.href;
  } catch {
    return null;
  }
}

/** The host permission and content script pattern. Match patterns can't hold a port, so this covers any port on the host. */
export const matchPattern = (url: string) => {
  const u = new URL(url);
  return `${u.protocol}//${u.hostname}/*`;
};

export const originOf = (url: string) => new URL(url).origin;

/** Settings as stored, with anything missing or malformed replaced by the default. */
export function readSettings(raw: Record<string, unknown>): Settings {
  const flag = (key: keyof Features) =>
    typeof raw[key] === "boolean" ? (raw[key] as boolean) : DEFAULTS[key];
  const url = typeof raw.url === "string" ? (cleanUrl(raw.url) ?? "") : "";
  return {
    url,
    mode: raw.mode === "embed" ? "embed" : "open",
    suggest: flag("suggest"),
    history: flag("history"),
    top: flag("top"),
    searches: flag("searches"),
  };
}

export const loadSettings = async () => readSettings(await api.storage.sync.get(null));
export const saveSettings = (s: Settings) => api.storage.sync.set(s);

// Where the search box sends a query: a bang, a typed address, or the chosen engine.

const q = encodeURIComponent;

export const BANGS: Record<string, (query: string) => string> = {
  g: (s) => `https://www.google.com/search?q=${q(s)}`,
  yt: (s) => `https://www.youtube.com/results?search_query=${q(s)}`,
  w: (s) => `https://en.wikipedia.org/w/index.php?search=${q(s)}`,
  gh: (s) => `https://github.com/search?q=${q(s)}`,
  r: (s) => `https://www.reddit.com/search/?q=${q(s)}`,
  map: (s) => `https://www.google.com/maps/search/${q(s)}`,
  npm: (s) => `https://www.npmjs.com/search?q=${q(s)}`,
  so: (s) => `https://stackoverflow.com/search?q=${q(s)}`,
  mdn: (s) => `https://developer.mozilla.org/en-US/search?q=${q(s)}`,
};

export const ENGINES: Record<string, (query: string) => string> = {
  duckduckgo: (s) => `https://duckduckgo.com/?q=${q(s)}`,
  brave: (s) => `https://search.brave.com/search?q=${q(s)}`,
  startpage: (s) => `https://www.startpage.com/sp/search?query=${q(s)}`,
  google: (s) => `https://www.google.com/search?q=${q(s)}`,
};

const ADDRESS =
  /^(https?:\/\/|about:|localhost(?::\d+)?(?:\/|$)|(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/|$))/i;

export const looksLikeAddress = (value: string) => ADDRESS.test(value) && !/\s/.test(value);

export interface Destination {
  url: string;
  /** "bang", "address" or "search". */
  kind: "bang" | "address" | "search";
  label: string;
}

export function destination(value: string, engine: string, bangs: boolean): Destination {
  const text = value.trim();
  const bang = bangs ? /^!?([a-z]+)\s+(.+)$/i.exec(text) : null;
  const bangFn = bang?.[1] ? BANGS[bang[1].toLowerCase()] : undefined;
  if (bang?.[1] && bang[2] && bangFn)
    return { url: bangFn(bang[2]), kind: "bang", label: bang[1].toLowerCase() };
  if (looksLikeAddress(text)) {
    const scheme = /^(?:[a-z][a-z0-9+.-]*:\/\/|about:)/i.test(text);
    const url = scheme ? text : `${/^localhost\b/i.test(text) ? "http" : "https"}://${text}`;
    return { url, kind: "address", label: "open" };
  }
  const fn = ENGINES[engine] ?? ENGINES.duckduckgo;
  return { url: fn ? fn(text) : "", kind: "search", label: engine };
}

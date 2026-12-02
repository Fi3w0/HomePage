import {
  type Answer,
  cleanSites,
  cleanSuggestions,
  type Request,
  type SuggestEngine,
} from "../../shared/extension.ts";
import { api, type MessageSender } from "./browser.ts";
import { loadSettings, matchPattern, originOf, type Settings } from "./settings.ts";

// Answers the content script's requests: engine suggestions, history and top
// sites. Only the HomePage address set in the options gets answers, and the
// content script only runs there.

const SCRIPT_ID = "homepage-bridge";

const SUGGEST: Record<SuggestEngine, (q: string) => string> = {
  google: (q) =>
    `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(q)}`,
  duckduckgo: (q) => `https://duckduckgo.com/ac/?type=list&q=${encodeURIComponent(q)}`,
  brave: (q) => `https://search.brave.com/api/suggest?q=${encodeURIComponent(q)}`,
};

async function suggest(engine: SuggestEngine, query: string): Promise<string[]> {
  const res = await fetch(SUGGEST[engine](query), { signal: AbortSignal.timeout(2500), credentials: "omit" });
  if (!res.ok) throw new Error(`${engine} answered ${res.status}`);
  return cleanSuggestions(await res.json());
}

const notHome = (home: string) => (s: { url: string }) => {
  try {
    return new URL(s.url).origin !== home;
  } catch {
    return false;
  }
};

async function answer(req: Request, s: Settings): Promise<Answer> {
  const home = originOf(s.url);
  switch (req.kind) {
    case "hello":
      return {
        kind: "hello",
        version: api.runtime.getManifest().version,
        features: { suggest: s.suggest, history: s.history, top: s.top, searches: s.searches },
      };
    case "suggest":
      return { kind: "suggest", items: s.suggest ? await suggest(req.engine, req.query) : [] };
    case "history": {
      if (!s.history) return { kind: "history", items: [] };
      const found = await api.history.search({ text: req.query, maxResults: 40, startTime: 0 });
      found.sort((a, b) => (b.visitCount ?? 0) - (a.visitCount ?? 0));
      return {
        kind: "history",
        items: cleanSites(found.filter((h) => h.url && notHome(home)({ url: h.url }))),
      };
    }
    case "top":
      return {
        kind: "top",
        items: s.top ? cleanSites((await api.topSites.get()).filter(notHome(home))) : [],
      };
  }
}

const senderOrigin = (sender: MessageSender) => {
  try {
    return sender.origin ?? (sender.url ? new URL(sender.url).origin : "");
  } catch {
    return "";
  }
};

api.runtime.onMessage.addListener((message, sender, reply) => {
  void (async () => {
    const s = await loadSettings();
    // Requests only count from the HomePage address; the content script already checked their shape.
    if (!s.url || senderOrigin(sender) !== originOf(s.url))
      return reply({ kind: "error", message: "not allowed" });
    try {
      reply(await answer(message as Request, s));
    } catch (e) {
      reply({ kind: "error", message: e instanceof Error ? e.message : "failed" } satisfies Answer);
    }
  })();
  return true;
});

/** Runs the content script on the HomePage address (and only there), once the user granted it. */
async function syncContentScript() {
  const s = await loadSettings();
  const existing = await api.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  if (existing.length) await api.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  if (!s.url) return;
  const pattern = matchPattern(s.url);
  if (!(await api.permissions.contains({ origins: [pattern] }))) return;
  await api.scripting.registerContentScripts([
    { id: SCRIPT_ID, matches: [pattern], js: ["content.js"], allFrames: true, runAt: "document_start" },
  ]);
}

api.runtime.onInstalled.addListener(() => void syncContentScript());
api.runtime.onStartup.addListener(() => void syncContentScript());
api.storage.onChanged.addListener(() => void syncContentScript());
// Access is granted in a prompt that can close after the settings saved.
api.permissions.onAdded.addListener(() => void syncContentScript());
api.permissions.onRemoved.addListener(() => void syncContentScript());

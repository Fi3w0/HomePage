<script lang="ts">
  import { type Site, suggestEngine } from "../../../shared/extension.ts";
  import { bool, str } from "../../../shared/options.ts";
  import { SEARCH_PROVIDERS } from "../../../shared/widgets.ts";
  import { ask, type ExtensionInfo, extension } from "../lib/extension.ts";
  import { navigate } from "../lib/frame.ts";
  import { destination } from "../lib/search.ts";
  import { type Suggestion, shortUrl, suggestions } from "../lib/suggest.ts";
  import type { WidgetProps } from "./types.ts";

  let { widget }: WidgetProps = $props();
  const o = $derived(widget.options);
  const engine = $derived(str(o, "provider", "duckduckgo"));
  const bangs = $derived(bool(o, "bangs", true));

  const HISTORY_KEY = "homepage.search-history";
  const HISTORY_MAX = 6;
  // Waits this long after the last key before asking the extension, so fast typing sends one request.
  const TYPING_MS = 120;

  // The companion extension, when installed: history, top sites and engine suggestions.
  let ext = $state<ExtensionInfo | null>(null);
  const remember = $derived(bool(o, "history", false) || !!ext?.features.searches);

  /** What the user typed; arrow keys change `value` to the picked suggestion but not this. */
  let typed = $state("");
  let value = $state("");
  let focused = $state(false);
  let open = $state(false);
  let active = $state(-1);
  let input: HTMLInputElement | undefined = $state();

  let searches = $state<string[]>([]);
  let fromEngine = $state<string[]>([]);
  let fromHistory = $state<Site[]>([]);
  let top = $state<Site[]>([]);

  const engineLabel = $derived(SEARCH_PROVIDERS.find((p) => p.value === engine)?.label ?? engine);
  const target = $derived(value.trim() ? destination(value, engine, bangs) : null);
  const hint = $derived(
    !target || target.kind === "search" ? engineLabel : target.kind === "address" ? "open address" : `!${target.label}`,
  );
  const items = $derived(
    focused && open ? suggestions({ query: typed, searches, engine: fromEngine, history: fromHistory, top }) : [],
  );

  function readHistory(): string[] {
    if (!remember) return [];
    try {
      const v: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, HISTORY_MAX) : [];
    } catch {
      return [];
    }
  }

  let request = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Asks the extension for suggestions and history matching the text; late answers to older text are dropped. */
  function lookUp(text: string) {
    clearTimeout(timer);
    const id = ++request;
    const q = text.trim();
    if (!ext || !q) {
      fromEngine = [];
      fromHistory = [];
      return;
    }
    const features = ext.features;
    // Addresses and bangs go straight to their target, so the engine has nothing useful to add.
    const searching = destination(q, engine, bangs).kind === "search";
    timer = setTimeout(async () => {
      const [s, h] = await Promise.all([
        features.suggest && searching ? ask({ kind: "suggest", query: q, engine: suggestEngine(engine) }) : null,
        features.history ? ask({ kind: "history", query: q }) : null,
      ]);
      if (id !== request) return;
      fromEngine = s?.kind === "suggest" ? s.items : [];
      fromHistory = h?.kind === "history" ? h.items : [];
    }, TYPING_MS);
  }

  function go(text: string) {
    const t = text.trim();
    if (!t) return;
    if (remember) {
      const next = [t, ...readHistory().filter((h) => h !== t)].slice(0, HISTORY_MAX);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    }
    navigate(destination(t, engine, bangs).url);
  }

  function choose(item: Suggestion) {
    if (item.kind === "site") navigate(item.url);
    else go(item.text);
  }

  function showMenu() {
    open = true;
    if (ext?.features.top && !top.length)
      void ask({ kind: "top" }).then((a) => {
        if (a?.kind === "top") top = a.items;
      });
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      open = false;
      active = -1;
      value = typed;
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!open) return showMenu();
    const n = items.length;
    if (!n) return;
    active = e.key === "ArrowDown" ? (active + 1) % n : (active - 1 + n) % n;
    const item = items[active];
    value = item?.kind === "search" ? item.text : typed;
  }

  // Looks for the extension once; on a new tab it opens (the board as the top page), the box takes the cursor.
  $effect(() => {
    void extension().then((info) => {
      ext = info;
      if (info && window.top === window && !document.activeElement?.matches("input, textarea")) input?.focus();
    });
  });

  // "/" or Ctrl/Cmd+K focuses the box from anywhere on the page.
  $effect(() => {
    const onDoc = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        input?.focus();
        showMenu();
      }
    };
    addEventListener("keydown", onDoc);
    return () => removeEventListener("keydown", onDoc);
  });
</script>

<form
  class="search"
  role="search"
  onsubmit={(e) => {
    e.preventDefault();
    const item = items[active];
    if (item) choose(item);
    else go(value);
  }}
>
  <span class="search__icon" aria-hidden="true"></span>
  <input
    bind:this={input}
    bind:value
    class="search__input"
    type="text"
    autocomplete="off"
    spellcheck="false"
    role="combobox"
    aria-label="Search"
    aria-autocomplete="list"
    aria-controls="search-menu-{widget.id}"
    aria-expanded={items.length > 0}
    placeholder={str(o, "placeholder", "Search or enter an address")}
    onfocus={() => {
      focused = true;
      active = -1;
      searches = readHistory();
      if (!ext)
        void extension().then((info) => {
          ext = info;
          searches = readHistory();
        });
    }}
    onblur={() => {
      focused = false;
      open = false;
    }}
    onpointerdown={showMenu}
    oninput={() => {
      typed = value;
      active = -1;
      showMenu();
      lookUp(value);
    }}
    onkeydown={onKey}
  />
  <span class="search__engine label">{hint}</span>
  <kbd class="search__key">/</kbd>
  {#if items.length}
    <ul class="search__menu" id="search-menu-{widget.id}" role="listbox">
      {#each items as item, i (item.kind === "site" ? `site:${item.url}` : `search:${item.text}`)}
        <li>
          <button
            type="button"
            class="search__item"
            aria-selected={i === active}
            role="option"
            onmousedown={(e) => {
              e.preventDefault();
              choose(item);
            }}
          >
            {#if item.kind === "site"}
              <span class="search__text">{item.title}</span>
              <span class="search__url">{shortUrl(item.url)}</span>
              <span class="search__tag label">{item.top ? "top" : "history"}</span>
            {:else}
              <span class="search__text">{item.text}</span>
              {#if item.past}<span class="search__tag label">searched</span>{/if}
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</form>

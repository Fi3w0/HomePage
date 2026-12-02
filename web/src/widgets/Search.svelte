<script lang="ts">
  import { bool, str } from "../../../shared/options.ts";
  import { SEARCH_PROVIDERS } from "../../../shared/widgets.ts";
  import { destination } from "../lib/search.ts";
  import type { WidgetProps } from "./types.ts";

  let { widget }: WidgetProps = $props();
  const o = $derived(widget.options);
  const engine = $derived(str(o, "provider", "duckduckgo"));
  const bangs = $derived(bool(o, "bangs", true));
  const remember = $derived(bool(o, "history", false));

  const HISTORY_KEY = "homepage.search-history";
  const HISTORY_MAX = 6;

  let value = $state("");
  let focused = $state(false);
  let active = $state(-1);
  let input: HTMLInputElement | undefined = $state();

  const engineLabel = $derived(SEARCH_PROVIDERS.find((p) => p.value === engine)?.label ?? engine);
  const target = $derived(value.trim() ? destination(value, engine, bangs) : null);
  const hint = $derived(
    !target || target.kind === "search" ? engineLabel : target.kind === "address" ? "open address" : `!${target.label}`,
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

  let history = $state<string[]>([]);
  const matches = $derived(
    focused ? history.filter((h) => !value.trim() || h.toLowerCase().includes(value.trim().toLowerCase())) : [],
  );

  function go(text: string) {
    const t = text.trim();
    if (!t) return;
    if (remember) {
      const next = [t, ...readHistory().filter((h) => h !== t)].slice(0, HISTORY_MAX);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    }
    location.assign(destination(t, engine, bangs).url);
  }

  function onKey(e: KeyboardEvent) {
    if (!matches.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const n = matches.length;
    active = e.key === "ArrowDown" ? (active + 1) % n : (active - 1 + n) % n;
    value = matches[active] ?? value;
  }

  // "/" or Ctrl/Cmd+K focuses the box from anywhere on the page.
  $effect(() => {
    const onDoc = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        input?.focus();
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
    go(value);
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
    aria-label="Search"
    placeholder={str(o, "placeholder", "Search or enter an address")}
    onfocus={() => {
      focused = true;
      active = -1;
      history = readHistory();
    }}
    onblur={() => (focused = false)}
    oninput={() => (active = -1)}
    onkeydown={onKey}
  />
  <span class="search__engine label">{hint}</span>
  <kbd class="search__key">/</kbd>
  {#if matches.length}
    <ul class="search__menu" role="listbox">
      {#each matches as item, i (item)}
        <li>
          <button
            type="button"
            class="search__item"
            aria-selected={i === active}
            role="option"
            onmousedown={(e) => {
              e.preventDefault();
              go(item);
            }}>{item}</button
          >
        </li>
      {/each}
    </ul>
  {/if}
</form>

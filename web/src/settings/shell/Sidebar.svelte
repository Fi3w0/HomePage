<script lang="ts">
  import { getSettings } from "../context.ts";
  import { HALLS, PAGE_BY_ID, pagePath } from "../pages.ts";
  import { buildIndex, search } from "../search.ts";
  import Icon from "./Icon.svelte";

  let { active, hall, name }: { active: string; hall: string; name: string } = $props();
  const ctx = getSettings();

  let query = $state("");
  let input = $state<HTMLInputElement>();
  let closed = $state<Record<string, boolean>>({});

  const index = $derived(buildIndex(ctx.state.widgets, ctx.state.boards));
  const results = $derived(search(index, query));
  const avatar = $derived(ctx.state.account?.avatar ?? null);
  // A Discord avatar that fails to load (changed since sign-in, or offline) falls back to the letter.
  let broken = $state<string | null>(null);
  const front = $derived(ctx.state.fronts.find((f) => f.id === ctx.state.settings.activeFront)?.name ?? "abyssal");

  export function focusSearch() {
    input?.focus();
    input?.select();
  }

  function pick(path: string) {
    query = "";
    ctx.go(path);
  }
</script>

<aside class="s-side">
  <div class="s-account">
    <span class="s-account__avatar" aria-hidden="true">
      {#if avatar && broken !== avatar}
        <img src={avatar} alt="" referrerpolicy="no-referrer" onerror={() => (broken = avatar)} />
      {:else}
        {name.slice(0, 1).toUpperCase()}
      {/if}
    </span>
    <span class="s-account__text">
      <span class="s-account__name">{name}</span>
      <span class="s-account__meta">account · {front.toLowerCase()}</span>
    </span>
  </div>

  <label class="s-search">
    <Icon name="search" />
    <input
      bind:this={input}
      bind:value={query}
      type="search"
      placeholder="Search settings"
      aria-label="Search settings"
      onkeydown={(e) => {
        if (e.key === "Escape") query = "";
        if (e.key === "Enter" && results[0]) pick(results[0].path);
      }}
    />
    <kbd>^F</kbd>
  </label>

  {#if query.trim()}
    <ul class="s-results" aria-label="Search results">
      {#each results as r (r.path)}
        <li>
          <a class="s-results__item" href={r.path} onclick={() => (query = "")}>
            <span class="s-results__title">{r.title}</span>
            <span class="s-results__where">{r.where}</span>
          </a>
        </li>
      {:else}
        <li class="s-results__none">Nothing matches “{query}”.</li>
      {/each}
    </ul>
  {:else}
    <nav class="s-nav" aria-label="Settings">
      {#each HALLS as h (h.id)}
        {@const single = h.pages.length === 1}
        {#if single}
          <a
            class="s-nav__hall"
            class:s-nav__hall--active={h.id === hall}
            href={pagePath(h.pages[0] as string)}
            aria-current={active === h.pages[0] ? "page" : undefined}
          >
            <Icon name={h.icon} /><span>{h.label}</span>
          </a>
        {:else}
          <button
            type="button"
            class="s-nav__hall"
            class:s-nav__hall--active={h.id === hall}
            aria-expanded={!closed[h.id]}
            onclick={() => (closed[h.id] = !closed[h.id])}
          >
            <Icon name={h.icon} /><span>{h.label}</span>
            <span class="s-nav__chev" class:s-nav__chev--open={!closed[h.id]}><Icon name="chevron" /></span>
          </button>
          {#if !closed[h.id]}
            <ul class="s-nav__pages">
              {#each h.pages as id (id)}
                <li>
                  <a class="s-nav__page" href={pagePath(id)} aria-current={active === id ? "page" : undefined}
                    >{PAGE_BY_ID.get(id)?.title.toLowerCase()}</a
                  >
                </li>
              {/each}
            </ul>
          {/if}
        {/if}
      {/each}
    </nav>
  {/if}

  <footer class="s-side__foot">{name} · {location.host}</footer>
</aside>

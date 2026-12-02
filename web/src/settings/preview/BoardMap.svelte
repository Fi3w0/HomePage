<script lang="ts">
  import type { Widget } from "../../../../shared/api.ts";
  import { tile } from "../../../../shared/tile.ts";
  import { nameOf } from "../edits.ts";
  import { widgetPath } from "../pages.ts";

  // A small map of a board. As a visitor sees it, private widgets are left out
  // and the rest re-tiled, the same way the server does it for visitors.
  let {
    widgets,
    columns = 12,
    visitor = false,
    current,
    label,
    size = "medium",
  }: {
    widgets: Widget[];
    columns?: number;
    visitor?: boolean;
    current?: string;
    label: string;
    /** large: the Layout page, with sizes; medium: a side panel; small: two side by side. */
    size?: "large" | "medium" | "small";
  } = $props();

  const shown = $derived(visitor ? tile(widgets, new Set(widgets.filter((w) => !!w.private).map((w) => w.id)), columns) : widgets);
</script>

<figure class="s-map" aria-label={label}>
  <div class="s-map__grid" data-size={size} style="grid-template-columns: repeat({columns}, minmax(0, 1fr))">
    {#each shown as w (w.id)}
      <a
        class="s-map__box"
        class:s-map__box--private={w.private}
        class:s-map__box--current={w.id === current}
        href={widgetPath(w.id)}
        style="grid-column: {w.x + 1} / span {w.w}; grid-row: {w.y + 1} / span {w.h}"
        data-rows={Math.min(w.h, 3)}
        title="{nameOf(w)} · {w.w}×{w.h}{w.private ? ' · private' : ''}"
      >
        <span class="s-map__name">{nameOf(w)}</span>
        {#if size === "large"}
          <span class="s-map__meta">{#if w.private}<em>private</em>{/if}{w.w}×{w.h}</span>
        {/if}
      </a>
    {:else}
      <p class="s-map__empty">empty</p>
    {/each}
  </div>
  <figcaption class="s-map__caption">{label}</figcaption>
</figure>

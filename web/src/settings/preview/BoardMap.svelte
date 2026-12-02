<script lang="ts">
  import type { Widget } from "../../../../shared/api.ts";
  import { tile } from "../../../../shared/tile.ts";
  import { labelOf } from "../edits.ts";
  import { widgetPath } from "../pages.ts";

  // A small map of a board. As a visitor sees it, private widgets are left out
  // and the rest re-tiled, the same way the server does it for visitors.
  let {
    widgets,
    columns = 12,
    visitor = false,
    current,
    label,
    small = false,
  }: {
    widgets: Widget[];
    columns?: number;
    visitor?: boolean;
    current?: string;
    label: string;
    small?: boolean;
  } = $props();

  const shown = $derived(visitor ? tile(widgets, new Set(widgets.filter((w) => !!w.private).map((w) => w.id)), columns) : widgets);
</script>

<figure class="s-map" aria-label={label}>
  <div class="s-map__grid" class:s-map__grid--small={small} style="grid-template-columns: repeat({columns}, minmax(0, 1fr))">
    {#each shown as w (w.id)}
      <a
        class="s-map__box"
        class:s-map__box--private={w.private}
        class:s-map__box--current={w.id === current}
        href={widgetPath(w.id)}
        style="grid-column: {w.x + 1} / span {w.w}; grid-row: {w.y + 1} / span {w.h}"
        title="{labelOf(w)} · {w.w}×{w.h}{w.private ? ' · private' : ''}"
      >
        <span>{labelOf(w)}</span>
      </a>
    {:else}
      <p class="s-map__empty">empty</p>
    {/each}
  </div>
  <figcaption class="s-map__caption">{label}</figcaption>
</figure>

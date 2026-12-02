<script lang="ts">
  import type { Board, Feed, Widget } from "../../../shared/api.ts";
  import { compact, fill } from "../lib/layout.ts";
  import BoardTabs from "./BoardTabs.svelte";
  import WidgetFrame from "./WidgetFrame.svelte";

  let {
    board,
    widgets,
    feeds,
    columns,
  }: { board: Board; widgets: Widget[]; feeds: Record<string, Feed>; columns: number } = $props();

  // Hidden private widgets leave holes: neighbours widen across them, then
  // everything below moves up.
  const placed = $derived(compact(fill(widgets, columns)));
  // The tabs live in the clock widget; without one they get their own strip.
  const hasClock = $derived(widgets.some((w) => w.type === "clock"));
</script>

<main class="board" data-board={board.id}>
  {#if !hasClock}
    <div class="board__tabs"><BoardTabs /></div>
  {/if}
  <div class="grid">
    {#each placed as widget (widget.id)}
      <WidgetFrame {widget} feed={feeds[widget.id]} />
    {:else}
      <p class="board__empty">This board has no widgets yet.</p>
    {/each}
  </div>
</main>

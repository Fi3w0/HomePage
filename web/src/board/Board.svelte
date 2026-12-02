<script lang="ts">
  import type { Board, Feed, Widget } from "../../../shared/api.ts";
  import type { StateStore } from "../editor/session.svelte.ts";
  import { arrange } from "../lib/layout.ts";
  import BoardTabs from "./BoardTabs.svelte";
  import WidgetFrame from "./WidgetFrame.svelte";

  let {
    board,
    widgets,
    feeds,
    columns,
    editing = false,
    store,
    onDoneEditing = () => {},
  }: {
    board: Board;
    widgets: Widget[];
    feeds: Record<string, Feed>;
    columns: number;
    editing?: boolean;
    store?: StateStore;
    onDoneEditing?: () => void;
  } = $props();

  // Hidden private widgets leave holes: neighbours widen across them,
  // everything below moves up, and a shorter column stretches to the bottom.
  const placed = $derived(arrange(widgets, columns));
  // The tabs live in the clock widget; without one they get their own strip.
  const hasClock = $derived(widgets.some((w) => w.type === "clock"));
</script>

<main class="board" data-board={board.id}>
  {#if !hasClock}
    <div class="board__tabs"><BoardTabs /></div>
  {/if}
  {#if editing && store}
    {#await import("../editor/LayoutEditor.svelte") then { default: LayoutEditor }}
      <LayoutEditor {board} {widgets} {feeds} {columns} {store} onDone={onDoneEditing} />
    {/await}
  {:else}
    <div class="grid">
      {#each placed as widget (widget.id)}
        <WidgetFrame {widget} feed={feeds[widget.id]} />
      {:else}
        <p class="board__empty">This board has no widgets yet.</p>
      {/each}
    </div>
  {/if}
</main>

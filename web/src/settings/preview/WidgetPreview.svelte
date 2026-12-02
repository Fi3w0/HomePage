<script lang="ts">
  import { onDestroy } from "svelte";
  import type { Widget } from "../../../../shared/api.ts";
  import WidgetFrame from "../../board/WidgetFrame.svelte";
  import { LiveFeeds } from "../../lib/live.svelte.ts";
  import { widgetPixels } from "../look.ts";

  // The widget itself, live, at its real size scaled down to fit the panel.
  // Option changes restart the stream, so the preview follows every edit.
  let { widget }: { widget: Widget } = $props();

  const live = new LiveFeeds();
  let width = $state(0);

  const size = $derived(widgetPixels(widget.w, widget.h));
  const scale = $derived(width ? Math.min(1, width / size.width) : 0);

  $effect(() => {
    const board = widget.boardId;
    const connect = () => live.connect(board, connect);
    connect();
    return () => live.close();
  });
  onDestroy(() => live.close());
</script>

<figure class="s-preview" aria-label="Live preview">
  <div class="s-preview__stage" bind:clientWidth={width} style="height: {size.height * scale}px">
    {#if scale}
      <div
        class="grid s-preview__grid"
        style="width: {size.width}px; height: {size.height}px; transform: scale({scale}); grid-template-columns: repeat({widget.w}, minmax(0, 1fr));"
      >
        <WidgetFrame widget={{ ...widget, x: 0, y: 0 }} feed={live.feeds[widget.id]} />
      </div>
    {/if}
  </div>
  <figcaption class="s-map__caption">
    live preview · {widget.w}×{widget.h}{widget.private ? " · private" : ""} · {live.connection === "open" ? "live" : live.connection}
  </figcaption>
</figure>

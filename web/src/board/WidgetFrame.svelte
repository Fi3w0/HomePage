<script lang="ts">
  import type { Feed, Widget } from "../../../shared/api.ts";
  import { tokenAttrs, tokenStyle } from "../lib/tokens.ts";
  import { WIDGETS } from "../widgets/index.ts";

  let { widget, feed }: { widget: Widget; feed: Feed | undefined } = $props();

  const Component = $derived(WIDGETS[widget.type]);
  const place = $derived(
    `grid-column: ${widget.x + 1} / span ${widget.w}; grid-row: ${widget.y + 1} / span ${widget.h}`,
  );
  const style = $derived([place, tokenStyle(widget.tokens)].filter(Boolean).join("; "));
</script>

<section class="widget widget--{widget.type}" {style} {...tokenAttrs(widget.tokens)} data-widget={widget.id}>
  {#if Component}
    <Component {widget} {feed} />
  {:else}
    <p class="widget__unknown">Unknown widget “{widget.type}”</p>
  {/if}
</section>

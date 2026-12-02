<script lang="ts">
  import { type Front, resolveFront } from "../../../../shared/fronts.ts";
  import { tokenAttrs, tokenStyle } from "../../lib/tokens.ts";

  // A front as a card: its own colours, fonts and shape on a small sample.
  let {
    front,
    active,
    onuse,
    children,
  }: { front: Front; active: boolean; onuse: () => void; children?: import("svelte").Snippet } = $props();
  const t = $derived(resolveFront(front));
  const swatches = ["base", "surface0", "accent", "cyan", "rose", "text"];
</script>

<div class="s-front" class:s-front--active={active}>
  <button type="button" class="s-front__sample" data-tokens data-front={front.base} style={tokenStyle(t)} {...tokenAttrs(t)} onclick={onuse} aria-label="Use {front.name}">
    <span class="s-front__card">
      <span class="s-front__title">good <em>evening</em></span>
      <span class="s-front__line"></span>
      <span class="s-front__line s-front__line--short"></span>
    </span>
    <span class="s-front__swatches">
      {#each swatches as k (k)}<span style="background: {t[k]}"></span>{/each}
    </span>
  </button>
  <div class="s-front__meta">
    <span class="s-front__name">{front.name}</span>
    <span class="s-front__kind">{front.builtin ? "built in" : `yours · ${front.base}`}</span>
    {#if active}<span class="s-pill s-pill--ok">in use</span>{/if}
  </div>
  {#if children}<div class="s-front__tools">{@render children()}</div>{/if}
</div>

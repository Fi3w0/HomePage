<script lang="ts">
  import type { Snippet } from "svelte";

  // One setting: label and hint on the left, its control on the right.
  let {
    label,
    hint = "",
    id,
    wide = false,
    children,
  }: { label: string; hint?: string; id?: string; wide?: boolean; children?: Snippet } = $props();
</script>

<div class="s-row" class:s-row--wide={wide} id={id ? `row-${id}` : undefined}>
  <div class="s-row__text">
    <label class="s-row__label" for={id}>{label}</label>
    {#if hint}<span class="s-row__hint">{hint}</span>{/if}
  </div>
  {#if children}<div class="s-row__control">{@render children()}</div>{/if}
</div>

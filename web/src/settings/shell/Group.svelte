<script lang="ts">
  import type { Snippet } from "svelte";

  // A bracketed panel with an uppercase title followed by a hairline.
  let { title, children, actions }: { title: string; children: Snippet; actions?: Snippet } = $props();
</script>

<section class="s-group" aria-label={title}>
  <header class="s-group__head">
    <h2 class="s-group__title">{title}</h2>
    <span class="s-group__line"></span>
    {#if actions}<span class="s-group__actions">{@render actions()}</span>{/if}
  </header>
  <div class="s-group__body">{@render children()}</div>
</section>

<script lang="ts">
  import { PAGE_BY_ID, pagePath } from "../pages.ts";

  let { pages }: { pages: string[] } = $props();
</script>

{#if pages.length}
  <nav class="s-related" aria-label="Related">
    <span class="s-related__title">Related</span>
    {#each pages as id (id)}
      {@const p = PAGE_BY_ID.get(id)}
      {#if p}<a class="s-chip" href={pagePath(id)}>{p.title}</a>{/if}
    {/each}
  </nav>
{/if}

<script lang="ts">
  import { boardPath, getBoardNav } from "../lib/boards.ts";

  const nav = getBoardNav();

  function open(e: MouseEvent, id: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    nav?.select(id);
  }
</script>

{#if nav && nav.boards.length > 1}
  <nav class="tabs" aria-label="Boards">
    {#each nav.boards as b (b.id)}
      <a
        class="tabs__tab"
        href={boardPath(b.id)}
        aria-current={b.id === nav.active ? "page" : undefined}
        onclick={(e) => open(e, b.id)}>{b.name}</a
      >
    {/each}
  </nav>
{/if}

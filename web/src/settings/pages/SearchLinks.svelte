<script lang="ts">
  import { getSettings } from "../context.ts";
  import OptionForm from "../forms/OptionForm.svelte";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";

  const ctx = getSettings();
  const s = $derived(ctx.state);
  const boardName = (id: string) => s.boards.find((b) => b.id === id)?.name ?? id;
  const many = $derived(s.boards.length > 1);
  const searches = $derived(s.widgets.filter((w) => w.type === "search"));
  const links = $derived(s.widgets.filter((w) => w.type === "links"));
</script>

<Page id="search-links">
  {#each searches as w (w.id)}
    <Group title={many ? `Search · ${boardName(w.boardId)}` : "Search"}><OptionForm widget={w} /></Group>
  {:else}
    <Group title="Search"><p class="s-empty">No search bar on any board. Add one from All widgets.</p></Group>
  {/each}
  {#each links as w (w.id)}
    <Group title={many ? `Quicklinks · ${boardName(w.boardId)}` : "Quicklinks"}><OptionForm widget={w} /></Group>
  {:else}
    <Group title="Quicklinks"><p class="s-empty">No quicklinks row on any board. Add one from All widgets.</p></Group>
  {/each}
</Page>

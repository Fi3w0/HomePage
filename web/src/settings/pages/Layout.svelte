<script lang="ts">
  import { boardPath } from "../../lib/boards.ts";
  import { getSettings } from "../context.ts";
  import BoardMap from "../preview/BoardMap.svelte";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  const ctx = getSettings();
  const s = $derived(ctx.state);
</script>

<Page id="layout">
  {#each s.boards as b (b.id)}
    {@const widgets = s.widgets.filter((w) => w.boardId === b.id)}
    <Group title={b.name}>
      <Row label="Edit on the board" hint="drag to move · pull the corner to resize · arrows nudge, Shift+arrows resize · E or Esc to leave">
        <a class="s-btn" href="{boardPath(b.id)}?edit">Open editor</a>
      </Row>
      <div class="s-group__wide">
        <BoardMap {widgets} size="large" label="{b.name} · {widgets.length} widgets · click one for its settings" />
      </div>
    </Group>
  {/each}
  <Group title="How the grid works">
    <Row label="Pushing" hint="dropping a widget onto another pushes that one down; everything then moves up so no holes stay" />
    <Row label="Private widgets" hint="visitors don't get them; neighbours widen across the gap and the rows below move up" />
    <Row label="Columns and row height" hint="part of the front: set them in the theme editor" />
  </Group>
</Page>

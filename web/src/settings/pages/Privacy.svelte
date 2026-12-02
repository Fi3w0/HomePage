<script lang="ts">
  import { getSettings } from "../context.ts";
  import Toggle from "../controls/Toggle.svelte";
  import { labelOf, privacyOp } from "../edits.ts";
  import { boardColumns } from "../look.ts";
  import BoardMap from "../preview/BoardMap.svelte";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  const ctx = getSettings();
  const s = $derived(ctx.state);
  let shown = $state("");
  const board = $derived(s.boards.find((b) => b.id === shown) ?? s.boards[0]);
  const onBoard = $derived(board ? s.widgets.filter((w) => w.boardId === board.id) : []);
</script>

<Page id="privacy">
  {#each s.boards as b (b.id)}
    <Group title={b.name}>
      {#each s.widgets.filter((w) => w.boardId === b.id) as w (w.id)}
        <Row label={labelOf(w)} hint={w.private ? "private: only you see it" : "public"} id="p-{w.id}">
          <Toggle
            id="p-{w.id}"
            label="{labelOf(w)} private"
            checked={w.private}
            onchange={(v) => {
              shown = b.id;
              ctx.session.change(`${v ? "Hide" : "Show"} ${labelOf(w)}`, [privacyOp(w, v)]);
            }}
          />
        </Row>
      {/each}
    </Group>
  {/each}

  {#snippet aside()}
    {#if board}
      {#if s.boards.length > 1}
        <div class="s-tabs" role="tablist" aria-label="Board to preview">
          {#each s.boards as b (b.id)}
            <button type="button" role="tab" class="s-tabs__tab" aria-selected={b.id === board.id} onclick={() => (shown = b.id)}>{b.name}</button>
          {/each}
        </div>
      {/if}
      <BoardMap widgets={onBoard} columns={boardColumns(s)} size="small" label="you see" />
      <BoardMap widgets={onBoard} columns={boardColumns(s)} size="small" visitor label="visitors see" />
    {/if}
  {/snippet}
</Page>

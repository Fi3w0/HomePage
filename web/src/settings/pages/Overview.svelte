<script lang="ts">
  import { WIDGET_TYPES } from "../../../../shared/widgets.ts";
  import { boardPath } from "../../lib/boards.ts";
  import { getSettings } from "../context.ts";
  import BoardMap from "../preview/BoardMap.svelte";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  const ctx = getSettings();
  const s = $derived(ctx.state);
  const start = $derived(s.boards.find((b) => b.id === s.settings.startBoard) ?? s.boards[0]);
  const privateCount = $derived(s.widgets.filter((w) => w.private).length);
  const front = $derived(s.fronts.find((f) => f.id === s.settings.activeFront)?.name ?? s.settings.activeFront);

  const usedBy = (provider: string) =>
    WIDGET_TYPES.filter((t) => t.provider === provider)
      .map((t) => t.label)
      .join(", ");
  const inUse = (provider: string) =>
    s.widgets.some((w) => WIDGET_TYPES.find((t) => t.type === w.type)?.provider === provider);
</script>

<Page id="overview">
  <Group title="Dashboard">
    <Row label="Boards" hint={s.boards.map((b) => b.name).join(" · ")}>
      <span class="s-value">{s.boards.length}</span>
    </Row>
    <Row label="Widgets" hint="{privateCount} private, hidden from visitors">
      <span class="s-value">{s.widgets.length}</span>
    </Row>
    <Row label="Front" hint="themes and fronts come with the theme editor">
      <span class="s-value">{front}</span>
    </Row>
    <Row label="Start board" hint="opens first at /">
      <span class="s-value">{start?.name ?? "none"}</span>
    </Row>
  </Group>

  <Group title="Data sources">
    {#each ctx.providers as p (p.id)}
      <Row label={p.id} hint={usedBy(p.id)}>
        {#if p.configured}
          <span class="s-pill s-pill--ok">{inUse(p.id) ? "ready" : "ready · unused"}</span>
        {:else}
          <span class="s-pill s-pill--warn" title="set in the server's .env">needs {p.missing?.join(", ") ?? "keys"}</span>
        {/if}
      </Row>
    {/each}
  </Group>

  <Group title="Shortcuts">
    <Row label="Edit the layout" hint="on the board: drag to move, corner to resize. E toggles it there">
      <a class="s-btn" href="{start ? boardPath(start.id) : '/'}?edit">Open editor</a>
    </Row>
    <Row label="Back to the board" hint="Ctrl+, comes back here">
      <a class="s-btn" href="/">Open board</a>
    </Row>
  </Group>

  {#snippet aside()}
    {#if start}
      <BoardMap widgets={s.widgets.filter((w) => w.boardId === start.id)} label="{start.name} · start board" />
    {/if}
  {/snippet}
</Page>

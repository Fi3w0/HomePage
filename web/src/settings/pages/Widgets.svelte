<script lang="ts">
  import type { Widget } from "../../../../shared/api.ts";
  import { defaultOptions, WIDGET_TYPES } from "../../../../shared/widgets.ts";
  import { spotFor } from "../../editor/grid.ts";
  import { newId } from "../../editor/ops.ts";
  import Select from "../controls/Select.svelte";
  import { getSettings } from "../context.ts";
  import { labelOf, typeOf } from "../edits.ts";
  import { boardColumns } from "../look.ts";
  import { widgetPath } from "../pages.ts";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  const ctx = getSettings();
  const s = $derived(ctx.state);
  let addType = $state("note");
  let addBoard = $state("");
  const target = $derived(s.boards.find((b) => b.id === addBoard) ?? s.boards[0]);

  function needs(w: Widget): string {
    const provider = typeOf(w)?.provider;
    const info = provider ? ctx.providers.find((p) => p.id === provider) : undefined;
    return info && !info.configured ? `needs ${info.missing?.join(", ") ?? "keys"}` : "";
  }

  function add() {
    const type = WIDGET_TYPES.find((t) => t.type === addType);
    if (!type || !target) return;
    const widget: Widget = {
      id: newId(),
      boardId: target.id,
      type: type.type,
      ...spotFor(s.widgets.filter((w) => w.boardId === target.id), type.size, boardColumns(s)),
      options: defaultOptions(type),
      tokens: {},
      private: !!type.privateByDefault,
    };
    ctx.session.change(`Add ${type.label}`, [{ kind: "add", widget }]);
    ctx.go(widgetPath(widget.id));
  }
</script>

<Page id="widgets">
  {#each s.boards as b (b.id)}
    <Group title={b.name}>
      {#each s.widgets.filter((w) => w.boardId === b.id) as w (w.id)}
        <Row label={labelOf(w)} hint="{w.w}×{w.h} at {w.x},{w.y}{needs(w) ? ` · ${needs(w)}` : ''}">
          <span class="s-inline">
            {#if w.private}<span class="s-pill s-pill--warn">private</span>{/if}
            <a class="s-btn" href={widgetPath(w.id)}>Settings ›</a>
          </span>
        </Row>
      {:else}
        <p class="s-empty">No widgets on this board yet.</p>
      {/each}
    </Group>
  {/each}

  <Group title="Add a widget">
    <Row label="Type" hint={WIDGET_TYPES.find((t) => t.type === addType)?.provider ? "shows live data" : ""} id="add-type">
      <Select id="add-type" label="Widget type" value={addType} choices={WIDGET_TYPES.map((t) => ({ value: t.type, label: t.label }))} onchange={(v) => (addType = v)} />
    </Row>
    <Row label="Board" hint="it goes under everything else; move it in the layout editor" id="add-board">
      <span class="s-inline">
        <Select id="add-board" label="Board" value={target?.id ?? ""} choices={s.boards.map((b) => ({ value: b.id, label: b.name }))} onchange={(v) => (addBoard = v)} />
        <button type="button" class="s-btn" onclick={add}>Add widget</button>
      </span>
    </Row>
  </Group>
</Page>

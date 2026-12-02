<script lang="ts">
  import type { Board } from "../../../shared/api.ts";
  import { WIDGET_TYPES, type WidgetType } from "../../../shared/widgets.ts";
  import SaveState from "./SaveState.svelte";
  import type { EditSession } from "./session.svelte.ts";

  let {
    board,
    session,
    onAdd,
    onDone,
  }: { board: Board; session: EditSession; onAdd: (type: WidgetType) => void; onDone: () => void } = $props();

  function pick(e: Event) {
    const select = e.currentTarget as HTMLSelectElement;
    const type = WIDGET_TYPES.find((t) => t.type === select.value);
    select.value = "";
    if (type) onAdd(type);
  }
</script>

<div class="editbar" role="toolbar" aria-label="Layout editor">
  <span class="editbar__title">editing · {board.name}</span>
  <span class="editbar__hint">drag to move · corner to resize · arrows nudge · Esc done</span>
  <span class="editbar__spacer"></span>
  <select class="editbar__add" aria-label="Add a widget" onchange={pick}>
    <option value="">+ add widget</option>
    {#each WIDGET_TYPES as t (t.type)}
      <option value={t.type}>{t.label}</option>
    {/each}
  </select>
  <SaveState {session} />
  <a class="editbar__btn" href="/settings/layout">settings</a>
  <button type="button" class="editbar__btn editbar__btn--primary" onclick={onDone}>Done</button>
</div>

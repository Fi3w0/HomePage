<script lang="ts">
  import type { Board } from "../../../../shared/api.ts";
  import { newId, removeBoardOps } from "../../editor/ops.ts";
  import { boardPath } from "../../lib/boards.ts";
  import ConfirmButton from "../controls/ConfirmButton.svelte";
  import TextInput from "../controls/TextInput.svelte";
  import { getSettings } from "../context.ts";
  import { boardOp, moveBoardOps, settingsOp } from "../edits.ts";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  const ctx = getSettings();
  const s = $derived(ctx.state);
  let newName = $state("");

  const count = (b: Board) => s.widgets.filter((w) => w.boardId === b.id).length;

  function rename(b: Board, name: string) {
    const clean = name.trim().slice(0, 40);
    if (clean && clean !== b.name) ctx.session.change(`Rename board ${b.name}`, [boardOp(b, { name: clean })], `board:${b.id}`);
  }

  function add() {
    const name = newName.trim().slice(0, 40) || "board";
    const sort = Math.max(-1, ...s.boards.map((b) => b.sort)) + 1;
    ctx.session.change(`Add board ${name}`, [{ kind: "addBoard", board: { id: newId(), name, sort, tokens: {} } }]);
    newName = "";
  }

  function remove(b: Board) {
    const ops = removeBoardOps(s, b);
    if (s.settings.startBoard === b.id) {
      const next = s.boards.find((o) => o.id !== b.id);
      if (next) ops.unshift(settingsOp(s, { startBoard: next.id }));
    }
    ctx.session.change(`Remove board ${b.name}`, ops);
  }
</script>

<Page id="boards">
  <Group title="Boards">
    {#each s.boards as b, i (b.id)}
      <Row label={b.name} hint="{count(b)} widgets{b.id === s.settings.startBoard ? ' · start board' : ''}">
        <span class="s-inline">
          <TextInput value={b.name} label="Name of {b.name}" maxLength={40} onchange={(v) => rename(b, v)} />
          <button type="button" class="s-mini" aria-label="Move {b.name} up" disabled={i === 0} onclick={() => ctx.session.change(`Move board ${b.name}`, moveBoardOps(s.boards, b.id, -1))}>↑</button>
          <button type="button" class="s-mini" aria-label="Move {b.name} down" disabled={i === s.boards.length - 1} onclick={() => ctx.session.change(`Move board ${b.name}`, moveBoardOps(s.boards, b.id, 1))}>↓</button>
          {#if b.id === s.settings.startBoard}
            <span class="s-pill s-pill--ok">start</span>
          {:else}
            <button type="button" class="s-btn" onclick={() => ctx.session.change(`Start on ${b.name}`, [settingsOp(s, { startBoard: b.id })])}>Make start</button>
          {/if}
          <a class="s-btn" href="{boardPath(b.id)}?edit">Edit layout</a>
          <ConfirmButton
            label="Remove"
            question="Remove {b.name} and its {count(b)} widgets?"
            danger
            disabled={s.boards.length <= 1}
            title={s.boards.length <= 1 ? "the last board can't be removed" : undefined}
            onconfirm={() => remove(b)}
          />
        </span>
      </Row>
    {/each}
  </Group>

  <Group title="Add a board">
    <Row label="Name" hint="a new, empty board; add widgets from its layout editor" id="new-board">
      <span class="s-inline">
        <input
          id="new-board"
          class="s-input"
          maxlength="40"
          placeholder="games"
          bind:value={newName}
          onkeydown={(e) => e.key === "Enter" && add()}
        />
        <button type="button" class="s-btn" onclick={add}>Add board</button>
      </span>
    </Row>
  </Group>
</Page>

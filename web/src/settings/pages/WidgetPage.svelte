<script lang="ts">
  import { tile } from "../../../../shared/tile.ts";
  import { boardPath } from "../../lib/boards.ts";
  import { layoutOp, type Op } from "../../editor/ops.ts";
  import ConfirmButton from "../controls/ConfirmButton.svelte";
  import Toggle from "../controls/Toggle.svelte";
  import { getSettings } from "../context.ts";
  import { defaultsOp, labelOf, privacyOp, typeOf } from "../edits.ts";
  import { boardColumns } from "../look.ts";
  import OptionForm from "../forms/OptionForm.svelte";
  import WidgetPreview from "../preview/WidgetPreview.svelte";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  let { id }: { id: string } = $props();
  const ctx = getSettings();
  const s = $derived(ctx.state);
  const widget = $derived(s.widgets.find((w) => w.id === id));
  const type = $derived(widget && typeOf(widget));
  const board = $derived(widget && s.boards.find((b) => b.id === widget.boardId));
  const provider = $derived(type?.provider ? ctx.providers.find((p) => p.id === type.provider) : undefined);

  function restore() {
    const op = widget && defaultsOp(widget);
    if (widget && op) ctx.session.change(`${labelOf(widget)}: defaults`, [op]);
  }

  function remove() {
    if (!widget) return;
    const onBoard = s.widgets.filter((w) => w.boardId === widget.boardId);
    const rest = onBoard.filter((w) => w.id !== widget.id);
    const ops: Op[] = [{ kind: "remove", widget }];
    const closed = layoutOp(widget.boardId, rest, tile(onBoard, new Set([widget.id]), boardColumns(s)));
    if (closed) ops.push(closed);
    ctx.session.change(`Remove ${labelOf(widget)}`, ops);
    ctx.go("/settings/widgets");
  }
</script>

{#if widget && type}
  <Page
    id="widgets"
    crumb={type.label}
    title={type.label}
    description="On {board?.name ?? widget.boardId} · {widget.w}×{widget.h}{type.provider ? ` · data from ${type.provider}` : ''}"
    onRestore={restore}
  >
    <Group title="Options">
      <OptionForm {widget} />
    </Group>

    <Group title="Visibility">
      <Row label="Private" hint="visitors don't get this widget at all; the board closes the gap" id="w-private">
        <Toggle id="w-private" label="Private" checked={widget.private} onchange={(v) => ctx.session.change(`${v ? "Hide" : "Show"} ${type.label}`, [privacyOp(widget, v)])} />
      </Row>
    </Group>

    {#if provider}
      <Group title="Data">
        <Row label={provider.id} hint={provider.configured ? "keys are set on the server" : "add these to the server's .env, then restart it"}>
          {#if provider.configured}
            <span class="s-pill s-pill--ok">ready</span>
          {:else}
            <span class="s-pill s-pill--warn">needs {provider.missing?.join(", ") ?? "keys"}</span>
          {/if}
        </Row>
      </Group>
    {/if}

    <Group title="Placement">
      <Row label="Position" hint="column {widget.x + 1}, row {widget.y + 1}, {widget.w} wide and {widget.h} tall">
        <a class="s-btn" href="{boardPath(widget.boardId)}?edit">Move on the board</a>
      </Row>
      <Row label="Remove" hint="Undo brings it back with its options">
        <ConfirmButton label="Remove widget" question="Remove {type.label}?" danger onconfirm={remove} />
      </Row>
    </Group>

    {#snippet aside()}
      <WidgetPreview {widget} />
    {/snippet}
  </Page>
{:else}
  <Page id="widgets" crumb="missing" title="Widget not found" description="It was removed, or the link is old.">
    <p class="s-empty"><a class="s-btn" href="/settings/widgets">All widgets</a></p>
  </Page>
{/if}

<script lang="ts">
  import type { Widget } from "../../../../shared/api.ts";
  import type { OptionValue } from "../../../../shared/widgets.ts";
  import { getSettings } from "../context.ts";
  import { labelOf, optionOp, typeOf } from "../edits.ts";
  import OptionField from "./OptionField.svelte";

  // The settings form for one widget, generated from its option schema.
  // `only` limits it to some fields (the identity page shows just the name and note).
  let { widget, only }: { widget: Widget; only?: string[] } = $props();
  const ctx = getSettings();

  const fields = $derived((typeOf(widget)?.options ?? []).filter((f) => !only || only.includes(f.key)));

  function change(key: string, label: string, value: OptionValue) {
    // The latest stored widget, so a quick second edit records the right "before".
    const current = ctx.state.widgets.find((w) => w.id === widget.id) ?? widget;
    ctx.session.change(`${labelOf(widget)}: ${label}`, [optionOp(current, key, value)], `opt:${widget.id}:${key}`);
  }
</script>

{#each fields as field (field.key)}
  <OptionField {field} value={widget.options[field.key]} onchange={(v) => change(field.key, field.label, v)} />
{:else}
  <p class="s-empty">This widget has no options.</p>
{/each}

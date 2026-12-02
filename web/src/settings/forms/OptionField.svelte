<script lang="ts">
  import type { Link, OptionField, OptionValue } from "../../../../shared/widgets.ts";
  import LinksInput from "../controls/LinksInput.svelte";
  import ListInput from "../controls/ListInput.svelte";
  import NumberInput from "../controls/NumberInput.svelte";
  import Select from "../controls/Select.svelte";
  import TextInput from "../controls/TextInput.svelte";
  import Toggle from "../controls/Toggle.svelte";
  import Row from "../shell/Row.svelte";

  // One option row, its control picked by the field's kind in shared/widgets.ts.
  let {
    field,
    value,
    onchange,
  }: { field: OptionField; value: OptionValue | undefined; onchange: (value: OptionValue) => void } = $props();

  const id = $derived(`opt-${field.key}`);
  const wide = $derived(field.kind === "links" || field.kind === "list" || (field.kind === "text" && field.maxLength > 300));
</script>

<Row label={field.label} hint={field.hint} {id} {wide}>
  {#if field.kind === "text"}
    <TextInput
      {id}
      label={field.label}
      value={typeof value === "string" ? value : field.default}
      maxLength={field.maxLength}
      placeholder={field.placeholder}
      multiline={field.maxLength > 300}
      {onchange}
    />
  {:else if field.kind === "number"}
    <NumberInput
      {id}
      label={field.label}
      value={typeof value === "number" ? value : field.default}
      min={field.min}
      max={field.max}
      step={field.step}
      {onchange}
    />
  {:else if field.kind === "toggle"}
    <Toggle {id} label={field.label} checked={typeof value === "boolean" ? value : field.default} {onchange} />
  {:else if field.kind === "select"}
    <Select {id} label={field.label} value={typeof value === "string" ? value : field.default} choices={field.choices} {onchange} />
  {:else if field.kind === "list"}
    <ListInput
      {id}
      label={field.label}
      value={Array.isArray(value) ? (value as string[]) : field.default}
      maxItems={field.maxItems}
      placeholder={field.placeholder}
      {onchange}
    />
  {:else if field.kind === "links"}
    <LinksInput label={field.label} value={Array.isArray(value) ? (value as Link[]) : field.default} maxItems={field.maxItems} {onchange} />
  {/if}
</Row>

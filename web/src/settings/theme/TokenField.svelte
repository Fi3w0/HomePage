<script lang="ts">
  import type { TokenDef, TokenValue } from "../../../../shared/tokens.ts";
  import NumberInput from "../controls/NumberInput.svelte";
  import Select from "../controls/Select.svelte";
  import TextInput from "../controls/TextInput.svelte";
  import Toggle from "../controls/Toggle.svelte";
  import Row from "../shell/Row.svelte";
  import { FONT_CHOICES } from "./fonts.ts";

  // One token row, its control picked by the token's kind in shared/tokens.ts.
  let {
    def,
    value,
    changed,
    onchange,
    onreset,
  }: {
    def: TokenDef;
    value: TokenValue | undefined;
    changed: boolean;
    onchange: (v: TokenValue) => void;
    onreset: () => void;
  } = $props();
  const id = $derived(`tok-${def.key.replaceAll(".", "-")}`);
</script>

<Row label={def.label} hint={def.hint} {id}>
  <span class="s-inline">
    {#if def.kind === "number"}
      <NumberInput {id} label={def.label} value={typeof value === "number" ? value : def.min} min={def.min} max={def.max} step={def.step} unit={def.unit} {onchange} />
    {:else if def.kind === "toggle"}
      <Toggle {id} label={def.label} checked={value === true} {onchange} />
    {:else if def.kind === "select"}
      <Select {id} label={def.label} value={String(value ?? def.choices[0])} choices={def.choices.map((c) => ({ value: c, label: c }))} {onchange} />
    {:else if def.kind === "font"}
      {@const known = FONT_CHOICES.some((f) => f.value === value)}
      <Select
        {id}
        label={def.label}
        value={known ? String(value) : "custom"}
        choices={[...FONT_CHOICES, ...(known ? [] : [{ value: "custom", label: "custom…" }])]}
        onchange={(v) => v !== "custom" && onchange(v)}
      />
    {:else if def.kind === "color"}
      <input class="s-colorbox" type="color" aria-label={def.label} value={String(value ?? "#000000").slice(0, 7)} onchange={(e) => onchange(e.currentTarget.value)} />
      <TextInput label="{def.label} hex" value={String(value ?? "")} maxLength={9} onchange={(v) => onchange(v)} />
    {:else}
      <TextInput {id} label={def.label} value={String(value ?? "")} maxLength={def.maxLength} type={def.key === "bg.wallpaper" ? "url" : "text"} placeholder={def.key === "bg.wallpaper" ? "https://…" : ""} onchange={(v) => onchange(v)} />
    {/if}
    {#if changed}
      <button type="button" class="s-mini" title="Back to the front's default" aria-label="Reset {def.label}" onclick={onreset}>↺</button>
    {/if}
  </span>
</Row>

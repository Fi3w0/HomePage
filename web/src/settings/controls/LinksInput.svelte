<script lang="ts">
  import type { Link } from "../../../../shared/widgets.ts";
  import TextInput from "./TextInput.svelte";

  // Quicklinks: label, address and dot colour per row, in order.
  let {
    value,
    onchange,
    label,
    maxItems,
  }: { value: Link[]; onchange: (value: Link[]) => void; label: string; maxItems: number } = $props();

  const set = (i: number, patch: Partial<Link>) =>
    onchange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const remove = (i: number) => onchange(value.filter((_, j) => j !== i));
  function move(i: number, dir: -1 | 1) {
    const next = [...value];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j] as Link, next[i] as Link];
    onchange(next);
  }
  const add = () => onchange([...value, { label: "new", url: "https://", color: "#888888" }]);
</script>

<div class="s-links" role="group" aria-label={label}>
  {#each value as link, i (i)}
    <div class="s-links__row">
      <input
        class="s-links__color"
        type="color"
        aria-label="{link.label} colour"
        value={link.color}
        onchange={(e) => set(i, { color: e.currentTarget.value })}
      />
      <TextInput value={link.label} label="{link.label} label" maxLength={40} onchange={(v) => set(i, { label: v })} />
      <TextInput value={link.url} type="url" label="{link.label} address" maxLength={2000} onchange={(v) => set(i, { url: v })} />
      <span class="s-links__tools">
        <button type="button" class="s-mini" aria-label="Move {link.label} up" disabled={i === 0} onclick={() => move(i, -1)}>↑</button>
        <button type="button" class="s-mini" aria-label="Move {link.label} down" disabled={i === value.length - 1} onclick={() => move(i, 1)}>↓</button>
        <button type="button" class="s-mini s-mini--danger" aria-label="Remove {link.label}" onclick={() => remove(i)}>×</button>
      </span>
    </div>
  {/each}
  <button type="button" class="s-btn" disabled={value.length >= maxItems} onclick={add}>Add link</button>
</div>

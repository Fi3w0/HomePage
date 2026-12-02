<script lang="ts" generics="T extends string">
  // A small segmented switch inside a card: "recent | top", "week | month | year".
  let {
    options,
    value,
    onchange,
    label,
  }: { options: readonly T[]; value: T; onchange: (v: T) => void; label: string } = $props();
</script>

<span class="switch" role="tablist" aria-label={label}>
  {#each options as o (o)}
    <button type="button" role="tab" class="switch__opt" aria-selected={o === value} onclick={() => onchange(o)}>{o}</button>
  {/each}
</span>

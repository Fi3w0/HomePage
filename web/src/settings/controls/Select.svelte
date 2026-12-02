<script lang="ts">
  let {
    value,
    choices,
    onchange,
    label,
    id,
  }: {
    value: string;
    choices: readonly { value: string; label: string }[];
    onchange: (value: string) => void;
    label: string;
    id?: string;
  } = $props();
</script>

<span class="s-select">
  <select {id} aria-label={label} {value} onchange={(e) => onchange(e.currentTarget.value)}>
    {#each choices as c (c.value)}
      <option value={c.value}>{c.label}</option>
    {/each}
  </select>
  <svg class="s-select__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
</span>

<script lang="ts">
  let {
    checked,
    onchange,
    label,
    id,
  }: { checked: boolean; onchange: (value: boolean) => void; label: string; id?: string } = $props();
</script>

<button
  type="button"
  class="s-toggle"
  role="switch"
  {id}
  aria-label={label}
  aria-checked={checked}
  onclick={() => onchange(!checked)}
>
  <span class="s-toggle__knob"></span>
</button>

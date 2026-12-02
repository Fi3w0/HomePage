<script lang="ts">
  let {
    value,
    onchange,
    label,
    id,
    min,
    max,
    step = 1,
    unit = "",
  }: {
    value: number;
    onchange: (value: number) => void;
    label: string;
    id?: string;
    min: number;
    max: number;
    step?: number;
    unit?: string;
  } = $props();

  let draft = $state(0);
  $effect.pre(() => {
    draft = value;
  });

  function commit(raw: string | number) {
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      draft = value;
      return;
    }
    const clamped = Math.min(max, Math.max(min, Math.round(n / step) * step));
    draft = clamped;
    if (clamped !== value) onchange(clamped);
  }
</script>

<span class="s-number">
  <input
    class="s-slider"
    type="range"
    aria-label={label}
    {min}
    {max}
    {step}
    value={draft}
    style="--fill: {((draft - min) / (max - min || 1)) * 100}%"
    oninput={(e) => (draft = Number(e.currentTarget.value))}
    onchange={(e) => commit(e.currentTarget.value)}
  />
  <input
    class="s-input s-input--number"
    {id}
    type="number"
    aria-label="{label} value"
    {min}
    {max}
    {step}
    value={draft}
    onchange={(e) => commit(e.currentTarget.value)}
  />
  {#if unit}<span class="s-unit">{unit}</span>{/if}
</span>

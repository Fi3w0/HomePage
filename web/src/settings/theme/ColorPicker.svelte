<script lang="ts">
  import { hsvToRgb, parseHex, rgbToHsv, toHex } from "../../lib/color.ts";

  // Saturation/value square, H/S/V sliders and a hex field. Changes go out at
  // most every 120 ms while dragging and once more on release.
  let { value, onchange, label }: { value: string; onchange: (hex: string) => void; label: string } = $props();

  let h = $state(0);
  let s = $state(0);
  let v = $state(0);
  let hex = $state("#000000");
  let dragging = $state(false);
  let square = $state<HTMLElement>();

  // Follow outside changes (undo, another colour picked) unless the user is dragging.
  $effect.pre(() => {
    const rgb = parseHex(value);
    if (!rgb || dragging) return;
    const next = toHex(rgb);
    if (next === hex) return;
    const hsv = rgbToHsv(rgb);
    // Keep the hue when the colour is grey, so the square doesn't jump to red.
    if (hsv.s > 0 && hsv.v > 0) h = hsv.h;
    s = hsv.s;
    v = hsv.v;
    hex = next;
  });

  let last = 0;
  let pending: ReturnType<typeof setTimeout> | undefined;
  function emit(final = false) {
    hex = toHex(hsvToRgb({ h, s, v }));
    clearTimeout(pending);
    const now = Date.now();
    if (final || now - last > 120) {
      last = now;
      if (hex !== value) onchange(hex);
    } else pending = setTimeout(() => emit(true), 120);
  }

  function pick(e: PointerEvent) {
    if (!square) return;
    const r = square.getBoundingClientRect();
    s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    v = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    emit();
  }

  function typed(e: Event) {
    const raw = (e.currentTarget as HTMLInputElement).value;
    const rgb = parseHex(raw.startsWith("#") ? raw : `#${raw}`);
    if (!rgb) return;
    const hsv = rgbToHsv(rgb);
    h = hsv.s ? hsv.h : h;
    s = hsv.s;
    v = hsv.v;
    emit(true);
  }

  function key(e: KeyboardEvent) {
    const d = e.shiftKey ? 0.1 : 0.02;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => (s = Math.max(0, s - d)),
      ArrowRight: () => (s = Math.min(1, s + d)),
      ArrowUp: () => (v = Math.min(1, v + d)),
      ArrowDown: () => (v = Math.max(0, v - d)),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    move();
    emit(true);
  }
</script>

<div class="s-picker" role="group" aria-label={label}>
  <div
    class="s-picker__square"
    bind:this={square}
    style="--hue: {h}"
    role="slider"
    tabindex="0"
    aria-label="{label}: saturation and brightness"
    aria-valuetext="saturation {Math.round(s * 100)}%, brightness {Math.round(v * 100)}%"
    aria-valuenow={Math.round(v * 100)}
    onpointerdown={(e) => {
      dragging = true;
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      pick(e);
    }}
    onpointermove={(e) => dragging && pick(e)}
    onpointerup={() => {
      dragging = false;
      emit(true);
    }}
    onkeydown={key}
  >
    <span class="s-picker__knob" style="left: {s * 100}%; top: {(1 - v) * 100}%; background: {hex}"></span>
  </div>
  <div class="s-picker__controls">
    {#each [["H", "hue", 360, h], ["S", "sat", 100, s * 100], ["V", "val", 100, v * 100]] as [name, cls, max, val] (name)}
      <label class="s-picker__row">
        <span class="s-picker__name">{name}</span>
        <input
          class="s-picker__slider s-picker__slider--{cls}"
          type="range"
          min="0"
          {max}
          step="1"
          value={Math.round(val as number)}
          style="--hue: {h}; --s: {s * 100}%; --v: {v * 100}%"
          oninput={(e) => {
            dragging = true;
            const n = Number(e.currentTarget.value);
            if (name === "H") h = n;
            else if (name === "S") s = n / 100;
            else v = n / 100;
            emit();
          }}
          onchange={() => {
            dragging = false;
            emit(true);
          }}
        />
        <span class="s-picker__num">{Math.round(val as number)}</span>
      </label>
    {/each}
    <label class="s-picker__row">
      <span class="s-picker__swatch" style="background: {hex}"></span>
      <input class="s-input s-picker__hex" aria-label="{label} hex" value={hex} maxlength="9" onchange={typed} />
    </label>
  </div>
</div>

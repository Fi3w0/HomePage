<script lang="ts">
  import type { Widget } from "../../../shared/api.ts";
  import { call } from "../editor/api.ts";
  import { DONE_KEY, readV1, v1Patches } from "../lib/v1import.ts";

  // Shown once, signed in, when this browser still has v1's settings.
  let { widgets, onDone }: { widgets: Widget[]; onDone: () => void } = $props();
  const v1 = readV1(localStorage);
  const patches = $derived(v1 ? v1Patches(v1, widgets) : []);
  let hidden = $state(false);
  let busy = $state(false);
  let error = $state("");

  function finish() {
    localStorage.setItem(DONE_KEY, new Date().toISOString());
    hidden = true;
  }

  async function bringOver() {
    busy = true;
    try {
      for (const p of patches) await call({ method: "PATCH", url: `/api/widgets/${encodeURIComponent(p.id)}`, body: { options: p.options } });
      finish();
      onDone();
    } catch (e) {
      error = (e as Error).message;
      busy = false;
    }
  }
</script>

{#if patches.length && !hidden}
  <div class="import-v1" role="status">
    <span>This browser still has your v1 settings: quicklinks, name, clock and search.</span>
    {#if error}<span class="import-v1__error">{error}</span>{/if}
    <button type="button" class="import-v1__btn import-v1__btn--main" disabled={busy} onclick={bringOver}>Bring them over</button>
    <button type="button" class="import-v1__btn" disabled={busy} onclick={finish}>No thanks</button>
  </div>
{/if}

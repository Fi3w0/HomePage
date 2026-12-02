<script lang="ts">
  import { TOKENS } from "../../../../shared/tokens.ts";
  import {
    CONTRAST_PAIRS,
    contrast,
    fixContrast,
    generatePalette,
    HARMONIES,
    type Harmony,
    targetFor,
  } from "../../lib/color.ts";
  import NumberInput from "../controls/NumberInput.svelte";
  import Select from "../controls/Select.svelte";
  import { getSettings } from "../context.ts";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";
  import BoardPreview from "../theme/BoardPreview.svelte";
  import ColorPicker from "../theme/ColorPicker.svelte";
  import { activeFront, resetGroupsOps, resolved, tokenOps } from "../theme/theme.ts";

  const ctx = getSettings();
  const front = $derived(activeFront(ctx.state));
  const values = $derived(resolved(front));
  const colours = TOKENS.filter((t) => t.kind === "color");
  let selected = $state("accent");
  const def = $derived(colours.find((c) => c.key === selected) ?? colours[0]);

  let seed = $state("#a98bff");
  let harmony = $state<Harmony>("analogous");
  let depth = $state(40);
  const generated = $derived(generatePalette(seed, harmony, depth / 100));

  const str = (k: string) => String(values[k] ?? "#000000");
  const pairs = $derived(
    CONTRAST_PAIRS.map((p) => {
      const ratio = contrast(str(p.fg), str(p.bg));
      return { ...p, ratio, ok: ratio >= targetFor(p.fg), aaa: ratio >= 7 };
    }),
  );
  const failing = $derived(pairs.filter((p) => !p.ok));

  function set(key: string, hex: string) {
    ctx.session.change(`Colour ${key}`, tokenOps(ctx.state, { [key]: hex }), `col:${key}`);
  }
  function fixAll() {
    const patch: Record<string, string> = {};
    for (const p of failing) patch[p.fg] = fixContrast(patch[p.fg] ?? str(p.fg), str(p.bg), targetFor(p.fg));
    ctx.session.change("Fix low contrast", tokenOps(ctx.state, patch));
  }
</script>

<Page id="colours" onRestore={front.builtin ? undefined : () => ctx.session.change("Restore colours", resetGroupsOps(ctx.state, ["colors"]))}>
  <Group title="Colour editor">
    <div class="s-colours">
      <ul class="s-colours__list" aria-label="Colours">
        {#each colours as c (c.key)}
          <li>
            <button type="button" class="s-colours__item" aria-pressed={c.key === selected} onclick={() => (selected = c.key)}>
              <span class="s-colours__swatch" style="background: {str(c.key)}"></span>
              <span class="s-colours__name">{c.label}</span>
              <span class="s-colours__hex">{str(c.key)}</span>
            </button>
          </li>
        {/each}
      </ul>
      <div class="s-colours__editor">
        <p class="s-row__label">{def?.label}{#if def?.hint}<span class="s-row__hint"> · {def.hint}</span>{/if}</p>
        {#if def}<ColorPicker label={def.label} value={str(def.key)} onchange={(hex) => set(def.key, hex)} />{/if}
        {#if front.builtin}<p class="s-empty">{front.name} is built in: your first change saves it as your own theme.</p>{/if}
      </div>
    </div>
  </Group>

  <Group title="Generate palette">
    <Row label="Seed colour" hint="the accent everything else is built around" id="seed">
      <span class="s-inline">
        <input class="s-colorbox" type="color" aria-label="Seed colour" bind:value={seed} />
        <input id="seed" class="s-input" maxlength="7" bind:value={seed} />
      </span>
    </Row>
    <Row label="Harmony" hint="how the second and third accents relate to the seed" id="harmony">
      <Select id="harmony" label="Harmony" value={harmony} choices={HARMONIES.map((h) => ({ value: h, label: h }))} onchange={(v) => (harmony = v as Harmony)} />
    </Row>
    <Row label="Surface depth" hint="how strongly backgrounds and cards take the seed's hue" id="depth">
      <NumberInput id="depth" label="Surface depth" value={depth} min={0} max={100} step={5} unit="%" onchange={(v) => (depth = v)} />
    </Row>
    <div class="s-generated">
      {#each Object.entries(generated) as [k, hex] (k)}<span title="{k} {hex}" style="background: {hex}"></span>{/each}
    </div>
    <Row label="Apply palette" hint="replaces all colours of {front.name} in one step (Undo takes it back)">
      <button type="button" class="s-btn s-btn--primary" onclick={() => ctx.session.change("Generate palette", tokenOps(ctx.state, generated))}>Apply</button>
    </Row>
  </Group>

  <Group title="Contrast">
    {#each pairs as p (p.label)}
      <Row label={p.label} hint="{p.fg} on {p.bg} · needs {targetFor(p.fg)}:1">
        <span class="s-inline">
          <span class="s-contrast" style="color: {str(p.fg)}; background: {str(p.bg)}">Aa</span>
          <span class="s-value">{p.ratio.toFixed(1)}:1</span>
          <span class="s-pill" class:s-pill--ok={p.ok} class:s-pill--warn={!p.ok}>{p.aaa ? "AAA" : p.ok ? "AA" : "low"}</span>
        </span>
      </Row>
    {/each}
    <Row label="Fix low contrast" hint={failing.length ? `lightens or darkens ${failing.length} colour${failing.length > 1 ? "s" : ""} just enough, keeping the hue` : "everything reads well"}>
      <button type="button" class="s-btn" disabled={!failing.length} onclick={fixAll}>Fix</button>
    </Row>
  </Group>

  {#snippet aside()}
    <BoardPreview front={front.id} />
  {/snippet}
</Page>

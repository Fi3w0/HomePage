<script lang="ts">
  import { PALETTES, paletteTokens } from "../../../../shared/fronts.ts";
  import { exportAbyssal, importAbyssal } from "../../lib/color.ts";
  import ConfirmButton from "../controls/ConfirmButton.svelte";
  import TextInput from "../controls/TextInput.svelte";
  import { getSettings } from "../context.ts";
  import { settingsOp } from "../edits.ts";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";
  import BoardPreview from "../theme/BoardPreview.svelte";
  import FrontCard from "../theme/FrontCard.svelte";
  import { activeFront, addFrontOps, download, freeName, removeFrontOps, resolved, tokenOps } from "../theme/theme.ts";

  const ctx = getSettings();
  const s = $derived(ctx.state);
  const current = $derived(activeFront(s));
  let saveName = $state("");
  let importError = $state("");

  const use = (id: string) => {
    if (id !== s.settings.activeFront) ctx.session.change("Change front", [settingsOp(s, { activeFront: id })]);
  };

  function saveAs() {
    const name = freeName(s, saveName.trim() || `${current.name} copy`);
    ctx.session.change(`Save ${name}`, addFrontOps(s, { name, base: current.base, tokens: { ...current.tokens } }));
    saveName = "";
  }

  async function importFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const parsed = importAbyssal(await file.text());
    if (typeof parsed === "string") {
      importError = `Couldn't import ${file.name}: ${parsed}`;
      return;
    }
    importError = "";
    const name = freeName(s, parsed.name);
    ctx.session.change(`Import ${name}`, addFrontOps(s, { name, base: current.base, tokens: parsed.tokens as never }));
  }
</script>

<Page id="themes">
  <Group title="Fronts">
    <div class="s-fronts">
      {#each s.fronts as f (f.id)}
        <FrontCard front={f} active={f.id === s.settings.activeFront} onuse={() => use(f.id)}>
          {#if !f.builtin}
            <TextInput label="Name of {f.name}" value={f.name} maxLength={40} onchange={(v) => v.trim() && ctx.session.change(`Rename ${f.name}`, [{ kind: "front", id: f.id, before: { name: f.name }, after: { name: v.trim().slice(0, 40) } }], `fname:${f.id}`)} />
            <ConfirmButton label="Delete" question="Delete {f.name}?" danger onconfirm={() => ctx.session.change(`Delete ${f.name}`, removeFrontOps(s, f))} />
          {/if}
        </FrontCard>
      {/each}
    </div>
    <p class="s-empty">Click a front to use it. Built-in fronts stay as they are: changing one saves your own copy and switches to it.</p>
  </Group>

  <Group title="Palettes">
    <div class="s-palettes">
      {#each Object.entries(PALETTES) as [id, p] (id)}
        <button type="button" class="s-palette" onclick={() => ctx.session.change(`Palette ${p.name}`, tokenOps(s, paletteTokens(id)))}>
          <span class="s-palette__swatches">
            {#each ["crust", "surface0", "accent", "cyan", "rose", "text"] as k (k)}<span style="background: {p.colors[k as keyof typeof p.colors]}"></span>{/each}
          </span>
          <span class="s-palette__name">{p.name}</span>
        </button>
      {/each}
    </div>
    <p class="s-empty">Applies the palette's colours and shape to {current.name}{current.builtin ? " (as your own copy)" : ""}.</p>
  </Group>

  <Group title="Your themes">
    <Row label="Save as…" hint="a new theme from {current.name}, which you can then change freely" id="save-name">
      <span class="s-inline">
        <input id="save-name" class="s-input" maxlength="40" placeholder="{current.name} copy" bind:value={saveName} onkeydown={(e) => e.key === "Enter" && saveAs()} />
        <button type="button" class="s-btn" onclick={saveAs}>Save</button>
      </span>
    </Row>
    <Row label="Import…" hint="an Abyssal Shell theme file (themes/*.json): colours, shape, corners, glass" id="import-file">
      <label class="s-btn">
        Choose file
        <input id="import-file" type="file" accept="application/json,.json" class="s-hidden-file" onchange={importFile} />
      </label>
    </Row>
    {#if importError}<p class="s-login__error" role="alert">{importError}</p>{/if}
    <Row label="Export…" hint="{current.name} as an Abyssal theme file, TideWM colours included">
      <button type="button" class="s-btn" onclick={() => download(current.name, exportAbyssal(current.name, resolved(current)))}>Download</button>
    </Row>
  </Group>

  {#snippet aside()}
    <BoardPreview front={current.id} />
  {/snippet}
</Page>

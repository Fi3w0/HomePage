<script lang="ts">
  import { TOKENS, type TokenGroup } from "../../../../shared/tokens.ts";
  import { getSettings } from "../context.ts";
  import Group from "../shell/Group.svelte";
  import { activeFront, resolved, tokenOps } from "./theme.ts";
  import TokenField from "./TokenField.svelte";

  // Rows for every token in these groups, generated from shared/tokens.ts.
  let { groups, titles }: { groups: readonly TokenGroup[]; titles: Record<string, string> } = $props();
  const ctx = getSettings();
  const front = $derived(activeFront(ctx.state));
  const values = $derived(resolved(front));

  function set(key: string, label: string, v: unknown) {
    ctx.session.change(`${label}`, tokenOps(ctx.state, { [key]: v as never }), `tok:${key}`);
  }
</script>

{#each groups as g (g)}
  <Group title={titles[g] ?? g}>
    {#each TOKENS.filter((t) => t.group === g) as def (def.key)}
      <TokenField
        {def}
        value={values[def.key]}
        changed={!front.builtin && def.key in front.tokens}
        onchange={(v) => set(def.key, def.label, v)}
        onreset={() => ctx.session.change(`Reset ${def.label}`, tokenOps(ctx.state, { [def.key]: null }))}
      />
    {/each}
  </Group>
{/each}

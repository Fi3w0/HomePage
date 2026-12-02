<script lang="ts">
  import { getSettings } from "../context.ts";
  import Page from "../shell/Page.svelte";
  import BoardPreview from "../theme/BoardPreview.svelte";
  import { activeFront, resetGroupsOps } from "../theme/theme.ts";
  import TokenGroups from "../theme/TokenGroups.svelte";

  const ctx = getSettings();
  const front = $derived(activeFront(ctx.state));
  const GROUPS = ["effects", "layout"] as const;
</script>

<Page id="effects" onRestore={front.builtin ? undefined : () => ctx.session.change("Restore effects & layout", resetGroupsOps(ctx.state, GROUPS))}>
  <TokenGroups groups={GROUPS} titles={{ effects: "Background & effects", layout: "Grid & page" }} />
  {#snippet aside()}
    <BoardPreview front={front.id} />
  {/snippet}
</Page>

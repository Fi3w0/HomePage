<script lang="ts">
  import { getSettings } from "../context.ts";
  import Page from "../shell/Page.svelte";
  import BoardPreview from "../theme/BoardPreview.svelte";
  import { activeFront, resetGroupsOps } from "../theme/theme.ts";
  import TokenGroups from "../theme/TokenGroups.svelte";

  const ctx = getSettings();
  const front = $derived(activeFront(ctx.state));
  const GROUPS = ["type", "space", "shape", "surface"] as const;
</script>

<Page id="type-shape" onRestore={front.builtin ? undefined : () => ctx.session.change("Restore type & shape", resetGroupsOps(ctx.state, GROUPS))}>
  <TokenGroups groups={GROUPS} titles={{ type: "Type", space: "Spacing", shape: "Shape", surface: "Surfaces" }} />
  {#snippet aside()}
    <BoardPreview front={front.id} />
  {/snippet}
</Page>

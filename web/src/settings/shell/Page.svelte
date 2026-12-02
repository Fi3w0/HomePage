<script lang="ts">
  import type { Snippet } from "svelte";
  import { HALL_BY_ID, PAGE_BY_ID } from "../pages.ts";
  import PageHead from "./PageHead.svelte";
  import Related from "./Related.svelte";

  // Frame of every settings page: head from the page registry, the groups,
  // an optional preview panel beside them, and the Related chips.
  let {
    id,
    title,
    description,
    crumb,
    onRestore,
    children,
    aside,
  }: {
    id: string;
    title?: string;
    description?: string;
    crumb?: string;
    onRestore?: () => void;
    children: Snippet;
    aside?: Snippet;
  } = $props();

  const info = $derived(PAGE_BY_ID.get(id));
  const hall = $derived(info ? HALL_BY_ID.get(info.hall) : undefined);
  const crumbs = $derived.by(() => {
    const last = (crumb ?? info?.title ?? id).toLowerCase();
    const first = hall?.label ?? id;
    return first === last ? [first] : [first, last];
  });
</script>

<PageHead {crumbs} title={title ?? info?.title ?? id} description={description ?? info?.description ?? ""} {onRestore} />
<div class="s-body" class:s-body--split={!!aside}>
  <div class="s-body__main">{@render children()}</div>
  {#if aside}<aside class="s-body__aside">{@render aside()}</aside>{/if}
</div>
<Related pages={info?.related ?? []} />

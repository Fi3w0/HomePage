<script lang="ts">
  import ConfirmButton from "../controls/ConfirmButton.svelte";

  let {
    crumbs,
    title,
    description,
    onRestore,
  }: { crumbs: string[]; title: string; description: string; onRestore?: () => void } = $props();
</script>

<header class="s-head">
  <div class="s-head__text">
    <p class="s-head__crumbs">{crumbs.join(" › ")}</p>
    <h1 class="s-head__title">{title}</h1>
    <p class="s-head__desc">{description}</p>
  </div>
  {#if onRestore}
    <ConfirmButton label="Restore page defaults" question="Restore defaults?" onconfirm={onRestore} />
  {/if}
</header>

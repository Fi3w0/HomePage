<script lang="ts">
  import { onMount } from "svelte";
  import { boardFromPath } from "../../../shared/paths.ts";

  // Shown for any path the dashboard has no page for, and for boards that don't exist.
  const path = location.pathname;
  const board = boardFromPath(path);

  onMount(() => {
    document.title = "not found";
  });
</script>

<div class="s-app s-login">
  <div class="backdrop" aria-hidden="true"></div>
  <div class="s-login__panel">
    <p class="s-login__bar">abyssal · 404</p>
    <p class="s-missing__code" aria-hidden="true">404</p>
    <h1 class="s-head__title">Nothing down here</h1>
    <p class="s-head__desc">
      {#if board}
        There's no board called <code>{board}</code>.
      {:else}
        <code>{path}</code> isn't a page on this dashboard.
      {/if}
    </p>
    <a class="s-btn s-btn--primary s-missing__home" href="/">Back to the board</a>
  </div>
</div>

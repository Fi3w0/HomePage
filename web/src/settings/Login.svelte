<script lang="ts">
  import { onMount } from "svelte";
  import { ApiError, login, safeNext } from "../editor/api.ts";
  import { loadState } from "../lib/api.ts";

  let password = $state("");
  let error = $state("");
  let busy = $state(false);
  let editable = $state(true);
  const next = safeNext(new URLSearchParams(location.search).get("next"));

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!password || busy) return;
    busy = true;
    error = "";
    try {
      await login(password);
      location.replace(next);
    } catch (err) {
      error = err instanceof ApiError ? err.message : "can't reach the server";
      password = "";
      busy = false;
    }
  }

  onMount(() => {
    document.title = "sign in";
    // Already signed in: go straight on. No password set: say so instead of asking.
    void loadState()
      .then((s) => {
        if (s.admin) location.replace(next);
        editable = s.editable;
      })
      .catch(() => {});
  });
</script>

<div class="s-app s-login">
  <div class="backdrop" aria-hidden="true"></div>
  <form class="s-login__panel" onsubmit={submit}>
    <p class="s-login__bar">abyssal · sign in</p>
    <h1 class="s-head__title">Sign in</h1>
    {#if editable}
      <p class="s-head__desc">Settings and the layout editor need the admin password.</p>
      <label class="s-row__label" for="password">Password</label>
      <!-- svelte-ignore a11y_autofocus -->
      <input id="password" class="s-input" type="password" autocomplete="current-password" autofocus bind:value={password} />
      {#if error}<p class="s-login__error" role="alert">{error}</p>{/if}
      <div class="s-inline">
        <button type="submit" class="s-btn s-btn--primary" disabled={busy || !password}>{busy ? "Signing in…" : "Sign in"}</button>
        <a class="s-btn" href="/">Back to the board</a>
      </div>
    {:else}
      <p class="s-head__desc">
        Editing is off: the server has no admin password. Run <code>bun run hash-password</code>, put the hash in
        HOME_ADMIN_PASSWORD_HASH and restart the server.
      </p>
      <a class="s-btn" href="/">Back to the board</a>
    {/if}
  </form>
</div>

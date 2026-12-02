<script lang="ts">
  import { onMount } from "svelte";
  import type { State } from "../../../shared/api.ts";
  import { safeNext } from "../../../shared/paths.ts";
  import { ApiError, login, MESSAGES } from "../editor/api.ts";
  import { loadState } from "../lib/api.ts";

  // Sign in with Discord; the password is a recovery login, shown only while
  // the server has one set.
  const query = new URLSearchParams(location.search);
  const next = safeNext(query.get("next"));
  const refusedId = query.get("id") ?? "";

  let methods = $state<State["login"] | null>(null);
  let password = $state("");
  let error = $state(MESSAGES[query.get("error") ?? ""] ?? "");
  let busy = $state(false);
  let showPassword = $state(false);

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
    // Signed in already (also right after Discord sends you back): go straight on.
    void loadState()
      .then((s: State) => {
        if (s.admin) location.replace(next);
        else methods = s.login;
      })
      .catch(() => {
        error = "can't reach the server";
      });
  });
</script>

<div class="s-app s-login">
  <div class="backdrop" aria-hidden="true"></div>
  <div class="s-login__panel">
    <p class="s-login__bar">abyssal · sign in</p>
    <h1 class="s-head__title">Sign in</h1>
    {#if error}
      <p class="s-login__error" role="alert">
        {error}{#if refusedId}: Discord ID <code>{refusedId}</code>. Add it to HOME_ADMIN_DISCORD_IDS if it's yours.{/if}
      </p>
    {/if}
    {#if methods && !methods.discord && !methods.password}
      <p class="s-head__desc">
        Editing is off: the server has no way to sign in. Set up Discord sign-in (HOME_DISCORD_CLIENT_ID,
        HOME_DISCORD_CLIENT_SECRET, HOME_ADMIN_DISCORD_IDS) and restart it.
      </p>
      <a class="s-btn" href="/">Back to the board</a>
    {:else if methods}
      <p class="s-head__desc">Settings and the layout editor are for the dashboard's owner.</p>
      {#if methods.discord}
        <a class="s-btn s-btn--primary s-login__discord" href="/api/auth/discord?next={encodeURIComponent(next)}"
          >Sign in with Discord</a
        >
      {/if}
      {#if methods.password}
        {#if methods.discord && !showPassword}
          <button type="button" class="s-login__alt" onclick={() => (showPassword = true)}>Use the recovery password</button>
        {:else}
          <form class="s-login__form" onsubmit={submit}>
            <label class="s-row__label" for="password">{methods.discord ? "Recovery password" : "Password"}</label>
            <!-- svelte-ignore a11y_autofocus -->
            <input id="password" class="s-input" type="password" autocomplete="current-password" autofocus bind:value={password} />
            <button type="submit" class="s-btn" disabled={busy || !password}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
        {/if}
      {/if}
      <a class="s-login__alt" href="/">Back to the board</a>
    {/if}
  </div>
</div>

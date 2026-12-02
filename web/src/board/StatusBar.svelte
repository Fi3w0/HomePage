<script lang="ts">
  import { ago } from "../lib/format.ts";
  import type { Connection } from "../lib/live.svelte.ts";
  import { now } from "../lib/now.svelte.ts";

  let {
    connection,
    lastEvent,
    admin,
    editing = false,
    onToggleEdit = () => {},
  }: {
    connection: Connection;
    lastEvent: number;
    admin: boolean;
    editing?: boolean;
    onToggleEdit?: () => void;
  } = $props();

  const label = $derived(
    connection === "open"
      ? lastEvent
        ? `live · synced ${ago(lastEvent, now.minute) === "now" ? "just now" : `${ago(lastEvent, now.minute)} ago`}`
        : "live"
      : connection === "connecting"
        ? "connecting"
        : "reconnecting",
  );
</script>

<footer class="status" data-connection={connection}>
  <span class="status__dot" aria-hidden="true"></span>
  <span class="status__text">{label}</span>
  <span class="status__spacer"></span>
  {#if admin}
    <button type="button" class="status__link" onclick={onToggleEdit} title="E">
      {editing ? "done editing" : "edit layout"}
    </button>
  {/if}
  <!-- Signed out this leads to sign-in. -->
  <a class="status__link" href="/settings" title="Ctrl+,">settings</a>
  <span class="status__text">{admin ? "signed in" : "home"}</span>
</footer>

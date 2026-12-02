<script lang="ts">
  import SaveState from "../../editor/SaveState.svelte";
  import type { EditSession } from "../../editor/session.svelte.ts";

  let { session }: { session: EditSession } = $props();
</script>

<footer class="s-status">
  <SaveState {session} />
  <span class="s-status__spacer"></span>
  <span class="s-status__key"><kbd>Ctrl+F</kbd> Search</span>
  <span class="s-status__key"><kbd>Ctrl+Z</kbd> Undo</span>
</footer>

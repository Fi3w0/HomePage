<script lang="ts">
  import type { EditSession } from "./session.svelte.ts";

  // "● Changes saved" with Undo and Redo, used by the layout editor and settings.
  let { session }: { session: EditSession } = $props();

  const text = $derived(
    {
      idle: "No changes yet",
      saving: "Saving…",
      saved: "Changes saved",
      error: `Not saved: ${session.error}`,
    }[session.status],
  );
</script>

<span class="save" data-status={session.status} role="status" aria-live="polite">
  <span class="save__dot" aria-hidden="true">●</span>
  <span class="save__text">{text}</span>
</span>
<button
  type="button"
  class="save__btn"
  disabled={!session.canUndo}
  title={session.canUndo ? `Undo ${session.undoLabel} (Ctrl+Z)` : "Nothing to undo"}
  onclick={() => session.undo()}>Undo</button
>
<button
  type="button"
  class="save__btn"
  disabled={!session.canRedo}
  title={session.canRedo ? `Redo ${session.redoLabel} (Ctrl+Shift+Z)` : "Nothing to redo"}
  onclick={() => session.redo()}>Redo</button
>

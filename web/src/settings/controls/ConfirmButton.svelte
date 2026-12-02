<script lang="ts">
  // A button that asks once before acting: "Remove…" becomes "Remove? Yes · No".
  let {
    label,
    question = `${label}?`,
    onconfirm,
    danger = false,
    disabled = false,
    title,
  }: {
    label: string;
    question?: string;
    onconfirm: () => void;
    danger?: boolean;
    disabled?: boolean;
    title?: string;
  } = $props();

  let asking = $state(false);
</script>

{#if asking}
  <span class="s-confirm" role="group" aria-label={question}>
    <span class="s-confirm__q">{question}</span>
    <button
      type="button"
      class="s-btn"
      class:s-btn--danger={danger}
      onclick={() => {
        asking = false;
        onconfirm();
      }}>Yes</button
    >
    <button type="button" class="s-btn" onclick={() => (asking = false)}>No</button>
  </span>
{:else}
  <button type="button" class="s-btn" class:s-btn--danger={danger} {disabled} {title} onclick={() => (asking = true)}
    >{label}…</button
  >
{/if}

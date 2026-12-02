<script lang="ts">
  // The real board in a frame, scaled down, showing the given front. Saves
  // reach it through its own live stream, so it follows every edit.
  let { front }: { front: string } = $props();
  let width = $state(0);
  const W = 1500;
  const H = 1100;
  const scale = $derived(width ? width / W : 0.25);
</script>

<figure class="s-preview" aria-label="Board preview">
  <div class="s-preview__stage" bind:clientWidth={width} style="height: {H * scale}px">
    <iframe
      class="s-board-frame"
      title="Board preview"
      src="/?front={encodeURIComponent(front)}"
      style="width: {W}px; height: {H}px; transform: scale({scale})"
      tabindex="-1"
    ></iframe>
  </div>
  <figcaption class="s-map__caption">live preview · the board as it looks with this theme</figcaption>
</figure>

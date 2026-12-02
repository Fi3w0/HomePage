<script lang="ts">
  import { ICONS, type IconName } from "./icons.ts";

  let { name }: { name: IconName } = $props();
</script>

<svg class="s-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>

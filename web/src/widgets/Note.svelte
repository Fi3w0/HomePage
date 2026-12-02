<script lang="ts">
  import { str } from "../../../shared/options.ts";
  import type { WidgetProps } from "./types.ts";

  let { widget }: WidgetProps = $props();
</script>

<div class="card note">
  <p class="note__text">{str(widget.options, "text")}</p>
</div>

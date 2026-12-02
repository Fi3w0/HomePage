<script lang="ts">
  import { bool, links } from "../../../shared/options.ts";
  import type { WidgetProps } from "./types.ts";

  let { widget }: WidgetProps = $props();
  const items = $derived(links(widget.options, "links"));
  const newTab = $derived(bool(widget.options, "newTab", false));
</script>

<nav class="links" aria-label="Quicklinks">
  {#each items as link (link.url + link.label)}
    <a
      class="links__item"
      href={link.url}
      style="--link-color: {link.color}"
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}><span class="links__dot" aria-hidden="true"></span>{link.label}</a
    >
  {/each}
</nav>

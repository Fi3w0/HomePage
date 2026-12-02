<script lang="ts">
  import type { NewsData } from "../../../shared/feeds.ts";
  import { str } from "../../../shared/options.ts";
  import { ago } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { widget, feed }: WidgetProps = $props();
</script>

<Card title={str(widget.options, "title", "news") || "news"} meta="reading" {feed}>
  {#snippet body(d: NewsData)}
    {#if !d.items.length}
      <p class="card__empty">No stories right now.</p>
    {:else}
      <ul class="list list--fit">
        {#each d.items as item (item.url + item.title)}
          <li class="row news__item">
            <span class="row__lead label">{item.source}</span>
            <a class="row__main row__title" href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>
            {#if item.at}<span class="row__end">{ago(item.at, now.minute)}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}
</Card>

<script lang="ts">
  import type { SteamRecent } from "../../../shared/feeds.ts";
  import { ago, hours } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
</script>

<Card title="game shelf" meta="steam" {feed}>
  {#snippet body(d: SteamRecent)}
    {@const top = Math.max(1, ...d.games.map((g) => g.hours2w ?? 0))}
    {#if !d.games.length}
      <p class="card__empty">Nothing played recently.</p>
    {:else}
      <ul class="list list--fit">
        {#each d.games as g (g.appid)}
          <li class="row">
            <img class="row__cover" src={g.cover} alt="" />
            <a class="row__main" href={g.url} target="_blank" rel="noopener noreferrer">
              <span class="row__title">{g.name}</span>
              <span class="row__sub">
                {g.hours2w ? `${hours(g.hours2w)} recently` : `${ago(g.lastPlayed * 1000, now.minute)} ago`} · {hours(g.hoursTotal)} total
              </span>
            </a>
            <span class="bar bar--short"><span class="bar__fill" style="--fill: {((g.hours2w ?? 0) / top) * 100}%"></span></span>
          </li>
        {/each}
      </ul>
    {/if}
    {#if d.achievement}<p class="card__foot"><span class="label">last achievement</span> {d.achievement}</p>{/if}
  {/snippet}
</Card>

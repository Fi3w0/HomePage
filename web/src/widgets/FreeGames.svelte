<script lang="ts">
  import type { FreeGame, FreeGamesData } from "../../../shared/feeds.ts";
  import { until } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  // Games free to keep now, then what's announced. Store and time left on the right.
  let { feed }: WidgetProps = $props();

  const STORE_NAMES = { steam: "steam", epic: "epic", gog: "gog" } as const;
  function when(g: FreeGame, t: number): string {
    if (g.upcoming) return g.start ? `in ${until(g.start, t)}` : "soon";
    return g.end ? `ends ${until(g.end, t)}` : "free";
  }
  const stores = (d: FreeGamesData) => [...new Set(d.games.map((g) => STORE_NAMES[g.store]))].join(" · ");
</script>

<Card title="free games" meta="to keep" {feed}>
  {#snippet badges(d: FreeGamesData)}
    {@const free = d.games.filter((g) => !g.upcoming).length}
    <span class="badge" data-state={free ? "ok" : "off"}>{free ? `${free} free` : "none now"}</span>
  {/snippet}
  {#snippet body(d: FreeGamesData)}
    {#if !d.games.length}
      <p class="card__empty">Nothing free to keep right now.</p>
    {:else}
      <ul class="list list--fit">
        {#each d.games as g (`${g.store}:${g.id}`)}
          <li class="row" data-upcoming={g.upcoming}>
            {#if g.cover}<img class="row__cover" src={g.cover} alt="" />{:else}<span class="row__cover"></span>{/if}
            <a class="row__main" href={g.url} target="_blank" rel="noopener noreferrer">
              <span class="row__title">{g.name}</span>
              {#if g.worth}<span class="row__sub"><s>{g.worth}</s></span>{/if}
            </a>
            <span class="free__store">{STORE_NAMES[g.store]}</span>
            <span class="row__end free__when">{when(g, now.minute)}</span>
          </li>
        {/each}
      </ul>
      <p class="card__foot"><span class="label">from</span> {stores(d)}</p>
    {/if}
  {/snippet}
</Card>

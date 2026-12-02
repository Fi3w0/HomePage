<script lang="ts">
  import type { SteamGame, SteamRecent } from "../../../shared/feeds.ts";
  import { ago, hours } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  // The game you played most these two weeks as a banner with its numbers,
  // the rest as compact rows: recent playtime (or when you last played) and total.
  let { feed }: WidgetProps = $props();

  const order = (games: SteamGame[]) =>
    [...games].sort((a, b) => (b.hours2w ?? 0) - (a.hours2w ?? 0) || b.lastPlayed - a.lastPlayed);
  // Steam's wide, text-free library art suits a banner; older games without it fall back to the header.
  const banner = (g: SteamGame) => `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/library_hero.jpg`;
  function useHeader(e: Event, g: SteamGame) {
    const img = e.currentTarget as HTMLImageElement;
    if (img.src !== g.cover) img.src = g.cover;
  }
  const recent = (g: SteamGame) => (g.hours2w ? hours(g.hours2w) : `${ago(g.lastPlayed * 1000, now.minute)} ago`);
</script>

<Card title="game shelf" meta="steam" {feed}>
  {#snippet body(d: SteamRecent)}
    {@const games = order(d.games)}
    {@const hero = games[0]}
    {#if !hero}
      <p class="card__empty">Nothing played recently.</p>
    {:else}
      <a class="shelf-hero" href={hero.url} target="_blank" rel="noopener noreferrer">
        <img class="shelf-hero__art" src={banner(hero)} alt="" onerror={(e) => useHeader(e, hero)} />
        <span class="shelf-hero__text">
          <span class="shelf-hero__name">{hero.name}</span>
          <span class="shelf-hero__stats">
            <span class="shelf-hero__stat">
              <b>{recent(hero)}</b>
              <span class="label">{hero.hours2w ? "last 2 weeks" : "last played"}</span>
            </span>
            <span class="shelf-hero__stat">
              <b>{hours(hero.hoursTotal)}</b>
              <span class="label">total</span>
            </span>
          </span>
        </span>
      </a>
      {#if games.length > 1}
        <ul class="list shelf__list">
          {#each games.slice(1) as g (g.appid)}
            <li class="row">
              <img class="row__cover" src={g.cover} alt="" />
              <a class="row__main row__title" href={g.url} target="_blank" rel="noopener noreferrer">{g.name}</a>
              <span class="shelf__num" data-dim={!g.hours2w}>{recent(g)}</span>
              <span class="shelf__num shelf__num--total">{hours(g.hoursTotal)}</span>
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
    {#if d.achievement}<p class="card__foot"><span class="label">last achievement</span> {d.achievement}</p>{/if}
  {/snippet}
</Card>

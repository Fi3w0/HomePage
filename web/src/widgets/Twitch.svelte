<script lang="ts">
  import type { Streamer } from "../../../shared/feeds.ts";
  import { compactNumber, duration } from "../lib/format.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
  const sorted = (list: Streamer[]) =>
    [...list].sort((a, b) => Number(b.live) - Number(a.live) || (b.viewers ?? 0) - (a.viewers ?? 0));
</script>

<Card title="live now" meta="twitch" {feed}>
  {#snippet badges(d: Streamer[])}
    {@const live = d.filter((s) => s.live).length}
    <span class="badge" data-state={live ? "live" : "off"}>{live ? `${live} live` : "quiet"}</span>
  {/snippet}
  {#snippet body(d: Streamer[])}
    {#if !d.length}
      <p class="card__empty">No channels followed.</p>
    {:else}
      <ul class="list">
        {#each sorted(d) as s (s.login)}
          <li class="row streamer" data-live={s.live}>
            <img class="row__avatar" src={s.avatar} alt="" />
            <a class="row__main" href="https://twitch.tv/{s.login}" target="_blank" rel="noopener noreferrer">
              <span class="row__title">{s.name}</span>
              <span class="row__sub">{s.game ?? ""}{s.live && s.uptime !== undefined ? ` · ${duration(s.uptime)}` : ""}</span>
              {#if s.title}<span class="row__sub row__sub--faint">{s.title}</span>{/if}
            </a>
            {#if s.live}
              <span class="badge badge--live">{compactNumber(s.viewers ?? 0)}</span>
            {:else}
              <span class="row__end">offline</span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}
</Card>

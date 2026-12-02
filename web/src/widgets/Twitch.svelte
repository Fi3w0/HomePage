<script lang="ts">
  import type { Streamer } from "../../../shared/feeds.ts";
  import { compactNumber, duration } from "../lib/format.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
  const url = (s: Streamer) => `https://twitch.tv/${s.login}`;
</script>

<Card title="live now" meta="twitch" {feed}>
  {#snippet badges(d: Streamer[])}
    {@const live = d.filter((s) => s.live).length}
    <span class="badge" data-state={live ? "live" : "off"}>{live ? `${live} live` : "quiet"}</span>
  {/snippet}
  {#snippet body(d: Streamer[])}
    {@const live = d.filter((s) => s.live).sort((a, b) => (b.viewers ?? 0) - (a.viewers ?? 0))}
    {@const offline = d.filter((s) => !s.live)}
    {#if !d.length}
      <p class="card__empty">No channels followed.</p>
    {/if}
    {#if live.length}
      <div class="streams" data-count={live.length}>
        {#each live as s (s.login)}
          <a class="stream" href={url(s)} target="_blank" rel="noopener noreferrer">
            <span class="stream__preview">
              {#if s.preview}<img src={s.preview} alt="" />{:else}<img src={s.avatar} alt="" />{/if}
              <span class="badge badge--live stream__viewers">{compactNumber(s.viewers ?? 0)}</span>
              {#if s.uptime !== undefined}<span class="stream__uptime">{duration(s.uptime)}</span>{/if}
            </span>
            <span class="stream__info">
              <img class="row__avatar" src={s.avatar} alt="" />
              <span class="row__main">
                <span class="row__title">{s.name}</span>
                <span class="row__sub">{s.game ?? ""}</span>
                {#if s.title}<span class="row__sub row__sub--faint">{s.title}</span>{/if}
              </span>
            </span>
          </a>
        {/each}
      </div>
    {/if}
    {#if offline.length}
      {#if live.length}<p class="section label">offline</p>{/if}
      <ul class="list list--dense">
        {#each offline as s (s.login)}
          <li class="row streamer">
            <img class="row__avatar row__avatar--small" src={s.avatar} alt="" />
            <a class="row__main" href={url(s)} target="_blank" rel="noopener noreferrer">
              <span class="row__title">{s.name}</span>
              {#if s.title || s.game}
                <span class="row__sub row__sub--faint">{[s.game, s.title].filter(Boolean).join(" · ")}</span>
              {/if}
            </a>
            <span class="row__end">offline</span>
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}
</Card>

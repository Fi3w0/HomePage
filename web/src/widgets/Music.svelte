<script lang="ts">
  import type { MusicData } from "../../../shared/feeds.ts";
  import { ago } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
</script>

<Card title="now playing" meta="listenbrainz" {feed}>
  {#snippet badges(d: MusicData)}
    {#if d.now}<span class="badge badge--live">live</span>{/if}
  {/snippet}
  {#snippet body(d: MusicData)}
    {@const track = d.now ?? d.recent[0]}
    <div class="music__now" data-playing={!!d.now}>
      {#if track?.art}
        <img class="music__art" src={track.art} alt="" />
      {:else}
        <span class="music__art music__art--empty" aria-hidden="true"></span>
      {/if}
      <div class="music__track">
        <span class="label">{d.now ? "playing" : "last played"}</span>
        <b class="music__song">{track?.song ?? "Nothing played yet"}</b>
        {#if track}<span class="music__artist">{track.artist}</span>{/if}
        {#if track?.album}<span class="row__sub">{track.album}</span>{/if}
        {#if d.now}<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>{/if}
      </div>
    </div>
    {@const recent = d.now ? d.recent : d.recent.slice(1)}
    {#if recent.length}
      <p class="section label">recently played</p>
      <ul class="list">
        {#each recent as t, i (i)}
          <li class="row">
            <img class="row__thumb" src={t.art} alt="" />
            <span class="row__main">
              <span class="row__title">{t.song}</span>
              <span class="row__sub">{t.artist}</span>
            </span>
            {#if t.playedAt}<span class="row__end">{ago(Date.parse(t.playedAt), now.minute)}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}
</Card>

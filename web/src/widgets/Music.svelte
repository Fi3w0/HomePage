<script lang="ts">
  import type { MemoryRange, MusicData } from "../../../shared/feeds.ts";
  import { ago } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import Switch from "./Switch.svelte";
  import type { WidgetProps } from "./types.ts";

  // Now playing, then what the server remembers: counts and a streak, the
  // recent list, or top artists and tracks for a week, month or year.
  let { feed }: WidgetProps = $props();
  let view = $state<"recent" | "top">("recent");
  let range = $state<MemoryRange>("week");

  const since = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
</script>

<Card title="now playing" meta="listenbrainz" {feed}>
  {#snippet badges(d: MusicData)}
    {#if d.now}<span class="badge badge--live">live</span>{/if}
  {/snippet}
  {#snippet body(d: MusicData)}
    {@const track = d.now ?? d.recent[0]}
    {@const m = d.memory}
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

    {#if m}
      <div class="music__counts">
        <span><b>{m.today}</b> today</span>
        <span><b>{m.week}</b> this week</span>
        {#if m.streak > 1}<span><b>{m.streak}</b>-day streak</span>{/if}
      </div>
    {/if}

    <div class="card__bar">
      {#if m}
        <Switch label="Music view" options={["recent", "top"] as const} value={view} onchange={(v) => (view = v)} />
      {:else}
        <span class="label">recently played</span>
      {/if}
      {#if m && view === "top"}
        <Switch label="Range" options={["week", "month", "year"] as const} value={range} onchange={(v) => (range = v)} />
      {/if}
    </div>

    {#if m && view === "top"}
      {@const top = m.top[range]}
      {#if !top.artists.length}
        <p class="card__empty">Nothing played in this range yet.</p>
      {:else}
        <ul class="list music__top">
          {#each top.artists as a, i (a.name)}
            <li class="row">
              <span class="row__rank">{i + 1}</span>
              <span class="row__main row__title">{a.name}</span>
              <span class="row__end">{a.count} plays</span>
            </li>
          {/each}
        </ul>
        <p class="section label">top tracks</p>
        <ul class="list music__top">
          {#each top.tracks as t (t.song + t.artist)}
            <li class="row">
              {#if t.art}<img class="row__thumb" src={t.art} alt="" />{:else}<span class="row__thumb" aria-hidden="true"></span>{/if}
              <span class="row__main">
                <span class="row__title">{t.song}</span>
                <span class="row__sub">{t.artist}</span>
              </span>
              <span class="row__end">{t.count}×</span>
            </li>
          {/each}
        </ul>
      {/if}
    {:else}
      {@const recent = d.now ? d.recent : d.recent.slice(1)}
      <ul class="list music__recent">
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

    {#if m}
      <p class="memo">
        {m.backfilling ? "filling in the past year…" : `remembering since ${since(m.since)}`}
      </p>
    {/if}
  {/snippet}
</Card>

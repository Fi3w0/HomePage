<script lang="ts">
  import type { DiscordPresence } from "../../../shared/feeds.ts";
  import { duration } from "../lib/format.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
  const VERBS = ["playing", "streaming", "listening to", "watching", "", "competing in"];
  const STATUS = { online: "online", idle: "idle", dnd: "do not disturb", offline: "offline" };
</script>

<Card title="presence" meta="discord" {feed}>
  {#snippet body(d: DiscordPresence)}
    {@const activity = d.current_activities.find((a) => a.type !== 4)}
    {@const custom = d.current_activities.find((a) => a.type === 4)}
    <div class="presence">
      <span class="presence__avatar">
        <img src={d.avatar_url} alt="" />
        <span class="presence__dot" data-status={d.status}></span>
      </span>
      <div class="presence__who">
        <b class="presence__name">{d.display_name || d.username}</b>
        <span class="label" data-status={d.status}>{STATUS[d.status]}</span>
        {#if custom?.state}<span class="row__sub">{custom.state}</span>{/if}
      </div>
    </div>
    {#if activity}
      <div class="presence__now">
        <span class="label">{VERBS[activity.type] ?? ""}</span>
        <b class="row__title">{activity.name}</b>
        {#if activity.details}<span class="row__sub">{activity.details}</span>{/if}
        {#if activity.state}<span class="row__sub">{activity.state}</span>{/if}
      </div>
    {:else if d.spotify}
      <div class="presence__now">
        <span class="label">listening to</span>
        <b class="row__title">{d.spotify.song}</b>
        <span class="row__sub">{d.spotify.artist}</span>
      </div>
    {/if}
    {#if d.recent_activities.length}
      <p class="section label">recent activity</p>
      <ul class="list">
        {#each d.recent_activities as a, i (i)}
          <li class="row">
            <span class="row__lead">{duration(a.duration)}</span>
            <span class="row__main">
              <span class="row__title">{a.name}</span>
              <span class="row__sub">{a.label}</span>
            </span>
            <span class="row__end">{a.time_ago}</span>
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}
</Card>

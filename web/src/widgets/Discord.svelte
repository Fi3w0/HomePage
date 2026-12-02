<script lang="ts">
  import type { DiscordPresence } from "../../../shared/feeds.ts";
  import { ago, change, duration, hues } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import Switch from "./Switch.svelte";
  import type { WidgetProps } from "./types.ts";

  // Presence now, then what the server remembers: today as a timeline,
  // streaks, and the week's totals against last week (or the recent list).
  let { feed }: WidgetProps = $props();
  let view = $state<"week" | "recent">("week");

  const VERBS = ["playing", "streaming", "listening to", "watching", "", "competing in"];
  const STATUS = { online: "online", idle: "idle", dnd: "do not disturb", offline: "offline" };
  const DAY = 86_400_000;
  const pct = (ms: number) => `${Math.max(0, Math.min(100, (ms / DAY) * 100))}%`;
</script>

<Card title="presence" meta="discord" {feed}>
  {#snippet body(d: DiscordPresence)}
    {@const activity = d.current_activities.find((a) => a.type !== 4)}
    {@const custom = d.current_activities.find((a) => a.type === 4)}
    {@const m = d.memory}
    {@const hue = hues([
      ...(m?.week ?? []).map((t) => t.name),
      ...(m?.today ?? []).map((b) => b.name),
      ...(m?.streaks ?? []).map((s) => s.name),
    ])}
    <div class="presence">
      <span class="presence__avatar">
        <img src={d.avatar_url} alt="" />
        <span class="presence__dot" data-status={d.status}></span>
      </span>
      <div class="presence__who">
        <b class="presence__name">{d.display_name || d.username}</b>
        <span class="label" data-status={d.status}>
          {STATUS[d.status]}{#if m?.lastSeen} · seen {ago(m.lastSeen, now.minute)} ago{/if}
        </span>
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

    {#if m}
      {@const names = [...new Set(m.today.map((b) => b.name))]}
      <div class="day" aria-label="Today">
        <div class="day__strip">
          {#each m.today as b, i (i)}
            <span
              class="day__block"
              data-hue={hue.get(b.name)}
              style="left: {pct(b.from - m.dayStart)}; width: max(2px, {pct(b.to - b.from)})"
              title="{b.name} · {duration((b.to - b.from) / 60_000)}"
            ></span>
          {/each}
          <span class="day__now" style="left: {pct(now.minute - m.dayStart)}"></span>
        </div>
        <div class="day__ticks" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
        {#if names.length}
          <div class="day__legend">
            {#each names as n (n)}<span class="day__key" data-hue={hue.get(n)}><span class="hue-dot"></span>{n}</span>{/each}
          </div>
        {:else}
          <p class="memo">nothing yet today</p>
        {/if}
      </div>

      {#if m.streaks.length}
        <div class="streaks">
          {#each m.streaks as s (s.name)}
            <span class="badge" data-hue={hue.get(s.name)}><span class="hue-dot"></span>{s.name} · {s.days} days</span>
          {/each}
        </div>
      {/if}

      <div class="card__bar">
        <Switch label="Discord view" options={["week", "recent"] as const} value={view} onchange={(v) => (view = v)} />
        {#if view === "week"}<span class="memo">vs last week</span>{/if}
      </div>
    {:else if d.recent_activities.length}
      <p class="section label">recent activity</p>
    {/if}

    {#if m && view === "week"}
      {#if m.week.length}
        <ul class="list">
          {#each m.week as t (t.name)}
            {@const c = change(t.minutes, t.previous)}
            <li class="row" data-hue={hue.get(t.name)}>
              <span class="hue-dot"></span>
              <span class="row__main">
                <span class="row__title">{t.name}</span>
                <span class="row__sub">{t.kind}</span>
              </span>
              <span class="week__total">{duration(t.minutes)}</span>
              <span class="week__change" data-dir={c.startsWith("+") ? "up" : c.startsWith("−") ? "down" : "flat"}>{c}</span>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="memo">nothing this week yet</p>
      {/if}
    {:else if d.recent_activities.length}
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

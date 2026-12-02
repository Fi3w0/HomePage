<script lang="ts">
  import type { McStatus } from "../../../shared/feeds.ts";
  import { str } from "../../../shared/options.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { widget, feed }: WidgetProps = $props();
  const pct = (v: number, max: number) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
</script>

<Card title="minecraft" meta={str(widget.options, "host")} {feed}>
  {#snippet badges(d: McStatus)}
    <span class="badge" data-state={d.online ? "ok" : "off"}>{d.online ? "online" : "offline"}</span>
  {/snippet}
  {#snippet body(d: McStatus)}
    {#if d.online}
      <div class="mc">
        <div class="mc__players">
          <b class="mc__count">{d.players.online}<small>/{d.players.max}</small></b>
          <span class="label">players online</span>
        </div>
        <div class="mc__info">
          <span class="row__title">{d.description}</span>
          <span class="row__sub">{d.version.name} · {d.ping_ms} ms</span>
        </div>
      </div>
      <!-- The middle of the card: who is on the server right now. -->
      <div class="mc__people">
        <p class="section label">playing now</p>
        {#if d.players.sample?.length}
          <ul class="list list--dense mc__list">
            {#each d.players.sample as p (p.id)}
              <li class="row">
                <img class="mc__head" src="https://mc-heads.net/avatar/{encodeURIComponent(p.name)}/32" alt="" loading="lazy" />
                <span class="row__title">{p.name}</span>
              </li>
            {/each}
            {#if d.players.online > d.players.sample.length}
              <li class="row"><span class="row__sub">and {d.players.online - d.players.sample.length} more</span></li>
            {/if}
          </ul>
        {:else}
          <p class="mc__nobody">{d.players.online ? `${d.players.online} online` : "nobody online right now"}</p>
        {/if}
      </div>
      {#if d.cpu !== undefined || d.ram !== undefined}
        <div class="bars">
          {#if d.cpu !== undefined}
            <span class="label">cpu</span>
            <span class="bar"><span class="bar__fill" style="--fill: {pct(d.cpu, 100)}"></span></span>
            <span class="row__end">{Math.round(d.cpu)}%</span>
          {/if}
          {#if d.ram !== undefined}
            <span class="label">ram</span>
            <span class="bar"><span class="bar__fill" style="--fill: {pct(d.ram, d.ram_limit ?? d.ram)}"></span></span>
            <span class="row__end">{d.ram.toFixed(1)}{d.ram_limit ? ` / ${d.ram_limit}` : ""} g</span>
          {/if}
        </div>
      {/if}
    {:else}
      <div class="card__state">
        <span class="label">server offline</span>
        <p>{d.error}</p>
      </div>
    {/if}
  {/snippet}
</Card>

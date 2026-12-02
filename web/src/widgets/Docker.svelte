<script lang="ts">
  import type { DockerData } from "../../../shared/feeds.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
</script>

<Card title="containers" meta="docker" {feed}>
  {#snippet body(d: DockerData)}
    <div class="stats">
      <div class="stat"><b class="stat__value">{d.running}</b><span class="stat__label label">running</span></div>
      <div class="stat" data-dim={d.stopped === 0}>
        <b class="stat__value">{d.stopped}</b><span class="stat__label label">stopped</span>
      </div>
      {#if d.cpu !== undefined}
        <div class="stat"><b class="stat__value">{d.cpu.toFixed(1)}<small>%</small></b><span class="stat__label label">cpu</span></div>
      {/if}
      {#if d.ram !== undefined}
        <div class="stat"><b class="stat__value">{d.ram.toFixed(1)}<small>g</small></b><span class="stat__label label">ram</span></div>
      {/if}
    </div>
    <ul class="list list--dense">
      {#each d.containers as c (c.name)}
        <li class="row" data-up={c.up}>
          <span class="dot" data-state={c.up ? "ok" : "off"}></span>
          <span class="row__title row__title--mono">{c.name}</span>
          <span class="row__sub row__sub--end">{c.image}</span>
          <span class="row__end">{c.up ? c.uptime : "stopped"}</span>
        </li>
      {/each}
    </ul>
  {/snippet}
</Card>

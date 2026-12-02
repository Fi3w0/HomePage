<script lang="ts">
  import type { GithubActivity } from "../../../shared/feeds.ts";
  import { ago } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
  const repoName = (repo: string) => repo.split("/").pop() ?? repo;
</script>

<Card title="developer" meta="github" {feed}>
  {#snippet body(d: GithubActivity)}
    <div class="stats">
      <div class="stat"><b class="stat__value">{d.today}</b><span class="stat__label label">today</span></div>
      <div class="stat"><b class="stat__value">{d.week}</b><span class="stat__label label">7 days</span></div>
      <div class="stat"><b class="stat__value">{d.streak}</b><span class="stat__label label">streak</span></div>
    </div>
    <div class="heatmap" style="--weeks: {Math.ceil(d.heatmap.length / 7)}" aria-label="Contributions">
      {#each d.heatmap as level, i (i)}<span class="heatmap__day" data-level={level}></span>{/each}
    </div>
    {#if d.commits.length}
      <ul class="list">
        {#each d.commits as c (c.sha)}
          <li class="row">
            <a class="row__main" href={c.url} target="_blank" rel="noopener noreferrer">
              <span class="row__title">{c.message}</span>
              <span class="row__sub">{repoName(c.repo)} · {c.branch}</span>
            </a>
            {#if c.at}<span class="row__end">{ago(Date.parse(c.at), now.minute)}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}
</Card>

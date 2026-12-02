<script lang="ts" generics="T">
  import type { Snippet } from "svelte";
  import type { Feed } from "../../../shared/api.ts";
  import { ago } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";

  // The frame every data widget shares: a header (title, meta, badges) and a
  // body that only renders once data has arrived. Loading, errors and stale
  // data are handled here so each widget only draws its data.
  let {
    title,
    meta = "",
    feed,
    badges,
    body,
  }: {
    title: string;
    meta?: string;
    feed: Feed | undefined;
    badges?: Snippet<[T]>;
    body: Snippet<[T]>;
  } = $props();

  const data = $derived(feed?.status === "ok" ? (feed.data as T) : undefined);
  const ERROR_TITLES = { config: "needs setup", auth: "key rejected", upstream: "unreachable", unavailable: "unavailable" };
</script>

<div class="card" data-status={feed?.status ?? "loading"}>
  <header class="card__head">
    <h2 class="card__title label">{title}</h2>
    {#if meta}<span class="card__meta">{meta}</span>{/if}
    <span class="card__badges">
      {#if data !== undefined && badges}{@render badges(data)}{/if}
      {#if feed?.stale}
        <span class="badge badge--warn" title={feed.error?.message}>
          stale{feed.updatedAt ? ` · ${ago(feed.updatedAt, now.minute)}` : ""}
        </span>
      {/if}
    </span>
  </header>
  <div class="card__body">
    {#if data !== undefined}
      {@render body(data)}
    {:else if feed?.status === "error" && feed.error}
      <div class="card__state card__state--error">
        <span class="label">{ERROR_TITLES[feed.error.kind]}</span>
        <p>{feed.error.message}</p>
      </div>
    {:else}
      <div class="card__state card__state--loading" aria-busy="true">
        <span class="skeleton"></span><span class="skeleton"></span><span class="skeleton"></span>
      </div>
    {/if}
  </div>
</div>

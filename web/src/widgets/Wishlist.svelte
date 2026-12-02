<script lang="ts">
  import type { WishlistData } from "../../../shared/feeds.ts";
  import Card from "./Card.svelte";
  import type { WidgetProps } from "./types.ts";

  let { feed }: WidgetProps = $props();
</script>

<Card title="wishlist" meta="steam" {feed}>
  {#snippet badges(d: WishlistData)}
    {@const sales = d.items.filter((i) => i.discount).length}
    {#if sales}<span class="badge" data-state="ok">{sales} on sale</span>{/if}
  {/snippet}
  {#snippet body(d: WishlistData)}
    {#if !d.items.length}
      <p class="card__empty">Nothing on the wishlist matches.</p>
    {:else}
      <ul class="list list--fit">
        {#each d.items as item (item.appid)}
          <li class="row">
            <img class="row__cover" src={item.cover} alt="" />
            <a class="row__main" href={item.url} target="_blank" rel="noopener noreferrer">
              <span class="row__title">{item.name}</span>
              {#if item.unreleased}<span class="row__sub">coming soon</span>{/if}
            </a>
            {#if item.discount}<span class="badge" data-state="ok">-{item.discount}%</span>{/if}
            <span class="price">
              {#if item.priceOriginal}<s class="price__was">{item.priceOriginal}</s>{/if}
              <b>{item.price ?? "—"}</b>
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}
</Card>

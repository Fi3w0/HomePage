<script lang="ts">
  import { bool, str } from "../../../shared/options.ts";
  import BoardTabs from "../board/BoardTabs.svelte";
  import { getBoardNav } from "../lib/boards.ts";
  import { clockTime, dayPart, longDate } from "../lib/format.ts";
  import { now } from "../lib/now.svelte.ts";
  import type { WidgetProps } from "./types.ts";

  let { widget }: WidgetProps = $props();
  const o = $derived(widget.options);
  const nav = getBoardNav();

  const date = $derived(new Date(now.second));
  const boardName = $derived(nav?.boards.find((b) => b.id === nav.active)?.name ?? "");
</script>

<div class="clock">
  <div class="clock__left">
    <p class="clock__crumb label"><span class="clock__mark" aria-hidden="true"></span>fiw://home / {boardName}</p>
    {#if bool(o, "greeting", true)}
      <h1 class="clock__greeting">
        good <em>{dayPart(date.getHours())}</em>, <span class="clock__name">{str(o, "name", "fiw") || "fiw"}.</span>
      </h1>
    {/if}
    {#if str(o, "note")}<p class="clock__note">{str(o, "note")}</p>{/if}
  </div>
  <div class="clock__right">
    <BoardTabs />
    <div class="clock__face">
      <time class="clock__time" datetime={date.toISOString()}>
        {clockTime(date, { seconds: bool(o, "seconds", false), hour12: bool(o, "hour12", false) })}
      </time>
      {#if bool(o, "date", true)}<p class="clock__date label">{longDate(date)}</p>{/if}
    </div>
  </div>
</div>

<script lang="ts">
  import { onMount } from "svelte";
  import type { State } from "../../shared/api.ts";
  import { resolveFront } from "../../shared/fronts.ts";
  import Board from "./board/Board.svelte";
  import StatusBar from "./board/StatusBar.svelte";
  import { loadState } from "./lib/api.ts";
  import { boardFromPath, boardPath, setBoardNav } from "./lib/boards.ts";
  import { LiveFeeds } from "./lib/live.svelte.ts";
  import { now } from "./lib/now.svelte.ts";
  import { tokenAttrs, tokenStyle } from "./lib/tokens.ts";

  let app = $state<State | null>(null);
  let failure = $state("");
  let wanted = $state(boardFromPath(location.pathname));
  const live = new LiveFeeds();

  const board = $derived.by(() => {
    if (!app) return undefined;
    const s = app;
    return (
      s.boards.find((b) => b.id === wanted) ??
      s.boards.find((b) => b.id === s.settings.startBoard) ??
      s.boards[0]
    );
  });

  const front = $derived(app?.fronts.find((f) => f.id === app?.settings.activeFront) ?? app?.fronts[0]);
  const tokens = $derived(front ? { ...resolveFront(front), ...(board?.tokens ?? {}) } : {});

  // The front paints the whole page, so its tokens go on <html>.
  $effect(() => {
    const root = document.documentElement;
    root.setAttribute("style", tokenStyle(tokens));
    for (const [name, value] of Object.entries(tokenAttrs(tokens))) root.setAttribute(name, value);
    root.dataset.front = front?.base ?? "";
  });

  $effect(() => {
    if (app) document.title = board && app.boards.length > 1 ? `${app.settings.title} · ${board.name}` : app.settings.title;
  });

  async function refresh() {
    try {
      app = await loadState();
      failure = "";
    } catch (e) {
      failure = (e as Error).message;
      setTimeout(refresh, 5000);
    }
  }

  // One stream per shown board; a "changed" event reloads the state, which reconnects.
  $effect(() => {
    const id = board?.id;
    if (!id || !app) return;
    live.connect(id, refresh);
    return () => live.close();
  });

  setBoardNav({
    get boards() {
      return app?.boards ?? [];
    },
    get active() {
      return board?.id ?? "";
    },
    select(id: string) {
      if (id === board?.id) return;
      wanted = id;
      history.pushState(null, "", boardPath(id));
    },
  });

  onMount(() => {
    now.start();
    void refresh();
    const onPop = () => {
      wanted = boardFromPath(location.pathname);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  });
</script>

<div class="page">
  <div class="backdrop" aria-hidden="true"></div>
  {#if app && board}
    <Board {board} widgets={app.widgets.filter((w) => w.boardId === board.id)} feeds={live.feeds} columns={Number(tokens["grid.columns"] ?? 12)} />
    <StatusBar connection={live.connection} lastEvent={live.lastEvent} admin={app.admin} />
  {:else if failure}
    <p class="page__message">Can't reach the server: {failure}. Retrying…</p>
  {/if}
</div>

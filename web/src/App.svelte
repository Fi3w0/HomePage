<script lang="ts">
  import { onMount } from "svelte";
  import type { State } from "../../shared/api.ts";
  import { resolveFront } from "../../shared/fronts.ts";
  import Board from "./board/Board.svelte";
  import ImportV1 from "./board/ImportV1.svelte";
  import StatusBar from "./board/StatusBar.svelte";
  import { boardKey } from "./editor/keys.ts";
  import type { StateStore } from "./editor/session.svelte.ts";
  import { loadState } from "./lib/api.ts";
  import { boardFromPath, boardPath, setBoardNav } from "./lib/boards.ts";
  import { LiveFeeds } from "./lib/live.svelte.ts";
  import { now } from "./lib/now.svelte.ts";
  import { tokenAttrs, tokenStyle } from "./lib/tokens.ts";

  let app = $state<State | null>(null);
  let failure = $state("");
  let wanted = $state(boardFromPath(location.pathname));
  let editRequested = $state(new URLSearchParams(location.search).has("edit"));
  const editing = $derived(editRequested && !!app?.admin);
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

  // ?front=<id> shows the board in another front without changing the setting (theme editor preview).
  const previewFront = new URLSearchParams(location.search).get("front");
  const front = $derived(
    app?.fronts.find((f) => f.id === (previewFront ?? app?.settings.activeFront)) ??
      app?.fronts.find((f) => f.id === app?.settings.activeFront) ??
      app?.fronts[0],
  );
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

  // The layout editor changes the page's state directly and saves in the background.
  const store: StateStore = {
    get: () => app,
    set: (s) => {
      app = s;
    },
    reload: refresh,
  };

  function setEditing(on: boolean) {
    editRequested = on;
    const url = new URL(location.href);
    url.searchParams.delete("edit");
    const rest = url.search;
    history.replaceState(null, "", url.pathname + (on ? (rest ? `${rest}&edit` : "?edit") : rest));
  }

  function onKey(e: KeyboardEvent) {
    const key = boardKey(e);
    if (key === "settings") {
      e.preventDefault();
      location.assign("/settings");
    } else if (key === "edit" && app?.admin) {
      e.preventDefault();
      setEditing(!editing);
    }
  }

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
      history.pushState(null, "", boardPath(id) + location.search);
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

<svelte:window onkeydown={onKey} />

<div class="page">
  <div class="backdrop" aria-hidden="true"></div>
  {#if app && board}
    {#if app.admin}<ImportV1 widgets={app.widgets} onDone={refresh} />{/if}
    <Board
      {board}
      widgets={app.widgets.filter((w) => w.boardId === board.id)}
      feeds={live.feeds}
      columns={Number(tokens["grid.columns"] ?? 12)}
      {editing}
      {store}
      onDoneEditing={() => setEditing(false)}
    />
    <StatusBar
      connection={live.connection}
      lastEvent={live.lastEvent}
      admin={app.admin}
      {editing}
      onToggleEdit={() => setEditing(!editing)}
    />
  {:else if failure}
    <p class="page__message">Can't reach the server: {failure}. Retrying…</p>
  {/if}
</div>

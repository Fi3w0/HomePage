<script lang="ts">
  import { onMount } from "svelte";
  import type { ProviderInfo, State } from "../../../shared/api.ts";
  import { loadCatalog } from "../editor/api.ts";
  import { isTyping, undoKeys } from "../editor/keys.ts";
  import { EditSession } from "../editor/session.svelte.ts";
  import { loadState } from "../lib/api.ts";
  import { setSettings } from "./context.ts";
  import { HALL_BY_ID, PAGE_BY_ID, parseRoute } from "./pages.ts";
  import Account from "./pages/Account.svelte";
  import Boards from "./pages/Boards.svelte";
  import Colours from "./pages/Colours.svelte";
  import Effects from "./pages/Effects.svelte";
  import Identity from "./pages/Identity.svelte";
  import Layout from "./pages/Layout.svelte";
  import Overview from "./pages/Overview.svelte";
  import Privacy from "./pages/Privacy.svelte";
  import SearchLinks from "./pages/SearchLinks.svelte";
  import Themes from "./pages/Themes.svelte";
  import TypeShape from "./pages/TypeShape.svelte";
  import WidgetPage from "./pages/WidgetPage.svelte";
  import Widgets from "./pages/Widgets.svelte";
  import Sidebar from "./shell/Sidebar.svelte";
  import StatusBar from "./shell/StatusBar.svelte";

  let app = $state<State | null>(null);
  let providers = $state<ProviderInfo[]>([]);
  let failure = $state("");
  let route = $state(parseRoute(location.pathname));
  let sidebar = $state<Sidebar>();

  const PAGES = {
    overview: Overview,
    themes: Themes,
    colours: Colours,
    "type-shape": TypeShape,
    effects: Effects,
    boards: Boards,
    layout: Layout,
    widgets: Widgets,
    "search-links": SearchLinks,
    privacy: Privacy,
    identity: Identity,
    account: Account,
  } as const;

  async function reload() {
    try {
      const [s, catalog] = await Promise.all([loadState(), loadCatalog()]);
      if (!s.admin) {
        location.replace(`/login?next=${encodeURIComponent(location.pathname)}`);
        return;
      }
      app = s;
      providers = catalog.providers;
      failure = "";
    } catch (e) {
      failure = (e as Error).message;
    }
  }

  const session = new EditSession({
    get: () => app,
    set: (s) => {
      app = s;
    },
    reload,
  });

  function go(path: string) {
    const url = new URL(path, location.origin);
    if (url.pathname !== location.pathname || url.hash !== location.hash) history.pushState(null, "", url.pathname + url.hash);
    route = parseRoute(url.pathname);
    scrollToHash(url.hash);
  }

  function scrollToHash(hash: string) {
    requestAnimationFrame(() => {
      const target = hash ? document.getElementById(`row-${decodeURIComponent(hash.slice(1))}`) : null;
      if (target) {
        target.scrollIntoView({ block: "center" });
        target.classList.add("s-row--found");
        setTimeout(() => target.classList.remove("s-row--found"), 1600);
      } else document.querySelector(".s-main")?.scrollTo({ top: 0 });
    });
  }

  setSettings({
    get state() {
      return app as State;
    },
    session,
    get providers() {
      return providers;
    },
    go,
  });

  // Links inside the app navigate without reloading.
  function onClick(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest("a");
    const href = a?.getAttribute("href");
    if (!a || !href?.startsWith("/settings") || a.target) return;
    e.preventDefault();
    go(href);
  }

  function onKey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      sidebar?.focusSearch();
      return;
    }
    if (isTyping(e)) return;
    const undo = undoKeys(e);
    if (undo) {
      e.preventDefault();
      if (undo === "undo") session.undo();
      else session.redo();
    }
  }

  const info = $derived(PAGE_BY_ID.get(route.page === "widget" ? "widgets" : route.page));
  const pageTitle = $derived(
    route.page === "widget" ? (app?.widgets.find((w) => w.id === route.widget)?.type ?? "widget") : (info?.title.toLowerCase() ?? ""),
  );
  const name = $derived.by(() => {
    const clock = app?.widgets.find((w) => w.type === "clock");
    const n = clock?.options.name;
    return typeof n === "string" && n.trim() ? n.trim() : "admin";
  });

  $effect(() => {
    document.title = `settings · ${pageTitle}`;
  });

  onMount(() => {
    void reload().then(() => scrollToHash(location.hash));
    const onPop = () => {
      route = parseRoute(location.pathname);
      scrollToHash(location.hash);
    };
    // Changes made elsewhere (another tab, the board's layout editor) arrive on
    // a change stream; reload once things settle, never in the middle of a save.
    let soon: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      clearTimeout(soon);
      soon = setTimeout(() => (session.status === "saving" ? later() : void reload()), 400);
    };
    const changes = new EventSource("/api/changes");
    changes.addEventListener("changed", later);
    const onVisible = () => {
      if (document.visibilityState === "visible") later();
    };
    addEventListener("popstate", onPop);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      changes.close();
      clearTimeout(soon);
      removeEventListener("popstate", onPop);
      document.removeEventListener("visibilitychange", onVisible);
    };
  });
</script>

<svelte:window onkeydown={onKey} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="s-app" onclick={onClick}>
  <div class="backdrop" aria-hidden="true"></div>
  <header class="s-titlebar">
    <span>abyssal · settings — {pageTitle}</span>
    <span class="s-titlebar__spacer"></span>
    <a class="s-titlebar__back" href="/">← board</a>
  </header>
  {#if app}
    <div class="s-shell">
      <Sidebar bind:this={sidebar} active={info?.id ?? ""} hall={info ? (HALL_BY_ID.get(info.hall)?.id ?? "") : ""} {name} />
      <main class="s-main">
        <div class="s-main__inner">
          {#if route.page === "widget" && route.widget}
            {#key route.widget}<WidgetPage id={route.widget} />{/key}
          {:else}
            {@const Current = PAGES[route.page as keyof typeof PAGES] ?? Overview}
            <Current />
          {/if}
        </div>
      </main>
    </div>
    <StatusBar {session} />
  {:else if failure}
    <p class="s-message">Can't reach the server: {failure}. <button type="button" class="s-btn" onclick={reload}>Retry</button></p>
  {/if}
</div>

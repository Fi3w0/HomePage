# Development

HomePage is TypeScript end to end: a Bun server with Hono and SQLite, and a Svelte 5 web app built with Vite. Code that both sides use lives in `shared/`. To run it on your machine, see [Setup](setup.md#local-development).

## Layout

```
server/            Hono app
  main.ts          starts the server, the database and the memory timers
  app.ts           security headers, write guard, route order
  env.ts           every environment variable, read once
  routes/          state, live feeds, sign-in, editing, static files
  providers/       one file per data source, plus registry.ts and demo.ts
  live/            feed hub (shared fetching and caching) and change events
  db/              SQLite: migrations in index.ts, one repo per table
  auth/            Discord sign-in, sessions, write guard, rate limits
  memory/          music and Discord history, kept on timers
shared/            types and catalogs used by server and web
  widgets.ts       widget catalog: types, sizes, option schemas
  feeds.ts         data shape of every provider
  tokens.ts        every visual token
  fronts.ts        built-in fronts and palettes
  api.ts           state, board, widget and feed types for the API
web/src/           Svelte app
  board/           the board, tabs, status bar
  editor/          layout editor, undo history, saving
  widgets/         one component per widget type
  fronts/          skins: base styles and per-front overrides
  settings/        the settings app (always in the Abyssal look)
  lib/             formatting, live stream client, colours, search
scripts/           check, dev, screenshots, password hash, icons
```

## How data gets to a widget

1. A page opens `GET /api/live?board=<id>`, a server-sent events stream. The server answers with `ready`, then a `feed` event per widget whenever its data changes, a `changed` event when the board is edited, and a `ping` every so often.
2. For each widget on the board, the stream subscribes to the **feed hub** (`server/live/feeds.ts`) with the widget's provider and options.
3. The hub keeps one entry per provider and options pair. Every widget and every open page that shows the same thing shares it. An entry fetches only while someone listens, refreshes after the provider's `ttlMs`, and is dropped after 10 minutes without listeners. A fetch times out after 12 seconds. When a fetch fails, the last good data stays on screen, marked stale, and the hub retries after a minute.
4. Private widgets are left out for visitors before anything is subscribed, in `routes/state.ts` and `routes/live.ts`.

`GET /api/changes` is a second stream for open settings tabs. It only says that something changed, so they reload.

## Providers

A provider fetches one kind of data. The interface is in `server/providers/types.ts`:

```ts
interface Provider<D> {
  id: string;
  ttlMs: number;                       // how long a result stays fresh
  requires(env: Env): string[];        // env vars it still needs
  fetch(options: WidgetOptions, ctx: ProviderContext): Promise<D>;
}
```

- `ctx` carries the environment, an abort signal, a `fetch` function (tests pass a fake) and the server's memory.
- If `requires` returns names, the hub doesn't call `fetch` and the widget shows "Server is missing ..." instead.
- Throw `ProviderError` with a kind (`config`, `auth`, `upstream`, `unavailable`) to tell the widget what went wrong. `getJson` in the same file turns HTTP errors into the right kind.
- Option helpers (`str`, `num`, `bool`, `strings`) read widget options with defaults.

Every provider is listed in `server/providers/registry.ts`. `server/providers/demo.ts` holds a fixture for each one: with `DEMO=1`, the hub swaps every provider for its fixture, so the whole board works without keys or network.

## Adding a widget

1. **Catalog.** Add an entry to `WIDGET_TYPES` in `shared/widgets.ts`: type, label, provider id, default and minimum size, and the option schema. The server validates stored options with this schema and the settings app builds the widget's form from it, so never write a settings form by hand.
2. **Data type.** If it shows live data, describe the data in `shared/feeds.ts` and add it to `FeedData` under the provider id.
3. **Provider.** Write `server/providers/<name>.ts` (one file per data source; split parsers into a folder if there are several sources, as `freegames/` does). Register it in `registry.ts`.
4. **Demo fixture.** Add sample data to `FIXTURES` in `demo.ts`. Type checking fails until you do, and the demo test checks every provider answers.
5. **Component.** Add `web/src/widgets/<Name>.svelte` and list it in `web/src/widgets/index.ts`. Wrap the content in `Card.svelte`: it draws the header and handles loading, errors and stale data, so the component only draws its data.
6. **Styles.** Put them in `web/src/fronts/base/widgets/` and import the file from `web/src/fronts/base/index.css` if it's new. Use token variables only (`var(--accent)`, `var(--fs-sm)`, `var(--step)` and so on), never fixed colours or sizes, so every front and theme applies.
7. **Tests.** Test the parsing with trimmed real responses and a fake `ctx.fetch`. See `server/providers/freegames.test.ts`.

A test also checks that every catalog type has a component.

## Storage

`bun:sqlite`, one file at `<DATA_DIR>/home.db`. `server/db/index.ts` holds the migrations; each runs once, in order, and `PRAGMA user_version` records how far a database got. To change the schema, append a migration; never edit an old one.

Tables are reached through small repos: `boards.ts`, `widgets.ts`, `fronts.ts`, `settings.ts`. `seed.ts` creates the default board on an empty database. The memory has its own tables (`listens`, `activity_sessions`, `memory_meta`).

## Sign-in and writes

Reads are open. Every write under `/api`, except signing in and out, needs a signed-in admin and a same-origin request (or one from `ALLOWED_ORIGINS`), checked in `app.ts`. Sessions are stored in SQLite and last 30 days.

## Checks and tests

```sh
scripts/check
```

Runs, in order: Biome (format and lint), `tsc`, `svelte-check`, `bun test`, the web build, the server build and the extension build. It exits with code 2 on the first failure. Run it before every commit. GitHub Actions runs it too, on every push to main and every pull request (`.github/workflows/check.yml`).

Tests are `*.test.ts` files next to the code they test, run with `bun test`. Bun can't load `.svelte` files, so test logic in plain `.ts` modules (`web/src/lib/`, `web/src/editor/`) and keep components thin.

## Screenshots

```sh
bun scripts/shot.ts <url> <out.png> [width] [height]
```

Takes a screenshot with headless Chrome once the page and its images have loaded. Point it at a server running with `DEMO=1` so no real data ends up in an image. `SHOT_PASSWORD` signs in first (use a throwaway local password, set through `HOME_ADMIN_PASSWORD_HASH`). `CHROME` overrides the browser path.

## Icons

`scripts/icons.sh` builds `favicon.ico`, `apple-touch-icon.png` and the extension's icons from `web/public/favicon.svg`. It needs `rsvg-convert` and ImageMagick.

## Browser extension

`extension/` holds the companion extension: `bun extension/build.ts` writes the Chrome and Firefox builds to `extension/dist/`. [Browser extension](extension.md) covers installing it and how its parts talk to each other.

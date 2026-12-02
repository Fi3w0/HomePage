<div align="center">

<img src="docs/media/readme/header.svg" width="960" alt="HomePage: your new tab, homelabbed">

### A self-hosted new tab page with live widgets for your homelab.

[![License](https://img.shields.io/badge/license-CC%20BY--NC--SA%204.0-5c5c59?style=flat-square)](LICENSE)
![Status](https://img.shields.io/badge/status-live-4ade80?style=flat-square)
![Stack](https://img.shields.io/badge/built%20with-Bun%20%2B%20Svelte%205-9a9a96?style=flat-square)
[![Stars](https://img.shields.io/github/stars/Fi3w0/HomePage?style=flat-square&logo=github&label=stars&color=ededeb)](https://github.com/Fi3w0/HomePage/stargazers)

[**Setup**](docs/setup.md) · [**Configuration**](docs/configuration.md) · [**Widgets**](docs/widgets.md) · [**Themes**](docs/themes.md) · [**Extension**](docs/extension.md) · [**Development**](docs/development.md)

</div>

HomePage replaces your browser's new tab with a board of live cards: your GitHub activity, the song you're playing, who's streaming, what's free to keep on Steam, and how your containers are doing. You run it on your own server with Docker. You arrange it on the page itself, restyle it down to the font, and decide which cards visitors get to see.

<img src="docs/media/board-abyssal.webp" width="100%" alt="The board in the Abyssal front: greeting and clock, search, quicklinks, GitHub, music, Minecraft and Twitch cards">

<p align="center"><sub>The Abyssal front, filled with demo data (<code>DEMO=1</code>).</sub></p>

## Three things it does

<table>
<tr>
<th width="33%">Live widgets</th>
<th width="33%">Edit in place</th>
<th width="33%">Your look</th>
</tr>
<tr>
<td><img src="docs/media/readme/widgets.svg" width="100%" alt="Cards for GitHub activity, music and a live stream"></td>
<td><img src="docs/media/readme/editor.svg" width="100%" alt="A card being dragged across the board's grid in the layout editor"></td>
<td><img src="docs/media/readme/fronts.svg" width="100%" alt="The four built-in fronts side by side"></td>
</tr>
<tr>
<td valign="top"><b>One live connection per board.</b> The server fetches GitHub, ListenBrainz, Twitch, Steam, Docker and more on its own timers and streams each change to the page.</td>
<td valign="top"><b>Press E on the board.</b> Drag cards, pull a corner to resize. Hide or remove one and the board re-tiles like a tiling window manager, with no holes left behind.</td>
<td valign="top"><b>Four fronts, every token editable.</b> Abyssal, Night console, Lumen and Ambient glass, plus your own themes, palettes and background effects.</td>
</tr>
</table>

## What you get

<table>
<tr>
<td width="50%" valign="top">

**Widgets for what you use**<br>
GitHub, music, Discord presence, Twitch, Steam shelf and wishlist, free games (Steam, Epic, GOG), Minecraft, Docker, news and Hacker News, plus clock, search, quicklinks and notes. [All widgets](docs/widgets.md)

</td>
<td width="50%" valign="top">

**A server that remembers**<br>
It records listens and Discord sessions even while no page is open: listening streaks, top artists and tracks, hours per game this week against last week.

</td>
</tr>
<tr>
<td valign="top">

**A real settings app**<br>
`/settings` has search, a form for every widget generated from its schema, a live preview beside each form, and undo and redo for every change.

</td>
<td valign="top">

**Private where you want it**<br>
Mark any card private and visitors never receive it: the server leaves it out of their data, and the board closes the gap.

</td>
</tr>
<tr>
<td valign="top">

**Sign in with Discord**<br>
Only the Discord IDs you list become admin. A recovery password works while its hash is set.

</td>
<td valign="top">

**Small and self-contained**<br>
One container: Bun, Hono and SQLite on the server, Svelte 5 on the page. `DEMO=1` fills every card with sample data, so you can try it without a single key.

</td>
</tr>
<tr>
<td valign="top">

**Your real new tab**<br>
A companion extension for Chrome-based browsers and Firefox makes HomePage the new tab, opened or embedded, and fills the search box with history, top sites and the engine's suggestions. [Get it for Firefox](https://github.com/Fi3w0/HomePage/releases/latest/download/homepage-firefox.xpi) · [Chrome](https://github.com/Fi3w0/HomePage/releases/latest/download/homepage-chrome.zip) · [Setup](docs/extension.md)

</td>
<td valign="top">

**No domain needed**<br>
It runs on `localhost`, a LAN IP or a public IP as well as behind a domain, and the extension takes any of them.

</td>
</tr>
</table>

<details>
<summary><b>More screenshots</b></summary>

<br>

| Ambient glass front | Fronts and themes in settings |
| --- | --- |
| ![The board in the Ambient glass front, with an aurora background and glass cards](docs/media/board-ambient.webp) | ![The settings app's fronts and themes page with a live preview](docs/media/settings-themes.webp) |

| A widget's settings | Not found |
| --- | --- |
| ![The music widget's settings page: options, visibility, data status and a live preview](docs/media/settings-widget.webp) | ![The 404 page in the Abyssal look](docs/media/not-found.webp) |

</details>

## Quick start

```bash
git clone https://github.com/Fi3w0/HomePage
cd HomePage
cp .env.example .env   # fill in the keys for the widgets you want
docker compose up -d --build
```

Then open the page, sign in at `/login` and set things up in `/settings`. [Setup](docs/setup.md) covers the reverse proxy, Discord sign-in, updates and backups. [Configuration](docs/configuration.md) lists every key.

To work on it locally:

```bash
bun install
DEMO=1 bun run dev     # server and Vite together, sample data in every card
scripts/check          # format, lint, types, tests and both builds
```

## Docs

| Page | Covers |
| --- | --- |
| [Setup](docs/setup.md) | Docker Compose, reverse proxy, first sign-in, updating, backups |
| [Configuration](docs/configuration.md) | Every environment variable, privacy, allowed origins |
| [Widgets](docs/widgets.md) | Each widget: what it shows, where the data comes from, its options |
| [Themes](docs/themes.md) | Fronts, palettes, tokens, background effects, theme files |
| [Extension](docs/extension.md) | The companion extension: new tab, search suggestions, install and setup |
| [Development](docs/development.md) | Code layout, adding a widget, providers, tests |

## Stack

| Layer | Tech |
| --- | --- |
| Server | [Bun](https://bun.sh), [Hono](https://hono.dev), SQLite |
| Web | [Svelte 5](https://svelte.dev), Vite |
| Live data | Server-sent events, one stream per board |
| Deploy | Docker Compose, any reverse proxy (Traefik labels included) |

```
├── compose.yml       Docker Compose with Traefik labels
├── Dockerfile        builds the web app, runs the Bun server
├── .env.example      every setting, documented
├── server/           Hono app: routes, auth, SQLite, live feeds
│   ├── providers/    one file per data source
│   └── memory/       Discord and music history
├── shared/           widget catalog, theme tokens, tiling (server and web share these)
├── extension/        companion browser extension: new tab and search suggestions
├── web/src/
│   ├── board/        the dashboard
│   ├── widgets/      one component per widget
│   ├── fronts/       the looks
│   ├── editor/       layout editor, undo and redo
│   └── settings/     the settings app and theme editor
├── scripts/          check gate, screenshots, icons, README artwork
└── docs/             these docs, screenshots and artwork
```

The README artwork comes from code: `bun scripts/readme-art.ts` redraws it.

## License

[CC BY-NC-SA 4.0](LICENSE): you may share and adapt this project for non-commercial purposes, as long as you give appropriate credit, link to the original repository, and share your changes under the same license.

Made by [Fi3w0](https://github.com/Fi3w0).

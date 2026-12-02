<p align="center">
  <img src="https://img.shields.io/badge/status-live-22c55e?style=flat-square" alt="status">
  <img src="https://img.shields.io/badge/stack-bun%20%2B%20svelte-f9a8d4?style=flat-square" alt="bun + svelte">
  <img src="https://img.shields.io/badge/front-abyssal-a78bfa?style=flat-square" alt="abyssal">
</p>

<h1 align="center">🏠 fiw's HomePage</h1>
<h3 align="center"><em>your new tab, but homelabbed.</em></h3>

<p align="center">
  A live, self-hosted dashboard that replaces your browser's new tab page:<br>
  real-time widgets for your homelab, in a look you can reshape.
</p>

<p align="center">
  Running behind Traefik at <strong>home.fiwlabs.dev</strong>.
</p>

---

## ✨ Features

### Live widgets
| Widget | Source | Refresh |
|--------|--------|---------|
| **Music** | ListenBrainz (listens are public, no key) | 30s |
| **Discord** | presence bot | 60s |
| **GitHub** | GraphQL + REST | 5m |
| **Twitch** | Helix API | 90s |
| **Steam** | recently played, wishlist | 15m |
| **Minecraft** | server ping + container stats | 30s |
| **Docker** | Docker socket | 30s |
| **News** | RSS and Hacker News | 15m |

Everything streams to the page over one live connection per board.

### Memory
The server remembers on its own, whether or not the page is open:
- **Music**: listens today and this week, a listening streak, top artists and tracks for the week, month or year.
- **Discord**: today as a timeline, hours per game or app this week against last week, streaks, and when you were last online.

### Editing
- **Settings app** at `/settings`, always in the Abyssal look: boards, widgets, privacy, search and quicklinks, identity, sign-in.
- **Layout editor** on the board itself (press `E`): drag to move, pull the corner to resize. Hidden or deleted widgets leave no holes; the board re-tiles like a tiling window manager.
- **Themes**: four fronts (Abyssal, Night console, Lumen, Ambient glass) and your own themes, with a colour picker, palette generator, contrast fixes, and Abyssal Shell theme import and export.
- **Privacy**: any widget can be private. Visitors never learn it exists.
- Changes save at once, and you can undo any of them.

### Sign-in
Sign in with Discord; only the Discord IDs you list become admin. A password works as a recovery login while its hash is set.

---

## 🏗 Stack

| Layer | Tech |
|-------|------|
| Server | [Bun](https://bun.sh) + [Hono](https://hono.dev), SQLite |
| Web | [Svelte 5](https://svelte.dev) + Vite |
| Proxy | Traefik with automatic TLS |
| Containers | Docker Compose |

---

## 🚀 Getting started

```bash
git clone https://github.com/Fi3w0/HomePage
cd HomePage
cp .env.example .env   # fill it in; it documents each key
docker compose up -d --build
```

For development: `bun install`, then `bun run dev` (server and Vite together). `DEMO=1` fills every widget with sample data, so no keys are needed. `scripts/check` runs formatting, lint, types, tests and both builds.

---

## 📁 Project structure

```
├── compose.yml       # Docker Compose + Traefik labels
├── Dockerfile        # build the web app, run the Bun server
├── .env.example      # every setting, documented
├── server/           # Hono app: routes, auth, SQLite, live feeds
│   ├── providers/    # one file per data source
│   └── memory/       # Discord and music history
├── shared/           # widget catalog, theme tokens, tiling: server and web share these
└── web/src/
    ├── board/        # the dashboard
    ├── widgets/      # one component per widget
    ├── fronts/       # the looks
    ├── editor/       # layout editor, undo and redo
    └── settings/     # the settings app and theme editor
```

---

## 📜 License

**CC BY-NC-SA 4.0**: you are free to share and adapt this project for non-commercial purposes, as long as you give appropriate credit, link to the original repository, and share your changes under the same license.

See [Creative Commons BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) for details.

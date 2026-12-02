# Configuration

HomePage has two layers of configuration:

- **The `.env` file** holds secrets (API keys, sign-in) and server settings. Copy `.env.example` to start. Restart the container after a change.
- **The settings app** at `/settings` holds everything else: boards, widgets and their options, themes, privacy. Changes apply at once and can be undone.

Some values exist in both. In that case the `.env` value is only a fallback: a widget option you set in the settings app wins, and an empty option uses the `.env` value. The settings app marks these options with "empty uses the server default". This way one server can show several GitHub users or ListenBrainz accounts on different widgets.

Keys stay on the server. The browser never receives them.

## Runtime

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `3000` | Port the server listens on. |
| `TZ` | system | Time zone. It decides when "today" starts for the music and Discord memory. `.env.example` sets `Europe/Madrid`; change it to yours. |
| `DATA_DIR` | `data` | Folder for the SQLite database (`home.db`). The Docker image sets `/app/data`. |
| `WEB_DIR` | `web/dist` | Folder with the built web app. The Docker image sets it; you won't need it. |
| `DEMO` | off | `1` makes every widget show sample data instead of real feeds. Development and screenshots only. |
| `ALLOWED_ORIGINS` | empty | Extra origins allowed to save changes, comma-separated, like `https://home.example.com`. Saving always works from the page's own host, so most setups leave this empty. |
| `HOME_EMBED_ORIGINS` | empty | Extension pages allowed to show the board in a frame, comma-separated: `chrome-extension://<id>` or `moz-extension://<uuid>`. Only for the [browser extension](extension.md)'s embed mode. Anything that isn't an extension origin is ignored. |

## Admin sign-in

Visitors can view the board. Editing needs an admin sign-in. Steps are in [Setup](setup.md#first-sign-in).

| Variable | Required | What it does |
| --- | --- | --- |
| `HOME_DISCORD_CLIENT_ID` | for Discord sign-in | Your Discord application's client ID. |
| `HOME_DISCORD_CLIENT_SECRET` | for Discord sign-in | Its client secret. |
| `HOME_ADMIN_DISCORD_IDS` | for Discord sign-in | Discord user IDs that become admin, comma-separated. Anyone else is refused. |
| `HOME_DISCORD_BASE` | no | Where Discord lives. Tests point it at a fake; leave it empty. |
| `HOME_ADMIN_PASSWORD_HASH` | no | Hash of a recovery password, made with `bun run hash-password`. Empty turns password sign-in off. |

Discord sign-in is on once the client ID, secret and at least one admin ID are set. With neither Discord nor a password, nobody can sign in and the board can't be edited.

## Docker

| Variable | Default | Used by |
| --- | --- | --- |
| `DOCKER_SOCKET` | `/var/run/docker.sock` | Docker widget, and the CPU and RAM bars of the Minecraft widget. Mount the socket read-only. |

## Data sources

| Variable | Required | Used by | Notes |
| --- | --- | --- | --- |
| `GITHUB_TOKEN` | yes, for GitHub | GitHub | A personal access token. It reads the contribution calendar (GraphQL) and recent commits. |
| `GITHUB_USER` | fallback | GitHub | Used when the widget's User option is empty. |
| `LISTENBRAINZ_USER` | fallback | Music, music memory | ListenBrainz listens are public, so no key is needed. |
| `STEAM_API_KEY` | yes, for Steam | Steam, Wishlist | From [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey). |
| `STEAM_ID` | yes, for Steam | Steam, Wishlist | Your 64-bit Steam ID. Game details must be public on your profile. |
| `TWITCH_CLIENT_ID` | yes, for Twitch | Twitch | From a Twitch application at [dev.twitch.tv/console](https://dev.twitch.tv/console). |
| `TWITCH_CLIENT_SECRET` | yes, for Twitch | Twitch | Its secret. The server gets an app token on its own. |
| `TWITCH_CHANNELS` | fallback | Twitch | Channel logins, comma-separated, used when the widget's Channels list is empty. |
| `MC_HOST` | fallback | Minecraft | Server host name, used when the widget's Host option is empty. |
| `MC_PORT` | `25565` | Minecraft | Server port fallback. |
| `DISCORD_PRESENCE_URL` | yes, for Discord | Discord, music now playing, Discord memory | Address of the presence bot, for example `http://discord-presence:3001/presence`. |
| `DISCORD_USER_ID` | fallback | Discord, music now playing, Discord memory | The Discord user to follow. |

The Free games, News and Note widgets need nothing in `.env`.

### The Discord presence bot

Discord doesn't let a website read your status, so the Discord widget asks a small separate bot that shares a server with you. It is not part of this repository. HomePage calls `GET <DISCORD_PRESENCE_URL>/<user id>` and expects JSON with these fields:

- `username`, `display_name`, `avatar_url`
- `status`: `online`, `idle`, `dnd` or `offline`
- `current_activities`: what you're doing now
- `spotify`: `{ song, artist, album, album_art_url }` while Discord shows you listening, or null
- `last_activity` and `recent_activities`: past sessions

The exact types are `DiscordPresence` and `DiscordActivity` in `shared/feeds.ts`.

The music widget can use the same bot for "now playing": see [Widgets](widgets.md#music).

## Memory

The server keeps some history on its own, whether or not the page is open:

- **Music**: new listens every minute for `LISTENBRAINZ_USER` and every user set on a music widget, plus a one-time fill of the past year. Listens are kept for 400 days.
- **Discord**: a presence sample every 30 seconds for `DISCORD_USER_ID`. Sessions are kept for 60 days.

The memory is off with `DEMO=1`. It feeds the streaks, the "today" and "this week" counts, and the top lists. It lives in `data/home.db`.

## Privacy

Each widget can be private (Settings, Privacy, or the Visibility switch on the widget's page). Docker and Discord widgets start private.

A private widget is never sent to visitors. They don't get its data, its options or even its type, and the board re-tiles so no gap shows where it was. Only a signed-in admin sees it.

Keys in `.env` are never sent to anyone, admin included.

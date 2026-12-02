# Widgets

Every widget is set up from its own page in the settings app (Settings, Widgets, then the widget). The forms there are generated from the widget catalog in `shared/widgets.ts`, so this page and the settings app always list the same options.

Widgets with live data get it from the server over one live connection per board. The server fetches each source once, however many pages or widgets show it, and only while someone is watching. "Refresh" below is how long a result stays fresh before the server fetches it again.

If a widget's keys are missing, it says which ones instead of showing data. Keys go in `.env`: see [Configuration](configuration.md).

| Widget | Data from | Refresh | Needs in `.env` |
| --- | --- | --- | --- |
| [Greeting and clock](#greeting-and-clock) | the browser | live | nothing |
| [Search](#search) | the browser | n/a | nothing |
| [Quicklinks](#quicklinks) | the settings | n/a | nothing |
| [GitHub](#github) | GitHub GraphQL and REST | 5 min | `GITHUB_TOKEN` |
| [Music](#music) | ListenBrainz, Discord presence bot | 30 s | nothing (a user name) |
| [Discord presence](#discord-presence) | Discord presence bot | 60 s | `DISCORD_PRESENCE_URL` |
| [Docker](#docker) | Docker socket | 30 s | the socket mount |
| [Minecraft server](#minecraft-server) | server ping, Docker socket | 20 s | nothing (a host) |
| [Twitch](#twitch) | Twitch Helix API | 60 s | `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` |
| [Steam recently played](#steam-recently-played) | Steam Web API, Steam store | 15 min | `STEAM_API_KEY`, `STEAM_ID` |
| [Steam wishlist](#steam-wishlist) | Steam Web API, Steam store | 30 min | `STEAM_API_KEY`, `STEAM_ID` |
| [Free games](#free-games) | Steam, Epic and GOG stores | 30 min | nothing |
| [News](#news) | RSS and Atom feeds, Hacker News | 15 min | nothing |
| [Note](#note) | the settings | n/a | nothing |

Docker and Discord presence start private. Any widget can be made private: see [Privacy](configuration.md#privacy).

## Greeting and clock

A greeting that follows the time of day, your name, the time and the date. With more than one board, the board tabs sit beside the clock.

| Option | Default | Notes |
| --- | --- | --- |
| Name | `fiw` | |
| Note | empty | one line under the greeting |
| Show greeting | on | |
| Show seconds | off | |
| 12-hour clock | off | |
| Show date | on | |

## Search

A search box. It sends a query to your search engine, opens anything that looks like an address, and understands short "bangs": `yt cats` or `!yt cats` searches YouTube. `/` or Ctrl+K (Cmd+K on a Mac) focuses it from anywhere on the page.

With the [browser extension](extension.md) installed, the menu also suggests from the search engine, your browser history and your top sites, and arrow keys and Enter pick from it.

| Option | Default | Notes |
| --- | --- | --- |
| Search provider | DuckDuckGo | DuckDuckGo, Brave Search, Startpage or Google |
| Bangs | on | g, yt, gh, w, r, map, npm, so, mdn |
| Remember searches | off | stored in this browser only; the extension's "Past searches" turns it on too |
| Placeholder | `Search or enter an address` | |

## Quicklinks

A row of links, each with its own colour.

| Option | Default | Notes |
| --- | --- | --- |
| Links | github, youtube, reddit, mail, claude, twitch, hn | up to 40, each with a label, address and colour |
| Open in a new tab | off | |

## GitHub

Contributions today, in the last 7 days and your streak, a contribution heatmap, and your latest commits. Commits come from the repositories GitHub counts in your contribution calendar, newest first, up to three per repository. That includes work merged through pull requests.

Refresh: 5 min. Needs `GITHUB_TOKEN`.

| Option | Default | Range | Notes |
| --- | --- | --- | --- |
| User | empty | | empty uses `GITHUB_USER` |
| Heatmap weeks | 14 | 4 to 53 | |
| Recent commits | 6 | 0 to 15 | |

## Music

What you're listening to now, your recent tracks, and what the server remembers: listens today and this week, a listening streak, and top artists and tracks for a week, month or year.

Data: [ListenBrainz](https://listenbrainz.org). Listens are public, so no key is needed, only a user name. Refresh: 30 s.

"Now playing" can also come from Discord: when Discord shows you listening to Spotify, the presence bot reports the song within seconds. That works with a free Spotify account. ListenBrainz's own Spotify import can run up to an hour behind and never reports what's playing right now, so Discord is tried first and ListenBrainz is the fallback. This uses `DISCORD_PRESENCE_URL` and `DISCORD_USER_ID`, and needs Spotify linked in Discord's Connections.

| Option | Default | Range | Notes |
| --- | --- | --- | --- |
| ListenBrainz user | empty | | empty uses `LISTENBRAINZ_USER` |
| Recent tracks | 12 | 0 to 25 | |
| Now playing from Discord | on | | live from Discord's Spotify status, falls back to ListenBrainz |

## Discord presence

Your Discord status and current activity, then what the server remembers: today as a timeline, streaks, and this week's hours per game or app against last week.

Data: a separate presence bot (see [Configuration](configuration.md#the-discord-presence-bot)). Refresh: 60 s. Needs `DISCORD_PRESENCE_URL`. Private by default.

| Option | Default | Range | Notes |
| --- | --- | --- | --- |
| User ID | empty | | empty uses `DISCORD_USER_ID` |
| History rows | 4 | 0 to 12 | |

The memory only follows `DISCORD_USER_ID`, so a widget set to another user shows presence without history.

## Docker

Running and stopped containers, with total CPU and RAM.

Data: the Docker socket (`DOCKER_SOCKET`, mounted read-only). Refresh: 30 s. Private by default.

| Option | Default | Notes |
| --- | --- | --- |
| CPU and RAM totals | on | |
| Show stopped containers | on | |
| Hidden containers | empty | container names to leave out |

## Minecraft server

Whether the server is up, players online out of the maximum, who's playing (with their heads), the version, the message of the day and the ping. If the server runs in a Docker container that HomePage can see, it adds CPU and RAM bars.

Data: a Minecraft server list ping, plus the Docker socket for the bars. Refresh: 20 s.

| Option | Default | Range | Notes |
| --- | --- | --- | --- |
| Host | empty | | empty uses `MC_HOST` |
| Port | 25565 | 1 to 65535 | |
| Docker container | empty | | for the CPU and RAM bars; empty uses the host name |

## Twitch

Channels that are live, as preview tiles with viewers and uptime, then the offline ones with their last title and category.

Data: Twitch Helix API with an app token. Refresh: 60 s. Needs `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET`.

| Option | Default | Notes |
| --- | --- | --- |
| Channels | empty | up to 100 logins; empty uses `TWITCH_CHANNELS` |
| Show offline channels | on | |

## Steam recently played

The game you played most in the last two weeks (or, failing that, the last one you played) as a banner with its hours, then your other recent games with recent and total playtime. A switch adds the last achievement you unlocked in the top game.

Data: Steam Web API (your owned games), and the Steam store for cover art and content flags. Refresh: 15 min. Needs `STEAM_API_KEY` and `STEAM_ID`, and game details set to public on your Steam profile.

| Option | Default | Range | Notes |
| --- | --- | --- | --- |
| Games | 10 | 1 to 25 | |
| Last achievement | on | | |
| Hide adult-only games | on | | skips games the Steam store marks as adult-only; the next game takes their place |

## Steam wishlist

Your wishlist in priority order, with prices and discounts.

Data: Steam Web API (the wishlist) and the Steam store (prices in US dollars). Refresh: 30 min. Needs `STEAM_API_KEY` and `STEAM_ID`.

| Option | Default | Range | Notes |
| --- | --- | --- | --- |
| Games | 10 | 1 to 15 | |
| Only discounted | off | | |

## Free games

Games that are free to keep right now, with their usual price and how long the offer lasts, plus games a store has announced for later.

Data, each from the store itself:

- **Steam**: games 100% off, from the store search. Steam doesn't say when these end.
- **Epic Games**: the weekly free games, current and next, with start and end times.
- **GOG**: games discounted to free in the GOG catalog.

Refresh: 30 min. No keys. If one store doesn't answer, the others still show.

| Option | Default | Notes |
| --- | --- | --- |
| Steam | on | games 100% off on Steam, free to keep |
| Epic Games | on | Epic's weekly free games |
| GOG | on | games discounted to free on GOG |
| Show what's next | on | free games a store has announced for later (Epic does) |

## News

Headlines from your feeds and Hacker News, newest first, without duplicates.

Data: any RSS or Atom feed, and the Hacker News top stories. Refresh: 15 min.

| Option | Default | Range | Notes |
| --- | --- | --- | --- |
| Title | `tech` | | the card's title |
| RSS feeds | Ars Technica, The Verge | | up to 30 feed addresses |
| Hacker News top stories | on | | |
| Items | 8 | 1 to 20 | |

The default board has a second News widget titled "games" with gaming feeds.

## Note

Plain text you write yourself, up to 4000 characters. Line breaks are kept.

| Option | Default |
| --- | --- |
| Text | empty |

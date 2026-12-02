# Setup

HomePage runs as one Docker container: a Bun server that serves the web app, the API and the live feeds, with its data in a SQLite file. This page covers running it, putting it behind a reverse proxy, the first sign-in, updates and backups. For what each setting means, see [Configuration](configuration.md).

## Requirements

- Docker with Docker Compose.
- A domain and a reverse proxy with TLS if you want it on the internet. The included `compose.yml` uses Traefik.
- API keys only for the widgets that need them. Every widget lists its keys in [Widgets](widgets.md).

## Run it

```sh
git clone https://github.com/Fi3w0/HomePage
cd HomePage
cp .env.example .env
```

Fill in `.env`. Every key is optional: a widget whose keys are missing shows which ones it needs instead of breaking the page. Then build and start:

```sh
docker compose up -d --build
```

The container listens on port 3000 and reports its health at `/api/health`. On the first start the server creates a default board with the usual widgets.

## Behind a reverse proxy

`compose.yml` is written for Traefik. The labels to change are the router rule and the certificate resolver:

```yaml
labels:
  - traefik.enable=true
  - traefik.docker.network=proxy
  - traefik.http.routers.homepage.rule=Host(`home.example.com`)
  - traefik.http.routers.homepage.entrypoints=websecure
  - traefik.http.routers.homepage.tls.certresolver=your-resolver
  - traefik.http.services.homepage.loadbalancer.server.port=3000
```

Set the `Host` rule to your domain and `certresolver` to the resolver your Traefik uses. The entrypoint name (`websecure`) must match yours too.

The file joins two external networks:

- `proxy`: the network Traefik watches. Use the name of your own Traefik network.
- `mc-network`: lets the Minecraft widget reach a Minecraft server container by name. Drop it if you don't run one.

To drop a network, remove it from the service's `networks:` list and from the `networks:` block at the bottom of the file. Without Traefik at all, remove the labels and the `proxy` network and publish the port instead:

```yaml
ports:
  - "3000:3000"
```

Any other proxy works as long as it forwards to port 3000. The live feeds use server-sent events, so the proxy must not buffer responses. The server already sends `X-Accel-Buffering: no` for nginx.

## Volumes

| Mount | Why |
| --- | --- |
| `./data:/app/data` | The SQLite database (`home.db`): boards, widgets, themes, settings, sessions and the music and Discord memory. |
| `/var/run/docker.sock:/var/run/docker.sock:ro` | Read-only access to Docker for the Docker widget and the Minecraft widget's CPU and RAM bars. Remove it if you use neither. |

The server only reads from the Docker socket (container lists and stats). Even read-only, the socket gives a lot of access to the host, so leave it out if you don't need those widgets.

## First sign-in

Visitors can only look. To change anything you sign in as admin at `/login`. There are two ways.

### Discord (recommended)

1. Create an application at [discord.com/developers/applications](https://discord.com/developers/applications).
2. Under OAuth2, add a redirect: `https://home.example.com/api/auth/discord/callback` (one per domain you use). For local development also add `http://localhost:3000/api/auth/discord/callback`.
3. Copy the client ID and secret into `HOME_DISCORD_CLIENT_ID` and `HOME_DISCORD_CLIENT_SECRET`.
4. Put your Discord user ID in `HOME_ADMIN_DISCORD_IDS`. Several IDs go comma-separated. If you don't know yours, sign in anyway: the refusal message shows the ID Discord sent.
5. Restart the container.

The app only asks Discord for the `identify` scope. Sign-in turns on once the client ID, secret and at least one admin ID are set.

### Recovery password

A password login is there for when Discord isn't available. It is off while `HOME_ADMIN_PASSWORD_HASH` is empty. To set it:

```sh
bun run hash-password
```

Type the password (8 characters or more) and put the printed hash in `HOME_ADMIN_PASSWORD_HASH`. The password itself is never stored. Five wrong tries from one address, or 30 in total, lock sign-in for 15 minutes.

Sessions last 30 days or until you sign out.

## Updating

```sh
git pull
docker compose up -d --build
```

The database upgrades itself on start. Your boards, themes and memory stay in `data/`.

## Backups

Everything you set up lives in `data/home.db`. Back up the `data/` folder, and `.env` for your keys. To restore, put both back and start the container.

## Local development

You need [Bun](https://bun.sh).

```sh
bun install
bun run dev
```

`bun run dev` starts the server (port 3000, hot reload) and Vite (port 5173) together. Open the Vite address; it forwards `/api` to the server.

Set `DEMO=1` in `.env` to fill every widget with sample data, so you can work without any keys. It is for development and screenshots only.

Before a commit, run the full check:

```sh
scripts/check
```

It runs formatting, lint, type checks, the tests and both builds, and exits with code 2 on the first failure. See [Development](development.md) for how the code is laid out.

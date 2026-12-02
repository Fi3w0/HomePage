# v2 backend foundation

Status: done
Updated: 2026-12-02

Goal: a Bun + Hono server with SQLite storage (boards, widgets, fronts, settings), password login, per-widget privacy, provider plugins for every existing source, live updates over SSE, and the default board seeded from the v1 layout.
Where: `server/`, `shared/`, `scripts/check`, `package.json`
Check: `scripts/check` (format, lint, typecheck, tests) plus a local run that serves `/api/state` and streams `/api/live`.
Out: the Svelte frontend (v2-2), the settings app (v2-3), fronts (v2-4), Docker and deploy (v2-5).

## Notes

- Secrets stay in env and are never read by agents. Non-secret widget options (channels, feeds, user names, MC host) move into widget options; an empty option falls back to the old env var so the live setup keeps working without re-entering anything.
- Admin login: `HOME_ADMIN_PASSWORD_HASH` (Bun.password, argon2id). `bun run hash-password` prints a hash for Fiw to paste into `.env` himself.
- Provider errors are typed (`auth`, `config`, `upstream`, `unavailable`) so widgets can say "key rejected" instead of "offline". Live: GitHub returns 401 and Last.fm 403, so those keys need renewing.
- Private widgets are dropped from `/api/state` and `/api/live` entirely for visitors. Docker and Discord start private.
- Writes need a session cookie (HttpOnly, SameSite=Strict) and a matching Origin.

- Fronts and widget overrides are stored as sparse token maps (only changed values), validated against `shared/tokens.ts`.
- Lightweight budget: no runtime deps beyond Hono on the server; `scripts/check` fails if the built web JS exceeds 60 KB gzip or CSS 20 KB gzip.

## Result

- Commits 9466b72, 40a684f, b4a621a, d44c92e on `v2`.
- `scripts/check` passes: biome, tsc, 32 tests (validators, provider parsing, feed cache, HTTP flow incl. privacy, login, rate limit, origin check, live stream), server bundle. Gate exits 2 on failure (checked).
- Local run on port 3999 with a temp data dir and no keys: `/api/state` serves the seeded v1 layout without Docker and Discord for visitors; `/api/live` streams real news feeds and typed "Server is missing X" errors for the rest.
- Not verified: providers that need keys (no keys locally, by rule), Docker stats, Minecraft ping. They run for real once deployed with the homelab `.env`.

# v2 deploy

Status: done (deployed with Fiw's OK, 2026-12-02)
Updated: 2026-12-02

Goal: multi-stage Dockerfile (Vite build, Bun runtime), compose routed at home.fiwlabs.dev only, `data/` volume for SQLite, a one-time import of the v1 quicklinks and settings, and cutover on the homelab.
Where: `Dockerfile`, `compose.yml`, `README.md`
Check: container healthy on the homelab, home.fiwlabs.dev loads, Discord sign-in works, Fiw approves.
Out: anything not needed to ship.

## Notes

- Deploy, push and merge only when Fiw says so. He sets the Discord sign-in values (and optionally `HOME_ADMIN_PASSWORD_HASH`) and renews the GitHub key himself. Last.fm is gone (Pro-only API); music reads ListenBrainz, so set `LISTENBRAINZ_USER`.
- home.fiwservers.lol is dropped (Fiw, 2026-12-02: the domain expires soon). `compose.yml` on `v2` routes only home.fiwlabs.dev; compare with the homelab copy's labels before cutover.

## Result

- Deployed 2026-12-02 with Fiw's go. The homelab folder `/home/fiw/Server/web/HomePage` is a git checkout of `v2` at caa3c9e (shipped as git bundles from the Mac; nothing pushed to GitHub). Its `main` now points at fac2988, which matched the live v1 files exactly.
- Image `homepage:2.0` (multi-stage: Vite build, then Bun on Alpine with tzdata), container `homepage`, healthy; Traefik routes only home.fiwlabs.dev.
- `.env` kept as Fiw set it; one line appended: `LISTENBRAINZ_USER=Fi3w0`.
- Checked from outside: `/`, `/settings`, `/login`, `/b/home` all 200; sign-in offers Discord only (no password hash set); the Discord button goes to discord.com with `identify` and `https://home.fiwlabs.dev/api/auth/discord/callback`. Live feeds: GitHub (29 today), music with memory (backfill done, 106-day streak), Twitch (6 channels), Steam, wishlist and both news cards OK; Minecraft reports the server offline (no server container running). Logs clean.
- Fixed during the deploy: app routes 404'd because the fallback took an absolute WEB_DIR as relative (caa3c9e, with a test).
- v1's browser settings: a one-time banner offers to bring them over on Fiw's first signed-in visit.
- Rollback: `cd /home/fiw/Server/web/HomePage && git checkout main && docker compose up -d` (v1 image `homepage:0.1` is still there). Full copy of the v1 folder: `/home/fiw/Server/web/HomePage-v1-backup-20261202`.
- Not verified by me: signing in with Discord (needs Fiw's account) and the private Docker and Discord cards (signed-in only).

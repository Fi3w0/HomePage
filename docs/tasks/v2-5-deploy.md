# v2 deploy

Status: todo
Updated: 2026-12-02

Goal: multi-stage Dockerfile (Vite build, Bun runtime), compose routed at home.fiwlabs.dev only, `data/` volume for SQLite, a one-time import of the v1 quicklinks and settings, and cutover on the homelab.
Where: `Dockerfile`, `compose.yml`, `README.md`
Check: container healthy on the homelab, home.fiwlabs.dev loads, Discord sign-in works, Fiw approves.
Out: anything not needed to ship.

## Notes

- Deploy, push and merge only when Fiw says so. He sets the Discord sign-in values (and optionally `HOME_ADMIN_PASSWORD_HASH`) and renews the GitHub key himself. Last.fm is gone (Pro-only API); music reads ListenBrainz, so set `LISTENBRAINZ_USER`.
- home.fiwservers.lol is dropped (Fiw, 2026-12-02: the domain expires soon). `compose.yml` on `v2` routes only home.fiwlabs.dev; compare with the homelab copy's labels before cutover.

## Result

-

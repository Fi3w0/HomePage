# v2 deploy

Status: todo
Updated: 2026-12-02

Goal: multi-stage Dockerfile (Vite build, Bun runtime), compose with the same Traefik routes, `data/` volume for SQLite, a one-time import of the v1 quicklinks and settings, and cutover on the homelab.
Where: `Dockerfile`, `compose.yml`, `README.md`
Check: container healthy on the homelab, both domains load, login works, Fiw approves.
Out: anything not needed to ship.

## Notes

- Deploy, push and merge only when Fiw says so. He sets `HOME_ADMIN_PASSWORD_HASH` and renews the GitHub and Last.fm keys himself.

## Result

-

# v2 Discord sign-in

Status: done in code; needs Fiw's Discord app and .env values
Updated: 2026-12-02

Goal: sign in with Discord (OAuth2 authorization code, `identify` scope only); only Discord user IDs on an allowlist become admin. The password stays as a recovery login only while its hash is set.
Where: `server/auth/discord.ts`, `server/routes/discord.ts`, `server/env.ts`, `web/src/settings/Login.svelte`, `.env.example`
Check: `scripts/check`; then in Chrome against a local fake Discord on another site (127.0.0.1 vs localhost): allowed ID signs in and lands on the page asked for, unknown ID is refused with its ID shown, a tampered `state` is refused, the password still works when set and is gone when not.
Out: GitHub sign-in (later, same shape), Discord server roles.

## Decisions (Fiw, 2026-12-02)

- Discord is the normal way in; the password is a recovery login, off when `HOME_ADMIN_PASSWORD_HASH` is empty.
- Admins: `HOME_ADMIN_DISCORD_IDS`, comma-separated Discord user IDs.
- Discord only for now.

## Notes

- Discord docs (docs.discord.com/developers/topics/oauth2): authorize `https://discord.com/oauth2/authorize`, token `https://discord.com/api/oauth2/token` (form-encoded only, client secret by Basic auth or body), `state` recommended, revoke `…/oauth2/token/revoke`. PKCE on the authorize URL isn't documented, so this uses `state` plus the client secret.
- The session cookie is SameSite=Strict, which a browser leaves off a redirect chain started on discord.com. The callback sends you to `/login`, whose own request sees the session and forwards you, so no Strict cookie has to cross sites.
- The state cookie is SameSite=Lax (it must come back on the top-level redirect from Discord), path `/api/auth/discord`, 10 minutes.
- Redirect URIs to register in the Discord app: `https://home.fiwlabs.dev/api/auth/discord/callback`, `https://home.fiwservers.lol/api/auth/discord/callback`, and `http://localhost:3000/api/auth/discord/callback` for dev.

## Result

- `scripts/check` passes: 81 tests, 8 of them for Discord sign-in (identify-only authorize URL and Lax state cookie, allowed id gets a Strict session, unknown id refused with its id shown, forged or missing state refused before Discord is called, cancel and failed exchange, `next` can't leave the site, off unless fully configured, refusals rate-limited like wrong passwords). The token is revoked right after the id is read; the client secret only travels by Basic auth.
- Headless Chrome against a fake Discord on 127.0.0.1 (a different site from localhost, so the SameSite rules are real): the Discord button signs in and lands on the page asked for; an unknown account is refused with its ID; with a hash set, "Use the recovery password" signs in; with none, there's no password form at all.
- Not verified: the real discord.com (needs Fiw's Discord application).

## Setup on the homelab (Fiw)

1. discord.com/developers/applications: New Application, then OAuth2. Copy the Client ID and reset/copy the Client Secret.
2. OAuth2 > Redirects: add `https://home.fiwlabs.dev/api/auth/discord/callback` and `https://home.fiwservers.lol/api/auth/discord/callback` (and `http://localhost:3000/api/auth/discord/callback` for local dev).
3. `.env`: `HOME_DISCORD_CLIENT_ID`, `HOME_DISCORD_CLIENT_SECRET`, `HOME_ADMIN_DISCORD_IDS=<your id>` (Discord: Settings > Advanced > Developer Mode, then right-click yourself > Copy User ID; or sign in once and the refusal shows it).
4. Optional: clear `HOME_ADMIN_PASSWORD_HASH` to turn the recovery password off.

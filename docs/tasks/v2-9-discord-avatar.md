# Discord avatar in the settings account card

Status: done locally (not pushed or deployed)
Updated: 2026-12-02

Goal: the settings sidebar's account card shows the signed-in Discord avatar instead of a letter (Fiw's ask).
Where: `server/auth/discord.ts` (name and avatar from users/@me), `server/auth/sessions.ts` + migration 3 (`sessions.account`), `server/routes/state.ts` (`State.account`, admins only), `web/src/settings/shell/Sidebar.svelte`.
Check: discord.test.ts covers the account in the state and the avatar address; screenshot of the card with a demo session.

Notes: password sign-ins and sessions from before this change keep the letter; sign in with Discord again to get the avatar. A broken image falls back to the letter.

# Companion browser extension

Status: done locally (not pushed or deployed)
Updated: 2026-12-02

Goal: a browser extension that makes HomePage the new tab (Chrome-based browsers and Firefox) and lets its search box suggest from browser history, top sites, past searches and the search engine.
Where: `extension/` (source, two manifests, build script), `web/src/lib/` (bridge), `web/src/widgets/Search.svelte`, `server/app.ts` + `server/env.ts` (frame-ancestors setting), `docs/extension.md`.
Check: Chrome end to end in headless Chrome with the unpacked extension; Firefox through `web-ext run`; bridge message checks unit-tested; scripts/check.
Out: store listings and signing (needs Fiw's accounts); suggestions for visitors without the extension.

## Decisions (Fiw, 2026-12-02)

- Browsers: Chrome-based and Firefox. Firefox needs Mozilla signing (unlisted) to stay installed; Fiw enters his own API keys.
- New tab: both modes, chosen in the extension's options: open the site (cursor in HomePage's search box) or embed it (blank address bar, cursor stays there).
- Suggestions: engine suggestions, browser history, top sites, past searches. History and top sites never go to the server; engine suggestions go from the extension straight to the engine.
- `web-ext` (Mozilla's tool, through bunx) is OK for Firefox runs and packaging.
- The address can be a domain, localhost, a LAN IP or a public IP, for people without a domain (Fiw, mid-build).

## Research (2026-12-02)

- Chrome and Firefox only allow a bundled page as the new tab override (`chrome_url_overrides.newtab`), not a URL. Chrome gives the address bar focus on a new tab; a page can't take it.
- Embedding: the server sent `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`. Now `HOME_EMBED_ORIGINS` adds exact extension origins to frame-ancestors and drops X-Frame-Options (it can't name an extension). Sign-in works inside the embed in Chrome and Firefox (tested).
- Match patterns can't hold a port, so access is asked per host (any port); the background still checks the exact origin.
- Chrome's Extensions.loadUnpacked over `--remote-debugging-pipe` loads the extension in branded Chrome; `--load-extension` is ignored. Firefox BiDi can't navigate to moz-extension pages; tabs opened from the chrome scope (MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1) can, and that also exercises the real new tab override.

## Done (2026-12-02)

- `extension/`: background (history, top sites, engine suggestions), content script bridge, new tab page (open or embed), options page in the Abyssal look, build script with a Chrome and a Firefox manifest. Chrome ID pinned by a public key: `jannhkfcjpmopaokpgkecohlphgbfpfl`.
- `shared/extension.ts`: the message format and its validation. `web/src/lib/extension.ts`, `web/src/lib/suggest.ts`, `Search.svelte`: the menu with top sites, past searches, engine suggestions and history; arrows, Enter, Escape.
- Server: `HOME_EMBED_ORIGINS`. Docs: `docs/extension.md`, configuration, widgets, development, README.
- Verified: scripts/check (142 tests, extension build); `web-ext lint` 0 errors/warnings; headless Chrome and Firefox end to end in both modes: options save with `localhost:3998`, new tab opens or embeds, cursor in the search box in open mode, engine suggestions and history in the menu, admin session inside the embed.
- Not verified: the browser's permission prompt itself (headless can't show it; the test granted localhost access in a copy of the manifest); Firefox signing (needs Fiw's AMO keys); Startpage falls back to DuckDuckGo suggestions.

## Fix (2026-12-02)

- Embed mode in Firefox: "Sign in with Discord" loaded discord.com inside the frame, which Discord refuses. The board now detects the extension's frame (`web/src/lib/frame.ts`): plain links get `<base target="_top">` and searches open with `window.open(url, "_top")`. Verified in headless Firefox: a quicklink and a search both replace the whole tab.

## CI and releases (2026-12-02)

- Fiw: checks on every push, and extension releases from a version tag (`ext-v*`). No homelab deploy from Actions.
- `.github/workflows/check.yml` runs scripts/check. `.github/workflows/extension.yml` builds with `EXT_VERSION` from the tag, signs Firefox unlisted with `web-ext sign` (secrets `AMO_JWT_ISSUER`, `AMO_JWT_SECRET`), and attaches the .xpi and the Chrome zip to a release.
- The page HTML now goes out with `Cache-Control: no-cache`, so a deploy reaches open tabs and the embed right away (Fiw saw github.com refuse the frame after the fix was live; likely an old cached page).

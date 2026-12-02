# Browser extension

A browser page can't replace your new tab, and it can't read your history or ask a search engine for suggestions. The companion extension does both: new tabs open your HomePage, and its search box suggests as you type, the way the address bar does.

It works in Chrome, Brave, Edge, Vivaldi and other Chromium browsers (version 121 or newer), and in Firefox 142 or newer. The source is in `extension/`.

## What it adds

| | Without the extension | With it |
| --- | --- | --- |
| New tab | the browser's own | your HomePage, opened or embedded |
| Search box menu | your past searches, if "Remember searches" is on | top sites, past searches, the engine's suggestions and your browser history |

The search box keeps working without the extension, and visitors who don't have it see the page as before.

## Install

**Download.** The newest signed version, ready to install:

- **Firefox:** [homepage-firefox.xpi](https://github.com/Fi3w0/HomePage/releases/latest/download/homepage-firefox.xpi). Open the downloaded file with Firefox (or drag it onto a Firefox window) and confirm.
- **Chrome and other Chromium browsers:** [homepage-chrome.zip](https://github.com/Fi3w0/HomePage/releases/latest/download/homepage-chrome.zip). Unzip it, then in `chrome://extensions` turn on Developer mode, choose "Load unpacked" and pick the folder.

Every version is on the [releases page](https://github.com/Fi3w0/HomePage/releases).

**From source.** Build it first:

```sh
bun extension/build.ts
```

That writes `extension/dist/chrome/` and `extension/dist/firefox/`, plus a zip of each.

**Chrome and other Chromium browsers.** Open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick `extension/dist/chrome`. The extension ID is always `jannhkfcjpmopaokpgkecohlphgbfpfl`, wherever the folder lives.

**Releases.** Pushing a tag like `ext-v0.2.0` makes GitHub Actions build both versions, have Mozilla sign the Firefox one and attach both to a GitHub release: install the `.xpi` in Firefox, or unzip the Chrome one and load it unpacked. The tag sets the version, and Mozilla signs each version once, so every release needs a new number. It needs two repository secrets, `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`, from addons.mozilla.org under Developer Hub, "Manage API Keys".

**Firefox by hand.** Firefox keeps only signed extensions after a restart. Sign it once, unlisted, through Mozilla (free, and nothing gets published):

```sh
bunx web-ext sign --channel=unlisted --source-dir extension/dist/firefox \
  --api-key=<your AMO JWT issuer> --api-secret=<your AMO JWT secret>
```

Get the key and secret at addons.mozilla.org under Developer Hub, "Manage API Keys". Then open the signed `.xpi` from `web-ext-artifacts/` in Firefox. To try it without signing, use `about:debugging`, "Load Temporary Add-on", or:

```sh
bunx web-ext run --source-dir extension/dist/firefox
```

## Set it up

The options page opens from the extensions menu (Chrome: Details, "Extension options"; Firefox: the add-on's Preferences).

1. **HomePage address.** A domain, `localhost` or an IP address, with the port if there is one: `home.example.com`, `localhost:3000`, `192.168.1.20:3000` or a public IP all work. Without a scheme, domains get `https://` and IPs, `localhost` and `.local` or `.lan` names get `http://`.
2. **New tab.** Pick a mode (below).
3. **Suggestions.** Pick the sources.
4. **Save.** The browser asks for access to that one address. The search box needs it to reach the extension; say no and new tabs still open HomePage, without suggestions.

## Open or embed

**Open the site** sends new tabs to your HomePage address. The cursor lands in its search box and the address bar shows your site's address. Nothing changes on the server.

**Embed it** shows HomePage inside the new tab page. The address bar stays empty and keeps the cursor, like a normal new tab: type there to use the browser's own search, or click the board's search box. Your server must allow the extension to show the board in a frame. Add its origin to `.env` and restart:

```sh
# Chrome and other Chromium browsers
HOME_EMBED_ORIGINS=chrome-extension://jannhkfcjpmopaokpgkecohlphgbfpfl
# Firefox gives each install its own address: copy yours from the options page
HOME_EMBED_ORIGINS=moz-extension://<uuid>
```

List both, comma-separated, if you use both browsers. The options page shows the exact line for your browser when you pick "Embed it". Signing in works inside the embed in both browsers.

Links, searches and "Sign in with Discord" open in the whole tab, since most sites (Discord included) refuse to load inside a frame. After signing in, new tabs show the board signed in.

## Other devices

| Device | Open the site | Embed it |
| --- | --- | --- |
| Chrome, Brave, Edge, Vivaldi on any computer | works | works: the Chrome extension has the same address everywhere, so one `HOME_EMBED_ORIGINS` entry covers every computer |
| Firefox on another computer | works | add that install's address to `HOME_EMBED_ORIGINS` |
| Phones and tablets | no | no |

Firefox gives every install its own random address: each computer, each profile, and again after you remove and reinstall the extension. For embed mode, add each one to `HOME_EMBED_ORIGINS`, comma-separated:

```sh
HOME_EMBED_ORIGINS=chrome-extension://jannhkfcjpmopaokpgkecohlphgbfpfl,moz-extension://<laptop uuid>,moz-extension://<desktop uuid>
```

Each device's options page shows its own line. After editing `.env`, recreate the container so it reads the file again (`docker compose up -d --force-recreate`); a plain `docker compose restart` keeps the old values.

With Firefox Sync on, the extension's settings (the address, the mode and the suggestion sources) follow you to your other computers. The install address doesn't.

Phones are out: mobile Chrome and Safari don't run this kind of extension, and Firefox for Android runs extensions but doesn't let them replace the new tab.

## Suggestions and privacy

| Source | Where it comes from | What leaves your browser |
| --- | --- | --- |
| Search engine | Google, DuckDuckGo or Brave, whichever the search widget uses (Startpage has no suggestions, so DuckDuckGo stands in) | what you type, sent from the extension straight to that engine |
| Browser history | the browser's history | nothing |
| Top sites | your most visited sites, shown while the box is empty | nothing |
| Past searches | what you searched from the box, kept in the page's local storage | nothing |

Your HomePage server never sees any of it. The extension only answers pages on the address you set, and only through its content script there.

## How it works

- `extension/src/newtab.ts` is the new tab page: it opens or frames the address.
- `extension/src/content.ts` runs on your HomePage address only, registered when you save. It passes the page's requests (`window.postMessage`) to the background and posts the answers back.
- `extension/src/background.ts` answers them from `history`, `topSites` and the engines' suggestion endpoints, and checks every request comes from your address.
- `shared/extension.ts` is the message format both sides use; `web/src/lib/extension.ts` and `web/src/lib/suggest.ts` are the page's side.
- `extension/build.ts` bundles it all with Bun and writes a manifest per browser.

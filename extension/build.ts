// Builds the extension for Chrome-based browsers and for Firefox from one source.
//
//   bun extension/build.ts      writes extension/dist/{chrome,firefox}/ and a zip of each
//
// Load extension/dist/chrome unpacked in chrome://extensions, or run Firefox
// with `bunx web-ext run --source-dir extension/dist/firefox`. See docs/extension.md.

// Release builds take the version from the tag (ext-v0.2.0 gives 0.2.0): Mozilla
// signs each version only once.
const VERSION = process.env.EXT_VERSION || "0.1.0";
if (!/^\d+(\.\d+){0,3}$/.test(VERSION)) {
  console.error(`EXT_VERSION must look like 1.2.3, not "${VERSION}"`);
  process.exit(1);
}
const ROOT = import.meta.dir;
const SRC = `${ROOT}/src`;
const DIST = `${ROOT}/dist`;

// The public half of a key pair. It pins the Chrome extension ID (CHROME_ID)
// wherever the folder is loaded from, so HOME_EMBED_ORIGINS can name it.
// Web stores assign their own IDs and ignore it.
const CHROME_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAtY0JH4kFYcX0DQgLQl8RsIaXvyVmi2PyU4CNCE6/0kfllq38OCoOnpu6Rjnv0OXRwjlnSZ/RTedGL8px2dOOZX0Uid9A0Hm53JNitWccHhIIJtmR61KUXLmjlSdXkprtMTewSmJDhfXUe7sZmZaxj/cDaGZtIyGnUrEG6r2JE5UP8xRpxd/iNkv4ToQ0wPJtKDvp0ISB3npe7UJKCgLBgJbApJtBCAWcTVwadIVSsD3L2+m7EST3IYm0dNbI+J6J4HnmX91YRwTYX+03E7wrQ4uDqyUbgSOziL7KuUd9RZfoxYGmhTjKTnUSHY5MClND2mXxtTcsWO9O/Nrk5j9bbQIDAQAB";
export const CHROME_ID = "jannhkfcjpmopaokpgkecohlphgbfpfl";

// Search engines the background fetches suggestions from.
const SUGGEST_HOSTS = [
  "https://suggestqueries.google.com/*",
  "https://duckduckgo.com/*",
  "https://search.brave.com/*",
];

const base = {
  manifest_version: 3,
  name: "HomePage",
  version: VERSION,
  description:
    "Makes your self-hosted HomePage the new tab, with history, top sites and search suggestions in its search box.",
  icons: {
    16: "icons/icon-16.png",
    32: "icons/icon-32.png",
    48: "icons/icon-48.png",
    128: "icons/icon-128.png",
  },
  chrome_url_overrides: { newtab: "newtab.html" },
  options_ui: { page: "options.html", open_in_tab: true },
  permissions: ["storage", "history", "topSites", "scripting"],
  host_permissions: SUGGEST_HOSTS,
  // The HomePage address is the user's own (a domain, an IP or localhost); the options page asks for it at save.
  optional_host_permissions: ["https://*/*", "http://*/*"],
};

const MANIFESTS = {
  chrome: {
    ...base,
    key: CHROME_KEY,
    minimum_chrome_version: "121",
    background: { service_worker: "background.js" },
  },
  firefox: {
    ...base,
    background: { scripts: ["background.js"] },
    browser_specific_settings: {
      gecko: {
        id: "homepage-extension@fi3w0",
        strict_min_version: "142.0",
        // Typed text goes to the chosen search engine for suggestions; nothing goes to the developer.
        data_collection_permissions: { required: ["searchTerms"] },
      },
    },
  },
};

const STATIC = ["newtab.html", "options.html", "page.css"];
const ICONS = [16, 32, 48, 128].map((s) => `icons/icon-${s}.png`);

for (const [browser, manifest] of Object.entries(MANIFESTS)) {
  const out = `${DIST}/${browser}`;
  await Bun.$`rm -rf ${out}`.quiet();
  const built = await Bun.build({
    entrypoints: ["background.ts", "content.ts", "newtab.ts", "options.ts"].map((f) => `${SRC}/${f}`),
    outdir: out,
    target: "browser",
    format: "iife",
    // Readable output: store reviewers read it.
    minify: false,
  });
  if (!built.success) {
    for (const log of built.logs) console.error(log);
    process.exit(1);
  }
  for (const f of STATIC) await Bun.write(`${out}/${f}`, Bun.file(`${SRC}/${f}`));
  for (const f of ICONS) await Bun.write(`${out}/${f}`, Bun.file(`${ROOT}/${f}`));
  await Bun.write(`${out}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
  const zip = `${DIST}/homepage-${browser}-${VERSION}.zip`;
  await Bun.$`rm -f ${zip}`.quiet();
  await Bun.$`zip -qr ${zip} .`.cwd(out).quiet();
  console.log(`built ${out} and ${zip}`);
}

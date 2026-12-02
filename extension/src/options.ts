import { api } from "./browser.ts";
import { cleanUrl, loadSettings, type Mode, matchPattern, type Settings, saveSettings } from "./settings.ts";

// The options page: the HomePage address, the new tab mode and the suggestion
// sources. Saving asks the browser for access to that one address, which the
// search bridge needs.

const form = document.getElementById("form") as HTMLFormElement;
const urlInput = document.getElementById("url") as HTMLInputElement;
const status = document.getElementById("status") as HTMLElement;
const embedNote = document.getElementById("embed") as HTMLElement;
const embedLine = document.getElementById("embed-line") as HTMLElement;
const FLAGS = ["suggest", "history", "top", "searches"] as const;

const box = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]`);

function show(s: Settings) {
  urlInput.value = s.url;
  for (const r of form.querySelectorAll<HTMLInputElement>('input[name="mode"]'))
    r.checked = r.value === s.mode;
  for (const f of FLAGS) {
    const el = box(f);
    if (el) el.checked = s[f];
  }
  showEmbed();
}

function mode(): Mode {
  return form.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value === "embed"
    ? "embed"
    : "open";
}

function showEmbed() {
  embedNote.hidden = mode() !== "embed";
  embedLine.textContent = `HOME_EMBED_ORIGINS=${new URL(api.runtime.getURL("")).origin}`;
}

form.addEventListener("change", showEmbed);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const url = cleanUrl(urlInput.value);
  if (!url) {
    status.textContent = "Type an address like home.example.com, localhost:3000 or 192.168.1.20:3000.";
    return;
  }
  const s: Settings = {
    url,
    mode: mode(),
    suggest: !!box("suggest")?.checked,
    history: !!box("history")?.checked,
    top: !!box("top")?.checked,
    searches: !!box("searches")?.checked,
  };
  // Ask right away, inside the click: browsers only show the prompt for a user action.
  const access = api.permissions.request({ origins: [matchPattern(url)] });
  urlInput.value = url;
  status.textContent = "Saved. Allow access to that address so the search box gets suggestions.";
  void saveSettings(s).then(async () => {
    // Without a real click (or once already granted elsewhere) the prompt can refuse to open: ask what's granted.
    const granted = await access.catch(() => api.permissions.contains({ origins: [matchPattern(url)] }));
    status.textContent = granted
      ? "Saved. Open a new tab to try it."
      : "Saved, but without access to that address the search box gets no suggestions.";
  });
});

void loadSettings().then(show);

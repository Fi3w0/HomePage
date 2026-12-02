import { api } from "./browser.ts";
import { loadSettings } from "./settings.ts";

// The new tab: go to HomePage, or show it in a frame, as the options say.
// Without an address yet, a short note points to the options.

function setup() {
  document.body.innerHTML = `<main class="panel">
    <p class="bar">homepage · new tab</p>
    <h1>Set your HomePage address</h1>
    <p class="desc">Tell the extension where your HomePage runs, and new tabs open it.</p>
    <button type="button" class="btn btn--primary">Open the options</button>
  </main>`;
  document.querySelector("button")?.addEventListener("click", () => void api.runtime.openOptionsPage());
}

void loadSettings().then((s) => {
  if (!s.url) return setup();
  if (s.mode === "open") return location.replace(s.url);
  const frame = document.createElement("iframe");
  frame.src = s.url;
  frame.title = "HomePage";
  // Links inside open in this tab, like on the real page.
  frame.setAttribute("allow", "clipboard-write");
  document.body.append(frame);
});

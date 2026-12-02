// The board inside the companion extension's new tab (embed mode). Most sites,
// Discord's sign-in included, refuse to load in a frame, so links and searches
// leave the frame and open in the whole tab. The settings app's preview frame
// is on this site and keeps its links inside.

interface Win {
  top: unknown;
  parent: { location: { origin: string } };
  location: { origin: string };
}

/** True in a frame whose parent is another origin: the extension's new tab page. */
export function inExtensionFrame(w: Win = window): boolean {
  if (w.top === w) return false;
  try {
    return w.parent.location.origin !== w.location.origin;
  } catch {
    // Reading a cross-origin parent's location throws.
    return true;
  }
}

/** Goes to an address in the whole tab when embedded, in this page otherwise. */
export function navigate(url: string) {
  if (inExtensionFrame()) window.open(url, "_top");
  else location.assign(url);
}

/** Embedded, every plain link (no target of its own) opens in the whole tab. */
export function linksLeaveFrame() {
  if (!inExtensionFrame()) return;
  const base = document.createElement("base");
  base.target = "_top";
  document.head.prepend(base);
}

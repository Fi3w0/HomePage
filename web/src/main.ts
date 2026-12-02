import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-700.css";
// Fronts' fonts: declared here, downloaded only when a front uses them.
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/geist/index.css";
import { mount } from "svelte";
import { isAppPath } from "../../shared/paths.ts";
import App from "./App.svelte";
import { linksLeaveFrame } from "./lib/frame.ts";
import "./fronts/index.css";

// /settings, /login and the not-found page are in the settings bundle, loaded on
// demand; everything else is the board. The server marks a 404 on <html>.
linksLeaveFrame();
const target = document.getElementById("app");
const path = location.pathname;
const notFound = document.documentElement.dataset.status === "404" || !isAppPath(path);
if (target) {
  if (notFound || path === "/login" || path === "/settings" || path.startsWith("/settings/")) {
    void import("./settings/mount.ts").then((m) => m.mountSettings(target, notFound ? null : path));
  } else {
    mount(App, { target });
  }
}

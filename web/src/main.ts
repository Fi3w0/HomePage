import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-700.css";
import { mount } from "svelte";
import App from "./App.svelte";
import "./fronts/base/index.css";

// /settings and /login are the settings app, loaded on demand; everything else is the board.
const target = document.getElementById("app");
const path = location.pathname;
if (target) {
  if (path === "/login" || path === "/settings" || path.startsWith("/settings/")) {
    void import("./settings/mount.ts").then((m) => m.mountSettings(target, path));
  } else {
    mount(App, { target });
  }
}

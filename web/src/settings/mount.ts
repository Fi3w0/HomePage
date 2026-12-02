import { mount } from "svelte";
import { tokenAttrs, tokenStyle } from "../lib/tokens.ts";
import Login from "./Login.svelte";
import { SETTINGS_TOKENS } from "./look.ts";
import NotFound from "./NotFound.svelte";
import SettingsApp from "./SettingsApp.svelte";
import "./styles/index.css";

/** Mounts the settings app, the login page or (path null) the not-found page, always in the Abyssal look. */
export function mountSettings(target: HTMLElement, path: string | null) {
  const root = document.documentElement;
  root.setAttribute("style", tokenStyle(SETTINGS_TOKENS));
  for (const [name, value] of Object.entries(tokenAttrs(SETTINGS_TOKENS))) root.setAttribute(name, value);
  root.dataset.front = "abyssal";
  mount(path === null ? NotFound : path === "/login" ? Login : SettingsApp, { target });
}

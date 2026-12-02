import { mount } from "svelte";
import { tokenAttrs, tokenStyle } from "../lib/tokens.ts";
import Login from "./Login.svelte";
import { SETTINGS_TOKENS } from "./look.ts";
import SettingsApp from "./SettingsApp.svelte";
import "./styles/index.css";

/** Mounts the settings app or the login page, always in the Abyssal look. */
export function mountSettings(target: HTMLElement, path: string) {
  const root = document.documentElement;
  root.setAttribute("style", tokenStyle(SETTINGS_TOKENS));
  for (const [name, value] of Object.entries(tokenAttrs(SETTINGS_TOKENS))) root.setAttribute(name, value);
  root.dataset.front = "abyssal";
  mount(path === "/login" ? Login : SettingsApp, { target });
}

import { mount } from "svelte";
import App from "./App.svelte";
import "./fronts/base/index.css";

const target = document.getElementById("app");
if (target) mount(App, { target });

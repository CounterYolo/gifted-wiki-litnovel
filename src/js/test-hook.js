// Test build only (see main.js): puts every part's exports on window, and the shared values as live window properties.
import * as settings from "./settings.js";
import * as helpers from "./helpers.js";
import * as engine from "./engine.js";
import * as render from "./render.js";
import * as log from "./log.js";
import * as details from "./details.js";
import * as picker from "./picker.js";
import * as compare from "./compare.js";
import * as views from "./views.js";
import * as howPanel from "./how-panel.js";
import { app } from "./state.js";
export function exposeForTests(){
  for (const m of [settings, helpers, engine, render, log, details, picker, compare, views, howPanel])
    for (const [k, v] of Object.entries(m)) Object.defineProperty(window, k, { get: () => m[k], configurable: true });
  for (const k of Object.keys(app)) Object.defineProperty(window, k, { get: () => app[k], configurable: true });
  window.app = app;
}

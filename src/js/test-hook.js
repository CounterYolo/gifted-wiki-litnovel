// Test build only (see main.js): puts every part's exports on window, and the shared values as live window properties.
import { app } from "./state.js";
const parts = import.meta.glob(["./*.js", "!./test-hook.js"], { eager: true });
export function exposeForTests(){
  for (const m of Object.values(parts))
    for (const k of Object.keys(m)) if (k !== "init") Object.defineProperty(window, k, { get: () => m[k], configurable: true });
  for (const k of Object.keys(app)) Object.defineProperty(window, k, { get: () => app[k], configurable: true });
}

// Builds the page frame src/page.html into one self-contained page (scripts/publish.js saves it as tracker-claude.html).
// "<!--#include path -->" lines in the template are replaced by that file from src/, in place and unchanged,
// so the built page is the same single file as before (styles and scripts inline, nothing to load but the sheet and the font).
import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SRC = resolve(import.meta.dirname, "src");
const INCLUDE = /<!--#include (\S+) -->/g;

function includeParts(){
  const fill = html => html.replace(INCLUDE, (_, f) => readFileSync(resolve(SRC, f), "utf8").replace(/\n$/, ""));
  return {
    name: "include-parts",
    // the files are put in after Vite has read the page, so Vite never rewrites them
    transformIndexHtml: { order: "post", handler: fill },
    // the dev server reloads the page when any part changes
    handleHotUpdate({ file, server }){ if (file.startsWith(SRC)) server.ws.send({ type: "full-reload" }); },
  };
}

export default defineConfig({
  root: SRC,
  plugins: [includeParts()],
  build: {
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    rollupOptions: { input: resolve(SRC, "page.html") },
  },
});

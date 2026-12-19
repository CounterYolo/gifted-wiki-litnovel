// Builds the page frame src/page.html into one self-contained page (scripts/publish.js saves it as tracker-claude.html).
// "<!--#include path -->" lines (the two stylesheets) are replaced by that file from src/, unchanged.
// The script is src/main.js and the modules it loads; vite-plugin-singlefile puts the bundled script inline,
// so the built page is still one file with nothing to load but the sheet and the font. Not minified: the built file stays readable.
// "vite build --mode test" (npm test) builds a test copy in dist-test/ that also lets the tests read the tracker's workings.
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SRC = resolve(import.meta.dirname, "src");
const INCLUDE = /<!--#include (\S+) -->/g;

function includeParts(){
  const fill = html => html.replace(INCLUDE, (_, f) => readFileSync(resolve(SRC, f), "utf8").replace(/\n$/, ""));
  return {
    name: "include-parts",
    transformIndexHtml: { order: "pre", handler: fill },
    handleHotUpdate({ file, server }){ if (file.startsWith(SRC)) server.ws.send({ type: "full-reload" }); },
  };
}

export default defineConfig(({ mode }) => ({
  root: SRC,
  plugins: [includeParts(), viteSingleFile()],
  build: {
    outDir: resolve(import.meta.dirname, mode === "test" ? "dist-test" : "dist"),
    emptyOutDir: true,
    minify: false,
    cssMinify: false,
    modulePreload: false,
    rollupOptions: { input: resolve(SRC, "page.html") },
  },
}));

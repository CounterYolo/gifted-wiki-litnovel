// Developer tool (not part of the tracker): lists classes and IDs used in the stylesheets' selectors that appear
// nowhere in the page frame or the script (as a whole word, e.g. "xbb" in class="xbb" or classList.add("xbb")).
// A name built from pieces at run time (e.g. "t"+tier) can show up here without being unused: check each before removing.
// Run: node scripts/unused-css.js
import { readFileSync, readdirSync } from "node:fs";
const css = ["src/styles/page.css", "src/styles/tracker.css"];
const code = ["src/page.html", ...readdirSync("src/js").map(f => "src/js/" + f)].map(f => readFileSync(f, "utf8")).join("\n");
const found = new Map();   // name -> [file:line …]
for (const f of css){
  const text = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "));
  // selectors: the text before each "{" back to the previous "}" / "{" / ";"
  const re = /([^{};]+)\{/g; let m;
  while ((m = re.exec(text))){
    const sel = m[1]; if (/^\s*@/.test(sel)) continue;
    const line = text.slice(0, m.index + m[1].length).split("\n").length;
    for (const t of sel.matchAll(/[.#](-?[A-Za-z_][\w-]*)/g)){
      const k = t[0][0] + t[1]; (found.get(k) || found.set(k, []).get(k)).push(`${f.split("/").pop()}:${line}`);
    }
  }
}
const unused = [...found].filter(([k]) => !new RegExp(`(?<![\\w-])${k.slice(1).replace(/[-]/g, "\\-")}(?![\\w-])`).test(code));
console.log(unused.length ? unused.map(([k, w]) => `${k}  (${[...new Set(w)].join(", ")})`).join("\n") : "none");
console.log(`${found.size} names checked, ${unused.length} not found in the page or the script`);

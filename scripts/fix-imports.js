// Developer tool (not part of the tracker): rewrites the import lines of every part in src/js and src/data
// from what each file actually uses, after code has been moved between files. Run: node scripts/fix-imports.js
// Every top-level name must be declared in exactly one file; it stops if a name is declared twice.
// (Each part's init() is the exception: only main.js uses them, so they are left alone.)
import { parse } from "acorn";
import { ancestor } from "acorn-walk";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const files = [...readdirSync("src/js").map(f => "js/" + f), ...readdirSync("src/data").map(f => "data/" + f)]
  .filter(f => f.endsWith(".js") && f !== "js/test-hook.js");
const IMPORTS = /^import \{[^}]*\} from "[^"]+";\n/gm;
const body = {}, decl = {};
for (const f of files){
  body[f] = readFileSync("src/" + f, "utf8").replace(IMPORTS, "");
  for (const n of parse(body[f], { ecmaVersion: "latest", sourceType: "module" }).body){
    const d = n.type === "ExportNamedDeclaration" ? n.declaration : n;
    if (!d) continue;
    const names = d.type === "FunctionDeclaration" ? [d.id.name] : d.type === "VariableDeclaration" ? d.declarations.map(x => x.id.name) : [];
    for (const x of names){ if (x === "init") continue; if (decl[x] && decl[x] !== f) throw new Error(`${x} is declared in ${decl[x]} and ${f}`); decl[x] = f; }
  }
}
let changed = 0;
for (const f of files){
  const used = new Set();
  ancestor(parse(body[f], { ecmaVersion: "latest", sourceType: "module" }), { Identifier(n, _, anc){
    const p = anc[anc.length - 2];
    if (p && p.type === "MemberExpression" && p.property === n && !p.computed) return;
    if (p && p.type === "Property" && p.key === n && !p.computed && !p.shorthand) return;
    if (decl[n.name] && decl[n.name] !== f) used.add(n.name); } });
  // names assigned to (x = …) are not visited above; a part may only assign its own names, so nothing is missed
  const by = {}; used.forEach(x => (by[decl[x]] = by[decl[x]] || []).push(x));
  const rel = t => (f.split("/")[0] === t.split("/")[0] ? "./" : "../" + t.split("/")[0] + "/") + t.split("/")[1];
  const lines = Object.keys(by).sort().map(t => `import { ${by[t].sort().join(", ")} } from "${rel(t)}";\n`).join("");
  const out = lines + body[f];
  if (out !== readFileSync("src/" + f, "utf8")){ writeFileSync("src/" + f, out); changed++; }
}
console.log(`imports checked in ${files.length} files, ${changed} rewritten`);

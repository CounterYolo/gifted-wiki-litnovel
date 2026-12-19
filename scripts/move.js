// Developer tool (not part of the tracker): moves top-level declarations, with the comment lines just above them,
// from one part to another (appended at the end, before init() if there is one). Then run scripts/fix-imports.js.
// Run: node scripts/move.js js/from.js js/to.js name1 name2 …   (a declaration of several names moves whole)
import { parse } from "acorn";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const [from, to, ...names] = process.argv.slice(2);
let src = readFileSync("src/" + from, "utf8");
const ast = parse(src, { ecmaVersion: "latest", sourceType: "module" });
const nodes = ast.body.filter(n => { const d = n.type === "ExportNamedDeclaration" ? n.declaration : n; if (!d) return false;
  const ns = d.type === "FunctionDeclaration" ? [d.id.name] : d.type === "VariableDeclaration" ? d.declarations.map(x => x.id.name) : [];
  return ns.some(x => names.includes(x)); });
const found = new Set(nodes.flatMap(n => { const d = n.declaration || n; return d.id ? [d.id.name] : d.declarations.map(x => x.id.name); }));
const missing = names.filter(x => !found.has(x)); if (missing.length) throw new Error("not found in " + from + ": " + missing.join(", "));
// each node with the comment lines directly above it
const pieces = nodes.map(n => { let a = n.start; const before = src.slice(0, a), lines = before.split("\n"); lines.pop();
  while (lines.length && /^\s*\/\//.test(lines[lines.length - 1])) { a -= lines[lines.length - 1].length + 1; lines.pop(); }
  return [a, n.end]; });
const text = pieces.map(([a, b]) => src.slice(a, b)).join("\n");
for (const [a, b] of [...pieces].reverse()) src = src.slice(0, a) + src.slice(b).replace(/^[ \t]*\n/, "");
writeFileSync("src/" + from, src.replace(/\n{3,}/g, "\n\n"));
let dst = existsSync("src/" + to) ? readFileSync("src/" + to, "utf8") : "";
const i = dst.indexOf("\n// start-up: run by main.js");
dst = i >= 0 ? dst.slice(0, i) + "\n" + text + "\n" + dst.slice(i) : dst.replace(/\s*$/, "\n") + text + "\n";
writeFileSync("src/" + to, dst);
console.log(`moved ${nodes.length} declarations (${[...found].join(", ")}) from ${from} to ${to}`);

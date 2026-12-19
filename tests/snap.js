// Compares a value with the saved snapshot in tests/snapshots/<name>.json.
// UPDATE=1 (npm run test:update) saves the current value instead. A mismatch lists the first differences, path by path.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
const DIR = "tests/snapshots";
function diffs(a, b, path = "", out = []){
  if (out.length >= 15) return out;
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === "object" && typeof b === "object"){
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], path + "/" + k, out);
  } else if (typeof a === "string" && typeof b === "string" && (a.includes("\n") || b.includes("\n"))){
    // long text (a popup, a summary): the first line that differs
    const x = a.split("\n"), y = b.split("\n"); let i = 0; while (i < x.length && x[i] === y[i]) i++;
    out.push(`${path} line ${i + 1}: saved ${JSON.stringify(x[i] ?? "(no line)")}, now ${JSON.stringify(y[i] ?? "(no line)")}`);
  } else out.push(`${path}: saved ${JSON.stringify(a)}, now ${JSON.stringify(b)}`);
  return out;
}
export function matchSnapshot(name, value){
  // one line per field of each entry, so a change shows as a changed line
  const file = `${DIR}/${name}.json`, text = (Array.isArray(value)
    ? "[\n" + value.map(e => " {\n" + Object.entries(e).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n }").join(",\n") + "\n]"
    : JSON.stringify(value, null, 1)) + "\n";
  if (process.env.UPDATE || !existsSync(file)){ mkdirSync(DIR, { recursive: true }); writeFileSync(file, text); return []; }
  const saved = JSON.parse(readFileSync(file, "utf8")), now = JSON.parse(text);
  // a list of chapter entries: name each difference by its chapter ("Ch. 203 (9 yrs 7 mo) basic/0/1: …")
  if (Array.isArray(saved) && Array.isArray(now)){
    const out = [];
    if (saved.length !== now.length) out.push(`number of entries: saved ${saved.length}, now ${now.length}`);
    for (let i = 0; i < Math.max(saved.length, now.length) && out.length < 15; i++)
      diffs(saved[i], now[i], "", []).forEach(d => out.push(`${(now[i] || saved[i]).point} ${d.slice(1)}`));
    return out.slice(0, 15);
  }
  return diffs(saved, now);
}

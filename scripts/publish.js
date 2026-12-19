// After "vite build": copies the built page (dist/page.html) to the repo root as tracker-claude.html (the file the site serves).
// With --check: only compares them, and fails if the root file is not what the sources build to.
import { readFileSync, writeFileSync } from "node:fs";
const built = readFileSync("dist/page.html", "utf8");
if (process.argv.includes("--check")){
  const cur = readFileSync("tracker-claude.html", "utf8");
  if (cur !== built){ console.error("tracker-claude.html does not match the sources: run npm run build"); process.exit(1); }
  console.log("tracker-claude.html matches the sources");
} else { writeFileSync("tracker-claude.html", built); console.log("built tracker-claude.html (" + built.length + " characters)"); }

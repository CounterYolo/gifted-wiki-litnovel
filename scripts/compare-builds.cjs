// Developer tool (not part of the tracker): compares what the page shows between the committed build (HEAD) and the
// current tracker-claude.html, for the parts the tests don't cover: switching characters, a #ch- link, every tab of the
// Skills, Spells and Skill Seeds sections, and the comparison view in all four stat modes with its tabs clicked.
// Run after npm run build: NODE_PATH=$(npm root -g) node scripts/compare-builds.cjs   (prints "same" or what differs)
const { chromium } = require("playwright");
const { execSync } = require("node:child_process");
const { writeFileSync } = require("node:fs");
writeFileSync("/tmp/old-tracker.html", execSync("git show HEAD:tracker-claude.html"));
async function look(b, file){
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } }), errs = [], out = {};
  p.on("pageerror", e => errs.push(e.message));
  await p.route(/^https?:\/\//, r => r.abort());
  const text = sel => p.evaluate(s => document.querySelector(s).innerText, sel);
  await p.goto("file://" + file); await p.waitForTimeout(1200);
  for (const c of ["kalin", "vana", "bastian"]){ await p.selectOption("#charName", c); await p.waitForTimeout(600); out["status " + c] = await text("#stats"); }
  await p.evaluate(() => { location.hash = "#ch-150"; }); await p.waitForTimeout(800); out["#ch-150"] = await text("#stats");
  await p.evaluate(() => { location.hash = ""; }); await p.waitForTimeout(800);
  for (const d of ["spells", "seeds", "aas", "nonactive", "rift"]) await p.evaluate(d => { const x = document.querySelector(`details[data-d="${d}"]`); if (x) x.open = true; }, d);
  for (const g of ["skillTabs", "spellTabs", "seedTabs", "aaTabs", "pathTabs", "riftTabs"])
    for (const bt of await p.$$(`#${g} button`)){ if (!(await bt.isVisible())) continue; await bt.click(); await p.waitForTimeout(150);
      out[`${g} ${await bt.getAttribute("data-t")}`] = await text("#stats"); }
  for (const m of ["full", "official", "separated", "consolidated"]){
    await p.evaluate(() => { location.hash = ""; }); await p.waitForTimeout(300); await p.click(`#statMode button[data-s="${m}"]`);
    await p.evaluate(() => { location.hash = "#compare"; }); await p.waitForTimeout(700);
    // the tabs redraw when clicked: find each one again by its name
    const tabs = await p.$$eval("#cmp [data-ptab], #cmp [data-stab]", bs => bs.map(x => x.dataset.ptab ? `[data-ptab="${x.dataset.ptab}"]` : `[data-stab="${x.dataset.stab}"]`));
    for (const t of [...new Set(tabs)]){ const bt = await p.$("#cmp " + t); if (bt){ await bt.click(); await p.waitForTimeout(120); } }
    out["comparison " + m] = await text("#cmp"); }
  await p.close(); return { out, errs };
}
(async () => {
  const b = await chromium.launch();
  const A = await look(b, "/tmp/old-tracker.html"), B = await look(b, process.cwd() + "/tracker-claude.html");
  await b.close();
  const diff = Object.keys({ ...A.out, ...B.out }).filter(k => A.out[k] !== B.out[k]);
  console.log(diff.length ? "DIFFERENT: " + diff.join(", ") : "same (" + Object.keys(A.out).length + " views)");
  console.log("page errors:", B.errs.length ? B.errs : "none", A.errs.length ? "(old build had: " + A.errs.join("; ") + ")" : "");
})();

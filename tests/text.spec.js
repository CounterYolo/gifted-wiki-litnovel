// 4b: the text of every popup and every chapter / age summary (SPEC sections 2 to 8), for each character.
// Popups: at the latest chapter, plus Bastian at his last entry before Ch. 189 (before Realm Paragon). Summaries: the whole log, both summary views.
import { test, expect } from "@playwright/test";
import { openTracker, useChar } from "./load.js";
import { matchSnapshot } from "./snap.js";

// picks the last chapter entry before chapter n, or the latest entry when n is null
async function goTo(page, before){
  await page.evaluate(n => { let i = POINTS.length - 1; if (n != null) i = POINTS.findLastIndex(p => p.end && (p.last ?? p.ch) < n);
    if (i < 0) throw new Error("no picker entry before Ch. " + n); sel.value = i; render(i); }, before ?? null);
}

// every item that has details at the chosen point, as "kind|name"
const ALL_KEYS = () => {
  const cut = curCut(), D = hist()[cut], ca = castableAff(D), keys = [];
  const add = (kind, names) => names.forEach(n => keys.push(kind + "|" + n));
  add("basic", BASIC);
  add("aa", D.aaEarned);
  add("body", D.body.map(b => b[0]));
  add("boon", D.boons);
  add("path", [...new Set([...Object.keys(D.psteps || {}), ...D.available, ...D.completed, ...D.dormant])]);
  add("skill", [...new Set([...D.skills.items.map(s => s[0]), ...formerSkills(cut).map(f => f.name)])]);
  add("seed", seedList(cut).map((x, i) => i));
  add("spell", Object.keys(spellHist(cut)));
  add("aff", D.affinity.items.map(a => a[0]));
  add("equiv", Object.entries(ca).filter(([, a]) => a.via).map(([n]) => n));
  add("rift", riftList(cut).map(x => x.key));
  add("ach", D.achievements.map((a, i) => i));
  add("slots", ["skill", "aa", "affinity"]);   // the slot counts that open details (Active Paths has none)
  document.querySelectorAll("#statsBox [data-st]").forEach(r => { const [k, v] = r.dataset.st.split(":"); keys.push(k + "|" + v); });
  if (D.unHeld) keys.push("stat|unheld");
  return keys;
};

// the text a popup shows (as the browser lays it out), one line per line
async function popupTexts(page){
  return page.evaluate(keysFn => {
    const keys = eval(keysFn)(), box = document.createElement("div");
    box.className = "infopop"; box.style.cssText = "position:absolute;left:-9999px;top:0;width:560px";
    document.getElementById("tracker").appendChild(box);
    const out = keys.map(key => { const [kind, name] = key.split("|"); box.innerHTML = `<div class="ifbody">${infoHTML(kind, name)}</div>`;
      return { key, text: box.innerText.replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim() }; });
    box.remove(); return out;
  }, "(" + ALL_KEYS.toString() + ")");
}

// the log in one summary view, every group opened
async function logText(page, mode){
  return page.evaluate(m => { setLogMode(m); document.querySelectorAll("#history details").forEach(d => d.open = true);
    return [...document.querySelectorAll("#history > details")].map(d => d.innerText.replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim()); }, mode);
}

for (const key of ["bastian", "kalin", "vana"]){
  test(`popups: ${key}`, async ({ page }) => {
    const errors = await openTracker(page);
    await useChar(page, key);
    const out = [];
    for (const at of key === "bastian" ? [null, 189] : [null]){
      await goTo(page, at);
      const label = await page.evaluate(() => sel.selectedOptions[0].textContent);
      (await popupTexts(page)).forEach(p => out.push({ point: `${label}: ${p.key}`, text: p.text }));
    }
    expect(errors, "page errors").toEqual([]);
    expect(out.filter(p => /Couldn't build these details/.test(p.text)).map(p => p.point), "popups that failed to build").toEqual([]);
    expect(matchSnapshot(`popups-${key}`, out), "differences from the saved snapshot").toEqual([]);
  });

  test(`summaries: ${key}`, async ({ page }) => {
    const errors = await openTracker(page);
    await useChar(page, key);
    await goTo(page, null);
    const out = [];
    for (const mode of ["summary", "age"]) (await logText(page, mode)).forEach(t => out.push({ point: `${mode}: ${t.split("\n")[0]}`, text: t }));
    expect(errors, "page errors").toEqual([]);
    expect(matchSnapshot(`summaries-${key}`, out), "differences from the saved snapshot").toEqual([]);
  });
}

// 4c: layout rules (SPEC 2.6, 6.6, 8.2, 9.2 to 9.4), at desktop and phone width, at the latest chapter.
// Everything is compared with its siblings (edges, widths, sizes), not with fixed pixel values,
// so the checks hold whatever font the computer has.
import { test, expect } from "@playwright/test";
import { openTracker } from "./load.js";

const WIDTHS = { desktop: { width: 1400, height: 900 }, phone: { width: 390, height: 844 } };
const MODES = ["full", "official", "separated", "consolidated"];
const TOL = 0.75;   // px: sub-pixel rounding only

// measurements made in the page: right edges of each row's main number, bracket boxes, the bold values in Full, font sizes
const MEASURE = () => {
  const textRight = el => { // right edge of the row's own number (not the bracket box, "+", XP note or BWA/BMC figure)
    const skip = n => n.parentElement.closest(".xb,.gxp,.gxw,.vplus,.bmc");
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, last = null;
    while ((n = w.nextNode())) if (n.textContent.trim() && !skip(n)) last = n;
    if (!last) return null; const r = document.createRange(); r.selectNodeContents(last); return r.getBoundingClientRect().right; };
  const sec = id => [...document.querySelectorAll(`#${id} .row:not(.empty)`)].filter(row => row.getClientRects().length).map(row => {   // shown rows only
    const v = row.querySelector(".v"), xb = row.querySelector(".xb"), xbb = row.querySelector(".xbb");
    return { name: row.querySelector(".nm")?.textContent.trim(), num: textRight(v), vRight: v.getBoundingClientRect().right,
      xb: xb && { w: xb.getBoundingClientRect().width, right: xb.getBoundingClientRect().right },
      xbb: xbb && xbb.getBoundingClientRect().right, font: getComputedStyle(v).fontSize }; });
  return { basic: sec("basic"), advanced: sec("advanced"), affinity: sec("affinity"), body: sec("body"),
    overflow: document.documentElement.scrollWidth - innerWidth };
};
const spread = xs => { const v = xs.filter(x => x != null); return v.length ? Math.max(...v) - Math.min(...v) : 0; };

for (const [wName, size] of Object.entries(WIDTHS)){
  test.describe(`layout at ${wName} width`, () => {
    test.use({ viewport: size });

    test("stat modes: numbers and bracket boxes line up, same text size in every mode", async ({ page }) => {
      const errors = await openTracker(page);
      const fonts = {};
      for (const mode of MODES){
        await page.evaluate(m => setStatMode(m), mode);
        const m = await page.evaluate(MEASURE);
        for (const id of ["basic", "advanced"]){
          const rows = m[id], where = `${mode}, ${id}`;
          expect(rows.length, `${where}: rows`).toBeGreaterThan(0);
          // the row's number: every row's right edge the same (in Full, Gifted's value is in the bracket box instead)
          expect(spread(rows.map(r => r.num)), `${where}: numbers' right edges`).toBeLessThanOrEqual(TOL);
          // bracket boxes: all the same width and right edge (Consolidated has none)
          const boxes = rows.map(r => r.xb).filter(Boolean);
          if (mode !== "consolidated"){
            expect(boxes.length, `${where}: every row has a bracket box`).toBe(rows.length);
            expect(spread(boxes.map(b => b.w)), `${where}: bracket box widths`).toBeLessThanOrEqual(TOL);
            expect(spread(boxes.map(b => b.right)), `${where}: bracket box right edges`).toBeLessThanOrEqual(TOL);
          }
          // Full: the bold value without the boost lines up on every row, Gifted's included
          if (mode === "full") expect(spread(rows.map(r => r.xbb)), `${where}: bold values' right edges`).toBeLessThanOrEqual(TOL);
          fonts[where] = [...new Set(rows.map(r => r.font))];
        }
      }
      // one text size for every mode (the Full-mode mistake: it came out smaller)
      expect(new Set(Object.values(fonts).flat()).size, `text sizes: ${JSON.stringify(fonts)}`).toBe(1);
      expect(errors).toEqual([]);
    });

    test("affinities and body features: numbers line up, with BWA / BMC shown and hidden", async ({ page }) => {
      await openTracker(page);
      for (const on of [false, true]){
        await page.evaluate(v => { for (const id of ["showBwa", "showCast", "showBmc"]){ const c = $(id); if (c.checked !== v) c.click(); } }, on);
        const m = await page.evaluate(MEASURE);
        for (const id of ["affinity", "body"]){
          expect(m[id].length, `${id}: rows`).toBeGreaterThan(0);
          expect(spread(m[id].map(r => r.num)), `${id} (checkboxes ${on ? "on" : "off"}): numbers' right edges`).toBeLessThanOrEqual(TOL);
        }
      }
    });

    test("nothing wider than the screen", async ({ page }) => {
      await openTracker(page);
      for (const mode of MODES){ await page.evaluate(m => setStatMode(m), mode);
        expect((await page.evaluate(MEASURE)).overflow, `${mode}: page wider than the screen by`).toBeLessThanOrEqual(0); }
    });

    test("popups stay inside the grey panel and fit their text", async ({ page }) => {
      await openTracker(page);
      await page.evaluate(() => setInfoMode("popup"));
      const items = ["#basic .row", "#advanced .row", "#paths .path", "#skills .path", "#affinity .row", "#body .row", "#unHeld .hasinfo"];
      for (const s of items){
        const el = page.locator(s).first(); if (!(await el.count()) || !(await el.isVisible())) continue;
        await el.scrollIntoViewIfNeeded(); await el.click();
        const r = await page.evaluate(() => { const p = document.querySelector(".infopop"); if (!p) return null;
          const a = p.getBoundingClientRect(), box = (POPFOR.closest(".sheet,.cbox,.log,.howpanel") || document.getElementById("tracker")).getBoundingClientRect();
          return { sheet: p.classList.contains("sheet"), l: a.left, r: a.right, w: a.width, bl: box.left, br: box.right, vw: innerWidth, vh: innerHeight, t: a.top, b: a.bottom }; });
        expect(r, `${s}: popup opened`).not.toBeNull();
        if (wName === "phone"){ expect(r.sheet, `${s}: a sheet across the bottom at phone width`).toBe(true); expect(r.b).toBeLessThanOrEqual(r.vh + TOL); }
        else {
          expect(r.l, `${s}: popup left edge inside the panel`).toBeGreaterThanOrEqual(r.bl - TOL);
          expect(r.r, `${s}: popup right edge inside the panel`).toBeLessThanOrEqual(r.br + TOL);
          expect(r.w, `${s}: popup width`).toBeLessThanOrEqual(560 + TOL);
          expect(r.t, `${s}: popup on screen`).toBeGreaterThanOrEqual(0); expect(r.b).toBeLessThanOrEqual(r.vh + TOL);
        }
        await page.keyboard.press("Escape");
      }
    });
  });
}

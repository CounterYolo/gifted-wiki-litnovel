// 4a: the numbers at every chapter-picker entry, for each character (SPEC sections 2 to 7).
import { test, expect } from "@playwright/test";
import { openTracker, useChar } from "./load.js";
import { matchSnapshot } from "./snap.js";

for (const key of ["bastian", "kalin", "vana"]){
  test(`numbers: ${key}`, async ({ page }) => {
    const errors = await openTracker(page);
    await useChar(page, key);
    const data = await page.evaluate(() => POINTS.map(P => {
      const cut = P.cut, D = hist()[cut], xb = excBoon(cut), ca = castableAff(D);
      return {
        point: P.label,
        name: D.name, class: D.class,
        basic: D.basic, unallocatedHeld: D.unHeld || 0,
        aaSlotted: D.advanced, aaEarned: D.aaEarned, aaValues: D.aaVal,
        aaCounts: { earned: aaEarnedCount(cut), evolved: aaEvolvedCounted(cut).length },
        realmParagon: xb && { pct: xb.pct, amount: xb.amt, from: xb.gname, rating: xb.gval },
        affinity: D.affinity,
        castable: Object.fromEntries(Object.entries(ca).map(([n, a]) => [n, [a.grade, a.v, a.via || null, a.plus || false]])),
        body: D.body, boons: D.boons,
        paths: { active: D.paths, dormant: D.dormant, completed: D.completed, closed: D.closed || [], available: D.available,
                 types: D.ptypes, tiers: D.ptiers, steps: D.psteps },
        rift: riftList(cut).map(x => [x.name, x.kind, x.doneK ? "completed" : "active", x.tier]),
        skills: D.skills,
        spells: D.spells, distinctSpells: distinctSpells(cut).length,
        seeds: seedList(cut).map(x => [x.label, x.ch, x.state]),
        achievements: D.achievements.length,
      };
    }));
    expect(errors, "page errors").toEqual([]);
    const d = matchSnapshot(`numbers-${key}`, data);
    expect(d, "differences from the saved snapshot").toEqual([]);
  });
}

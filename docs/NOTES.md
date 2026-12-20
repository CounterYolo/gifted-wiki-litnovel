# Tracker notes (rebuilt 2026-12-10 after the working folder was lost)

## STANDING RULES: read before any tracker or sheet change
- Never modify the Google Sheet. Give paste files instead: columns A–K only, Arial 10, wrap text on, no merged cells.
- One tracker file only (tracker.html). Demo or test copies are separate files.
- Keep `<meta name="robots" content="noindex, nofollow">`.
- No deception: anything unchecked is labelled unchecked. Report discrepancies; never hide them.
- Never write "per the user", "according to the user" or similar anywhere.
- Use ":" not em dashes. A plain "-" marks empty spots.
- The user is colour-deficient: never rely on colour alone.
- Every change to a value shows in the tracker as its own line, credited to the row(s) it came from. Never fold or skip a change. After a data change, check the popups line by line, not only the totals.
- Path completion steps (Basic / Advanced / Elite) go in column J only.

## STANDING RULE: styles
- A new mode or variant starts as a copy of its sibling's markup and classes; only the asked-for difference changes.
- Search tracker.html for a class name before using or adding it; don't reuse a name that already has rules.
- When something is replaced, delete its old CSS/JS in the same change.
- After a style change, compare computed size, weight, colour and right edge with the sibling (Playwright), desktop and phone width.
- Full / Official / Separated / Consolidated all use the one .xb bracket style; Full only swaps bold (.xbfull / .xbb).

## Sheet conventions the tracker reads
- Held unallocated: G "Unallocated +N (not yet allocated)"; placing it: G "Allocated +N (X +a, Y +b)".
- Renames: K "Renamed: Path of A to Path of B".
- Dormant without losing steps (Favoured Completionist): K "Unslotted (steps kept): Path of X".
- AA slotted: K "Slotted: <AA name>".
- Seeds given away: D "Skill Seed (Type) (Grade) given to <whom>", Notes = what for. Sold: Notes "<Grade> <Type> skill seed sold ... auction".
- Steps gained all at once over several tier rows: Notes "Path of X steps gained all at once".
- Step source: Notes "Path of X steps from: ...".

## Known open items
- Strength/Stamina: status sheets from Ch. 140 on show Strength +1 / Stamina -1 vs the reward text (Ch. 137 Axes VIII reward checked: sheet is right). User: ignore.
- 2026-12-10: only the first evolution from an AA counts as an evolution (author's rule). Stealth → Third Hand (after Stealth → Invisible Presence) is not counted in Evolved (tab, Misc. Statistics, chapter summary); Third Hand still counts as a new AA earned.
- openpyxl: ws.cell(r,c,None) does NOT clear a cell. When moving or overwriting rows, set cell.value explicitly, then audit every column of every changed row before sending.
- Step sources ("Path of X steps from:") are only taken from notes in the same chapter as the step change.
- 2026-12-10: Poison (Shadow+Water) and Blood (Life+Water) added to the combined affinities. Bastian is expected to get Water next, by an affinity acquisition potion, starting at Weak 100; Poison and Blood then show in the Castable list automatically. Tested with a throwaway copy (Water Weak 100): Poison Strong 142 (51.66 BWA), Blood Weak 120 (1.5 BWA).
- 2026-12-11: seed "given" rows match the type singular or plural ("Swords" finds "Sword"). A given row that matches no seed is listed as "Not matched" under the Skill Seeds list and in that chapter summary, never skipped. Each relinquished seed remembers its row (relK) for the summary.
- 2026-12-16: body feature raised by an unstated amount: K "Spirit Masking increased: amount not stated". Shows "143+" on the sheet, a popup line "(increased, amount not stated)" and "Body features: X increased (amount not stated)" in the summary. The + clears when a later row gives the value; that change is credited to the earlier increase.
- 2026-12-16: same unstated-increase + for affinities: K "Shadow Affinity increased: amount not stated". The + also carries to its BWA and to any combined affinity built from it (Dream, Poison, Blood…), until a later row gives the value.
- 2026-12-16: chapter summary Stats now includes held Unallocated ("Unallocated +N (not yet allocated)"); placing them shows as the attribute's own increase. A value and an unstated increase on the same row: popup line carries the +, summary says "(at least: amount not stated)".
- Ch. 200 Spirit Masking: chapter gives no amount; recorded as 144 + "increased: amount not stated" (user's instruction: at least +1).
- 2026-12-16: Spider Grip keeps its older Details description (likely the Ch. 97 seed option text). User is asking the author whether a skill can have 2 descriptions; if so a v2 with the Ch. 202 wording will be added. The Ch. 202 text is in row 368 Notes.
- 2026-12-17: Spider Grip v2 is a separate skill entry (a different version, not an upgrade; unlike spell versions). Bastian row 368 gains "Skill: Spider Grip v2 (Greater)"; Details has a new row "Spider Grip v2" (inserted under Spider Grip, row 110) with the Ch. 202 text. Spider Grip (row 109) keeps the older text.
- 2026-12-18: GitHub repo CounterYolo/gifted-wiki-litnovel. The tracker lives on branch "tracker" (main holds other, unfinished wiki work: never touch main). ALL Claude work goes on branch "tracker-claude", copied from "tracker"; changes reach "tracker" only through a pull request the user reviews and merges. Claude never merges. Push access confirmed 2026-12-18.
- 2026-12-18: on branch tracker-claude, ALL changes go into tracker-claude.html (a working copy). tracker.html is never edited on that branch, so merging never overwrites the live tracker.
- 2026-12-18: Realm Paragon is decided once: path completed first = 20%; class gained first = 10% at 400–499 steps, 5% at 300–399, none below 300. A path not completed when the class is gained is listed as completed, "(closed: class gained)", and does not count as completed for the boon.
- 2026-12-18: the five Exceptionalism paths (Exceptionalism, Aether, Physical, Social, Academic Exceptionalism) are elite (tier III at most).
- 2026-12-18: chapter links: #ch-N opens Ch. N (was N-1).
- 2026-12-18: rift and dungeon paths are standalone and use no active path slots.
- 2026-12-18: the built-in copies of the sheet stay in the tracker.
- 2026-12-18: docs/SPEC.md is the full description of the tracker. Every change starts by updating it.
- 2026-12-18: the tracker is now built with Vite from src/ (docs/BUILD.md). Edit src/, run npm run build, commit sources and tracker-claude.html together. Never edit tracker-claude.html by hand.
- 2026-12-19: rewrite paused after 5f (see docs/PLAN.md "Resume here"). Developer tools: scripts/move.js, scripts/fix-imports.js, scripts/compare-builds.cjs.
- 2026-12-19: rewrite finished (5l). The build now writes tracker.html; tracker-claude.html is gone. Claude still works only on branch tracker-claude, edits src/, runs npm run build and npm test, and the user merges pull requests into tracker. The 2026-12-18 rule about working in tracker-claude.html is replaced by this.
- 2026-12-19: the pre-rebuild tracker is kept as tracker-old.html (an exact copy of the live tracker.html at 749c4ce), for history. Never edit it.
- 2026-12-19: branch tracker-old preserves the whole pre-rebuild tracker branch (commit 749c4ce: tracker.html, README.md, .nojekyll). Never push to it.
- 2026-12-19: tracker-old.html removed again: the branch tracker-old keeps the whole old version. Live branch stays named tracker (the rebuild reaches it by merging pull request #2); tracker-claude stays Claude's working branch.
- 2026-12-19 03:02: pull request #2 merged; tracker now has the rebuilt tracker (same files as tracker-claude). Future work: branch tracker-claude, pull requests into tracker.
- 2026-12-19: docs/PROCESS.md is the routine for every future addition (spec, tests, code, checks, pull request). Follow it for every request.
- 2026-12-20: Ch. 190 status row text says "age 9 yrs 8 mo" while its Age column is 9.58 (9 yrs 7 mo after the timeline correction). The tracker shows 9 yrs 7 mo from the Age column; the user is fine with the row text as is. Not an open item.

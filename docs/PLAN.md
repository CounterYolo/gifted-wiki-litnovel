# Tracker rebuild plan

Work happens only on branch `tracker-claude`, only in `tracker-claude.html` (and the files under `docs/` and, later, the source folder). `tracker.html` and the `tracker` and `main` branches are never edited. Changes reach `tracker` only through a pull request the user reviews and merges.

## How a session runs
- Start: pull `tracker-claude`, read this file and `docs/NOTES.md`, then do the next unchecked item.
- One chunk at a time. Before a chunk: say what it covers and roughly how big it is, and wait for the go-ahead.
- After a chunk: commit and push to `tracker-claude`, tick it off here, update "Where things stand", then report.
- "Stop" or "pause" from the user: finish or report the current chunk, push, and note any half-done work under "Where things stand".

## Where things stand
- Last finished: step 1 (SPEC.md complete, sections 1–10).
- Step 2 done with 1j (spec-first rule in NOTES and SPEC 10.5).
- Step 3 done: Vite builds tracker-claude.html from src/ (docs/BUILD.md).
- 4a done: tests/numbers.spec.js, npm test.
- 4b done: tests/text.spec.js (popups and summaries).
- 4c done: tests/layout.spec.js. Step 4 done: npm test runs 17 tests.
- 5a done: the script parts are modules (state.js, main.js, init() per part); tests run on a test build.
- 5b done: applyRow / applyStatus split into one reader per column / status kind; AA tiers, XP formula, seed grade order, reward sizes each kept once (engine.js).
- 5c done: paths.js and rift.js; path popup split into pieces; tools scripts/move.js and scripts/fix-imports.js. The Non-Active Paths drawer stays in render.js until 5i (drawer tabs share one declaration).
- 5d done: attributes.js (sheet rows, stat modes, Realm Paragon, Unallocated, basic popup).
- 5e done: skills.js; the unmatched-seed list is read through unmatchedSeeds(cut). The Skill Seeds drawer stays in render.js until 5i.
- 5f done: spells.js. The Spells drawer stays in render.js until 5i.
- Next: 5g (affinities and body features).
- Half-done: none.

## Usage log
Session and weekly usage, as the user reads it from the Usage page, before and after each chunk.

| Chunk | Session % before → after | Week % before → after | Notes |
|---|---|---|---|
| 0 Housekeeping | 23 → 24 | 12 → 12 (under 1) | done in the long original chat (large context); estimate was 1–3 session points |
| 1a Sheet | 24 → 30 | 12 → 13 | estimate 3–6 session points, about 1 week point |
| 1b Attributes | 30 → 35 | 13 → 14 | estimate 4–6; also covered two Realm Paragon fixes (thresholds, closed at class) |
| 1c Paths | 35 → 38 | 14 → 14 | estimate 6–9; includes the closed-path popup fix and the Exceptionalism list |
| 1d Skills and seeds | 38 → 39 | 14 → 14 | estimate 4–6 session points |
| 1e Spells | 39 → 41 | 14 → 14 | estimate 3–5 session points |
| 1f Affinities and body | 41 → 43 | 14 → 15 | estimate 5–7 session points |
| 1g AAs and boons | 43 → 44 | 15 → 15 | estimate 4–6 session points |
| 1h Popups and summaries | 44 → 47 | 15 → 15 | estimate 4–6; includes the #ch link fix |
| 1i Layout | 47 → 51 | 15 → 15 | estimate 4–6; includes the rift spec correction |
| 1j House rules | 51 → 52 | 15 → 16 | estimate 2–3; step 2 done with it |
| 3 Vite | 52 → 56 | 16 → 16 | estimate 8–14; came in at 4 (the split stayed byte-identical); includes the page.html rename |
| 4a Number tests | 56 → 59 | 16 → 16 | estimate 5–8 session points, 1–2 week points |
| 4b Popup and summary tests | 59 → 62 | 16 → 17 | estimate 5–8 session points, 1–2 week points |
| 4c Layout tests | 62 → 64 | 17 → 17 | estimate 5–8 session points, 1–2 week points |
| 5a Modules | 64 → 71 | 17 → 18 | estimate 8–12 session points |
| 5b Sheet reading | 71 → 74 | 18 → 18 | estimate 8–12 session points |
| 5c Paths | 74 → 81 | 18 → 19 | estimate 5–8; over because of the two tools |
| 5d Attributes | 81 → 83 | 19 → 19 | estimate 5–8 session points |
| 5e Skills and seeds | 83 → 85 | 19 → 19 | estimate 4–6 session points |
| 5f Spells | 85 → ? | 19 → ? | estimate 3–5 session points |

## Checklist

### 0. Housekeeping
- [x] Project notes moved into the repo as `docs/NOTES.md`
- [x] This plan added as `docs/PLAN.md`

### 1. Spec (`docs/SPEC.md`), describes the current tracker; no tracker changes
- [x] 1a Sheet: tabs, columns A–K, row types and every phrase the tracker reads
- [x] 1b Attributes: basic, Unallocated (held / allocated), Realm Paragon, stat modes
- [x] 1c Paths: tiers, steps, active / dormant / completed, renames, steps kept, "+" marker, step sources
- [x] 1d Skills and skill seeds
- [x] 1e Spells and versions
- [x] 1f Affinities, combined affinities, BWA, body features, "+" increases
- [x] 1g AAs, evolutions, boons
- [x] 1h Popups and chapter summaries
- [x] 1i Layout and display rules (sheet, dropdowns, comparison tab, alignment, phone width)
- [x] 1j House rules (writing, colour, paste-file format, branch rules)

### 2. Every later change starts with the spec
- [x] Standing rule recorded in `docs/NOTES.md` (and SPEC 10.5)

### 3. Vite
- [x] 3a Split `tracker-claude.html` into source files; Vite builds one `tracker-claude.html`
- [x] 3b Check the built file behaves exactly like the original (the build is byte-for-byte identical to the file it was split from; `npm run check` keeps it so)

### 4. Tests
- [x] 4a Snapshots of every chapter's numbers for Bastian, Kalin, Vana
- [x] 4b Snapshots of popups and chapter summaries
- [x] 4c Layout checks (alignment, sizes, phone width)

### 5. Rewrite, one area per chunk (the last step; each chunk ends with all tests passing)
- [x] 5a Modules: the script parts become real modules that say what they use from each other (no behaviour change)
- [x] 5b Sheet reading: split the two longest functions into one reader per column; remove duplicates
- [x] 5c Paths: engine, lists, popup
- [x] 5d Attributes: incl. Realm Paragon and stat modes
- [x] 5e Skills and seeds
- [x] 5f Spells
- [ ] 5g Affinities and body features
- [ ] 5h AAs and boons
- [ ] 5i Popups, log and summaries
- [ ] 5j Comparison view
- [ ] 5k Styles: unused rules out; the hidden "Since this status screen" box out
- [ ] 5l Finish: the build writes tracker.html, tracker-claude.html removed, final pull request to the user

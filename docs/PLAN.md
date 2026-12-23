# Tracker rebuild plan

Work happens only on branch `tracker-claude`: the tracker is edited in `src/` and built into `tracker.html` (`docs/BUILD.md`). Until step 5l Claude worked in a copy, `tracker-claude.html`. Changes reach `tracker` only through pull requests the user merges.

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
- 5g done: affinity.js (lists, castable / BWA maths, popups, checkboxes).
- 5h done: aas.js. The AA Info drawer stays in render.js until 5i; aaOrder stays in engine.js (sheet order rules).
- 5i done: each drawer (Non-Active Paths, AA Info, Skill Seeds, Spells) with its tab setting is in its area's part; details.js split into history.js, details-tab.js and popups.js; log.js unchanged (already its own part).
- 5j done: renderCmp builds the page from four section functions; dead branch (showC) removed; fetchChar to picker.js, alignRift to render.js, alignBrand to views.js.
- 5k done: 23 unused style rules and the hidden box removed (page.css, the wiki theme, left as is); screenshots identical at 1400 and 390 px, status and comparison.
- 5l done: the build writes tracker.html; tracker-claude.html removed; pull request opened from tracker-claude into tracker for the user to review and merge.
- Pull request #2 merged by the user 2026-12-19 03:02 (merge commit 06c3016): the rebuilt tracker is live on `tracker`. The old branch is kept as `tracker-old`.
- **The plan is finished.** From now on every change follows `docs/PROCESS.md`.

## Resume here (read first after any pause)

1. **Repo:** `/home/claude/gifted-wiki-litnovel`, branch `tracker-claude` (shallow clone; push with `git -c push.negotiate=true push origin tracker-claude`). If the folder is gone: attach CounterYolo/gifted-wiki-litnovel, clone branch `tracker-claude`, `npm install`. The browser for tests is in /opt/pw-browsers; elsewhere `npx playwright install chromium`.
2. **Read:** `docs/NOTES.md` (standing rules), `docs/SPEC.md` (what the tracker does), `docs/BUILD.md` (files and commands), this file.
3. **How each chunk runs:** say what it covers and its estimated size; wait for go; afterwards commit, push, tick it here and log the usage the user reports. Never edit `tracker.html`; never merge.
4. **How a rewrite chunk is done (5g to 5k), no behaviour change unless the spec says so:**
   - Move code: `node scripts/move.js js/from.js js/to.js name1 name2 …`, then `node scripts/fix-imports.js`.
   - A part may only assign its own `let` values. Values several parts change are in `src/js/state.js` (`app.X`). Start-up lines that assign a moved `let` move with it into the new part's `init()`, and `src/main.js` calls that `init()` where the old part's start-up ran (see `initAttributes`, `initSkills`, `initRift`).
   - Check: `npm run build`, `npx vite build --mode test`, `npx playwright test` (17 tests), then `NODE_PATH=$(npm root -g) node scripts/compare-builds.cjs` (compares with the last commit across 23 views the tests don't cover; must say "same" and "page errors: none").
   - Update the file table in `docs/BUILD.md`, tick the chunk here, commit (with the Co-Authored-By / Claude-Session lines), push.
5. **What is left, with where the code is now:**
   - **5g Affinities and body features** → new `affinity.js`: from render.js `castableAff`, `AFF_ORDER`, `affFor`, `UNASP`, `affAmt`, `affFromAmt`, `bmaOf`, `GRADE_AFF`, and the affinity + body list part of `renderStats` (after `renderAttributes(D)`); from details.js `infoAff`, `infoEquiv`, `infoBody`, `bodySrc`. The BWA / Castable / BMC checkbox start-up lines: find them with `grep -n showBwa src/js/*.js`.
   - **5h AAs and boons** → `aas.js`: `aaEarnedList`, `aaEarnedCount`, `aaEvolved`, `aaEvolvedCounted`, `aaIsSecondEvo`, `aaWhen`, `aaTierInfo` (render.js); `aaLineage`, `aaPct`, `aaTierFromDetails`, `infoAA`, `boonBonuses`, `boonAt`, `boonPart`, `splitNote`, `boonExtra`, `infoBoon` (details.js).
   - **5i Popups, log, drawers:** `renderDrawers` and its tab values are in render.js; the tab values share one declaration `export let SPELLTAB, LASTS, SEEDTAB, PATHTAB, AATAB` (split it when the drawers move). Popup framework in details.js (`openInfo`, `closeInfo`, `placePop`, `markInfo`, `infoHTML`, `descPH`, `series`, `seriesTable`…). The Non-Active Paths, Skill Seeds and Spells drawers move here or to their area's part.
   - **5j Comparison view:** compare.js.
   - **5k Styles:** remove unused CSS; remove the hidden "Since this status screen" box (`#since` in src/page.html and the line that hides it). That box removal is in SPEC 9.6 as planned.
   - **5l Finish:** the build writes `tracker.html` (publish.js, tests' check), `tracker-claude.html` is deleted, one pull request to `tracker` for the user to review and merge.
6. **Usage so far:** estimates have been close or high except 5c (tools). Before starting a chunk whose high estimate would pass about 92% of the session, say so.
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
| 5f Spells | 85 → 86 | 19 → 19 | estimate 3–5 session points; session paused here (2026-12-19 00:26) |
| 5g Affinities and body | new session → 7 | 19 → 20 | estimate 4–6; includes reloading the conversation after the reset |
| 5h AAs and boons | 7 → 8 | 20 → 20 | estimate 4–6 session points |
| 5i Popups and drawers | 8 → 11 | 20 → 21 | estimate 6–9 session points |
| 5j Comparison view | 11 → 14 | 21 → 21 | estimate 3–5 session points |
| 5k Styles | 14 → 18 | 21 → 21 | estimate 4–7 session points |
| 5l Finish | 18 → 20 | 21 → 22 | estimate 3–5 session points |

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
- [x] 5g Affinities and body features
- [x] 5h AAs and boons
- [x] 5i Popups, log and summaries
- [x] 5j Comparison view
- [x] 5k Styles: unused rules out; the hidden "Since this status screen" box out
- [x] 5l Finish: the build writes tracker.html, tracker-claude.html removed, final pull request to the user

## Patreon / Royal Road versions (started 2026-12-22)

Goal: Ellake's $10 and $50 patrons see everything (current header, the spreadsheet as a page inside the tracker); everyone else sees chapters up to the latest Gifted chapter on Royal Road, with a "Sign in with Patreon to get all current chapters" button where the Spreadsheet link was, and a "$10+ is required" message for patrons below that. A free Cloudflare Worker checks Patreon (rechecked daily), reads the Royal Road RSS hourly (keeps the last number if it fails), and sends only the allowed chapters. The tracker stays on GitHub Pages at the same link.

Decided:
- Two repos: a private one with everything (sources, tests, docs, history) and a clean public one with the same name holding only the built tracker page (no paid plan; switching repos takes the site offline for a few minutes: warn first).
- The user keeps editing the Google Sheet as now; the Worker reads it through its own Google address (service account) once link sharing is off.
- Wiki work on main stays private, untouched.
- Royal Road chapter numbers = sheet chapter numbers.
- Details tab rows go only when a visible row mentions them (no chapter column there).

Chunks (reordered 2026-12-22: Patreon last, since Ellake registers the client on his own campaign): B spec; C Worker (sheet read privately, hourly Royal Road check, chapters up to Royal Road; patron part stubbed); D tracker changes; E tests on private data; F repo switch and sheet sharing off (the leak stops here: everyone sees Royal Road chapters until G); G Patreon sign-in once Ellake sends the Client ID and Secret (tier check, $10+ message, spreadsheet page).

Where it stands:
- Cloudflare account made; workers.dev subdomain `counteryolo`; Worker `gifted-tracker` deployed (Hello World) at https://gifted-tracker.counteryolo.workers.dev
- Patreon only lets creators register clients, so Ellake is registering the client (redirect URI https://gifted-tracker.counteryolo.workers.dev/callback, API v2). Waiting for him to send the user the Client ID and Secret privately.
- Chunk B done: SPEC section 11 (two versions), 1.1 and 10.1 point to it.
- Chunk C in progress: Google part done (project neon-mesh-190120, Sheets API on, service account tracker-reader@neon-mesh-190120.iam.gserviceaccount.com shared as Viewer on the sheet, JSON key downloaded by the user). Worker code in worker/worker.js, tested (worker/worker.test.mjs, run with TABS_JSON pointing at a private sheet export). Next: user sets up KV namespace + binding TRACKER_KV, secret GOOGLE_SA_KEY, hourly cron, pastes the code.
- Next: chunk C (Worker). Royal Road fiction 181303 (link already in the tracker). Sheet reads reused for 30 seconds (user's choice). Needs from the user: creating the Worker's Google address (walkthrough in chunk C). Chunk G later: Client ID to Claude; the user puts the Secret into Cloudflare (Worker settings, as an encrypted secret named PATREON_CLIENT_SECRET); Claude gives the test Worker code; the user signs in; check that Ellake's campaign and the user's tier show. If not: stop and tell the user.

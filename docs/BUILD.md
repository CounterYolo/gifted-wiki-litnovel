# Building the tracker

The tracker is edited as source files in `src/` and built into one page, `tracker.html`, which is what the site serves. Never edit the built file by hand: the next build overwrites it.

## Files

| Path | What it is |
|---|---|
| `tracker-old.html` | The tracker before the rebuild, kept unchanged for history (not built from `src/`) |
| `src/page.html` | The frame of the page: head, markup, `<!--#include … -->` lines for the two stylesheets, and the script entry (not a working tracker on its own) |
| `src/main.js` | The script entry: loads every part, then runs each part's `init()` (its start-up code) in the original order |
| `src/js/state.js` | The values several parts change: character shown, its rows, picker entries, path types, status history |
| `src/js/test-hook.js` | Test build only: lets the tests read the tracker's workings. Left out of the real tracker |
| `src/styles/page.css` | Shared wiki theme (top bar, colours, fonts) |
| `src/styles/tracker.css` | The tracker's styles (all scoped to `#tracker`) |
| `src/js/settings.js`, `settings-details.js` | Sheet addresses, merged chapters, combined affinities |
| `src/data/bastian.js`, `details.js`, `kalin.js`, `vana.js` | Built-in copies of the four sheet tabs (used when the sheet can't be reached) |
| `src/js/helpers.js` | Grade scales, capacity maths, small helpers |
| `src/js/engine.js` | Reads the sheet rows into the status at each row: one reader per column (`applyRow`) and per kind of status line (`applyStatus`); also the shared rule tables (AA tiers, XP bonus, reward sizes, seed grade order) |
| `src/js/render.js` | Draws the status card (calling each area's part) and the drawers, Misc. Statistics, Achievements |
| `src/js/attributes.js` | Attributes: Basic and Advanced Attributes on the sheet, the four stat modes and their bracket boxes, Realm Paragon, held Unallocated, the basic attribute popup |
| `src/js/affinity.js` | Affinities and body features: own and reached affinities, BWA, the two lists, their popups, and the BMC & BWC / Castable / BWA checkboxes |
| `src/js/aas.js` | AAs and boons: AAs earned / evolved (author counting rules), AA tiers and lineage, the AA popup; boon bonuses (Child Warrior line, Favoured Completionist, Realm Paragon) and the boon popup |
| `src/js/paths.js` | Paths: type tags and colours, Active Paths list, the step-reward split, renamed paths, the path popup (in named pieces: tiers, first row, step changes, step sources, state changes) |
| `src/js/skills.js` | Skills and skill seeds: the Skills list and tabs, skill history and popup, the seed list (gained, used, given, sold, not matched) and seed popup |
| `src/js/spells.js` | Spells: history and versions, circles, the spell popup, distinct-spell counts |
| `src/js/rift.js` | Rift and dungeon paths: list, drawer, popup |
| `src/js/log.js` | The log and chapter summaries |
| `src/js/history.js` | The status at each row (`hist`), the chapter shown (`curCut`, with a setter for the comparison view), row helpers |
| `src/js/details-tab.js` | The Details tab: descriptions, grades and notes looked up by category and name |
| `src/js/popups.js` | Popups: what each item opens, dropdown or popup, placing and closing; shared pieces (history tables, reward text, achievement and slot popups) |
| `src/js/picker.js` | Chapter picker, loading the sheet (`fetchChar`, one request per tab), settings switches |
| `src/js/compare.js` | Comparison view: the shared-moment points, each side's data, and the page in four section functions (header, attributes and affinities, paths and skills, Misc. Statistics) |
| `src/js/views.js` | Switching views, start-up |
| `src/js/how-panel.js` | "How the numbers work" panel |
| `vite.config.js` | The build: puts the stylesheets in place unchanged, bundles the modules and puts the script inline (not minified) |
| `scripts/publish.js` | Copies the build to the repo root; `--check` compares instead |
| `scripts/move.js` | Developer tool: moves named declarations (with their comments) from one part to another |
| `scripts/unused-css.js` | Developer tool: lists style classes and IDs that appear nowhere in the page or script (names built at run time, like `bars-` + style, show up too: check before removing) |
| `scripts/compare-builds.cjs` | Developer tool: compares 23 views the tests don't cover between the last commit and the current build |
| `scripts/fix-imports.js` | Developer tool: rewrites every part's import lines from what it actually uses |

Each part is a module: it imports what it uses from the others and exports its own names. Start-up code (event listeners, saved settings, first draw) sits in each part's `init()`, run by `main.js` in order, so nothing runs before the parts it needs are loaded.

## Commands

Needs Node.js 20 or newer. Once: `npm install`.

| Command | Does |
|---|---|
| `npm run dev` | Opens a local copy that reloads on every save (http://localhost:5173/page.html) |
| `npm run build` | Builds and writes `tracker.html` at the repo root |
| `npm run check` | Builds and fails if `tracker.html` is not what the sources build to |
| `npm test` | `check`, then builds the test copy and runs the tests (below) |
| `npm run test:update` | Builds and saves new snapshots (only after the spec says the change is intended) |

After every change: `npm run build`, then commit the sources and the built file together.

## Tests

In `tests/`, run in Chromium against the test build (`dist-test/page.html`: the same page plus the test hook), with the Google Sheet and the font blocked, so they always use the built-in sheet copies. They are never part of the tracker itself.

| File | Checks |
|---|---|
| `numbers.spec.js` | At every chapter-picker entry, for Bastian, Kalin and Vana: name, class, attributes, held Unallocated, AAs (slotted, earned, values, counts), Realm Paragon, affinities (own and castable), body features, boons, paths (every state, type, tier, steps), rift and dungeon paths, skills, spells, seeds, achievement count. No page errors. |
| `text.spec.js` | The text of every popup (every attribute, AA, body feature, boon, path, skill including former ones, seed, spell, own and reached affinity, rift path, achievement, slot count and Misc. Statistics item) at the latest chapter, plus Bastian at his last entry before Ch. 189 (before Realm Paragon); no popup may fail to build. The text of every group in both log summary views (Chapter summary, Age summary). |
| `layout.spec.js` | At desktop (1400 px) and phone (390 px) width: in all four stat modes, the numbers in Basic and Advanced Attributes line up, every bracket box has the same width and right edge, Full's bold values (Gifted's included) line up, and the text size is the same in every mode; affinity and body feature numbers line up with BWA / Castable / BMC on and off; nothing is wider than the screen; popups stay inside their grey panel, at most 560 px wide and on screen (a sheet across the bottom at phone width). Edges and sizes are compared with each other, not with fixed pixels. |
| `snapshots/*.json` | The saved results of the numbers, popups and summaries tests, one line per field per entry |

A failure lists the first differences by chapter and field, e.g. `Ch. 203 (9 yrs 7 mo) basic/0/1: saved 162, now 161`; for popups and summaries, the first line that differs.

On another computer the browser is installed once with `npx playwright install chromium`.

Order for every change: spec, then tests (`npm run test:update` for intended changes, after checking the differences are exactly the intended ones), then code.

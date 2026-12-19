# How changes are made

The routine for every addition or change after the rebuild. It keeps the tracker at the quality of the rebuild: every behaviour written down, every change tested, nothing reaching the live site without review.

## 0. Before anything

1. Work only on branch `tracker-claude`, in `/home/claude/gifted-wiki-litnovel`. Pull it first. If the folder is gone: attach CounterYolo/gifted-wiki-litnovel, clone `tracker-claude`, `npm install`.
2. Check `tracker-claude` against `tracker` (`git ls-remote origin`). If `tracker` has commits that `tracker-claude` lacks, merge `tracker` into `tracker-claude` first and say so.
3. Read `docs/NOTES.md` (house rules), the parts of `docs/SPEC.md` the request touches, and `docs/BUILD.md` if files or commands are involved.
4. Never touch `main`, `tracker-old` or the Google Sheet. Never merge into `tracker`.

## 1. Understand and size the request

Decide which kind it is; most requests are one of these:

| Kind | Example | What changes |
|---|---|---|
| **New chapter data** | "Ch. 204: Bastian learned X" | Paste rows for the sheet (the user puts them in); the built-in copies in `src/data/`; snapshots |
| **A new sheet phrase or rule** | "a path renamed keeps its steps" | Spec section 1 and the area's section; a reader in `src/js/engine.js`; tests |
| **Display or layout** | "move the boons drawer" | Spec section 9 (and the area's); `src/` markup, styles or the area's part; layout tests |
| **Popup or summary wording** | "add a line for slotted AAs" | Spec section 8 or the area's; the area's popup code; text snapshots |

- If the request is unclear in a way that changes what gets built, ask one question before starting. Otherwise start.
- Before starting, say what it covers and its estimated size in session points. Warn if the high estimate could pass about 92% of the session.

## 2. Spec first

- Write the change into `docs/SPEC.md` before any code: the rule in plain words, with an example when it helps.
- Bug fixes count too: if the spec was silent or wrong, fix the spec text first.
- Keep the house wording: ":" instead of dashes as punctuation; a plain "-" for an empty spot; never "per the user" or similar.

## 3. Tests next

- **New behaviour gets a test** before the code exists, when it can be tested:
  - a number or state: it shows up in `tests/numbers.spec.js` snapshots;
  - popup or summary text: `tests/text.spec.js` snapshots;
  - alignment, sizes, positions: a check in `tests/layout.spec.js`, compared with sibling elements, never fixed pixels.
- A rule no current data exercises (e.g. a class gained before Exceptionalism is completed): test it with a made-up row added in the test itself, never in the sheet or the built-in copies.
- **Snapshots change only on purpose.** Run `npm test`, read every difference it lists, and confirm each one is exactly the intended change (and nothing else) before `npm run test:update`. New chapter data: only the new chapters' entries may differ, plus anything the request names.

## 4. Code

- Edit only `src/`. Never edit `tracker.html` by hand: the build writes it.
- Put code in the part for its area (see `docs/BUILD.md`): `engine.js` reads the sheet, `attributes.js`, `paths.js`, `skills.js`, `spells.js`, `affinity.js`, `aas.js`, `rift.js` own their areas, `popups.js` and `log.js` the shared popup and summary pieces.
- Module rules:
  - A part only assigns its own `let` values. Values several parts change live in `state.js` (`app.X`).
  - Start-up code (event listeners, saved settings) goes in the part's `init()`, called from `main.js`.
  - After moving code between parts: `node scripts/move.js …`, then `node scripts/fix-imports.js`.
- Sheet phrases: add one reader (a pattern and a small function) to the right list in `engine.js` (`REWARD_READERS`, `STATUS_READERS`) or the column's reader. Don't grow one long chain of ifs.
- Rule tables and formulas exist once (`engine.js`: AA tiers, XP bonus, reward sizes, seed grade order). Reuse them; never copy them.
- **Style rule:** a new variant copies a sibling's markup and classes; search a class name before reusing it; delete replaced CSS and script; compare size, weight, colour and edges with the siblings at desktop and phone width. Colour never carries meaning alone.
- **Line-by-line rule:** every change to a value shows as its own line credited to its row(s); never fold or skip. After a data change, check the popups line by line.

## 5. Check

All of these, every time:

1. `npm run build` and `npm test` (build matches sources; all tests pass).
2. `NODE_PATH=$(npm root -g) node scripts/compare-builds.cjs`: compares 23 views the tests don't cover with the last commit. Expected: "same", unless the request changes one of them; then exactly that view differs, and the reason is stated.
3. Style or layout changes: also compare full-page screenshots (desktop 1400 px and phone 390 px, status and comparison) with the last build, and look at the changed area.
4. `node scripts/unused-css.js` after removing or renaming classes.
5. Open the changed popups and read them line by line.

Anything not checked is reported as not checked.

## 6. Hand over

1. Update `docs/BUILD.md` if files or commands changed, and `docs/NOTES.md` with the decision and its date.
2. Commit (sources, tests, snapshots, `tracker.html` and docs together) with a message saying what changed and how it was checked, ending with the Co-Authored-By and Claude-Session lines. Push `tracker-claude`.
3. Open a pull request from `tracker-claude` into `tracker` (`gh api repos/CounterYolo/gifted-wiki-litnovel/pulls …`), describing: what changed, the spec sections, the tests, the checks, and anything not checked.
4. **Sheet data:** give the paste file for the Google Sheet (columns A to K, or A to E for Details; Arial 10, wrap on, no merged cells; every cell written explicitly, empty ones as empty). The user updates the sheet; the tracker reads it live.
5. Tell the user in a few lines: what changed, what to check, the pull request link. The user merges; the live site changes only then.
6. Log the usage the user reports in `docs/PLAN.md` (or a new log section) when they give it.

## Known gap

The old helper that refreshed the built-in sheet copies from a downloaded sheet (`embed_all.py`) wrote into the single-file tracker and lives outside the repo. The first time chapter data changes, write its replacement as `scripts/refresh-data.js` (reads the downloaded .xlsx, writes `src/data/*.js`), check it with the snapshots (only the new rows may differ), and add it to `docs/BUILD.md`.

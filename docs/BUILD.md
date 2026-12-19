# Building the tracker

The tracker is edited as source files in `src/` and built into one page, `tracker-claude.html` (later `tracker.html`), which is what the site serves. Never edit the built file by hand: the next build overwrites it.

## Files

| Path | What it is |
|---|---|
| `src/page.html` | The frame of the page: head, markup, and `<!--#include … -->` lines where the styles and scripts go (not a working tracker on its own) |
| `src/styles/page.css` | Shared wiki theme (top bar, colours, fonts) |
| `src/styles/tracker.css` | The tracker's styles (all scoped to `#tracker`) |
| `src/js/settings.js`, `settings-details.js` | Sheet addresses, merged chapters, combined affinities |
| `src/data/bastian.js`, `details.js`, `kalin.js`, `vana.js` | Built-in copies of the four sheet tabs (used when the sheet can't be reached) |
| `src/js/helpers.js` | Grade scales, capacity maths, small helpers |
| `src/js/engine.js` | Reads the sheet rows into the status at each row |
| `src/js/render.js` | Draws the status card and drawers |
| `src/js/log.js` | The log and chapter summaries |
| `src/js/details.js` | Popups, Realm Paragon, step sources |
| `src/js/picker.js` | Chapter picker, loading the sheet, settings switches |
| `src/js/compare.js` | Comparison view |
| `src/js/views.js` | Switching views, start-up |
| `src/js/how-panel.js` | "How the numbers work" panel |
| `vite.config.js` | The build: puts each included file in place, unchanged |
| `scripts/publish.js` | Copies the build to the repo root; `--check` compares instead |

The scripts share one scope (they are joined into a single `<script>` in this order), so they are not separate modules yet. That changes during the rewrite (plan step 5).

## Commands

Needs Node.js 20 or newer. Once: `npm install`.

| Command | Does |
|---|---|
| `npm run dev` | Opens a local copy that reloads on every save (http://localhost:5173/page.html) |
| `npm run build` | Builds and writes `tracker-claude.html` at the repo root |
| `npm run check` | Builds and fails if `tracker-claude.html` is not what the sources build to |

After every change: `npm run build`, then commit the sources and the built file together.

# Galaxy Breakers

Co-op galaxy Arkanoid. Developed as many small files in `src/`, shipped as **one self-contained
`dist/index.html`** (zero install, works from `file://`, easy to host anywhere).

## Commands

| | |
|---|---|
| `npm run dev` | rebuild on save + serve http://localhost:8080 (reload the tab after saving) |
| `npm run build` | write `dist/index.html` |
| `npm test` | all `test/*.test.js` tests, including integration and build checks |
| `npm run e2e` | build and run Playwright Chromium end-to-end tests |
| `npm run smoke` | headless Edge/Chrome playthrough: menu → play → pause → resume → quit (no deps; `SMOKE_BROWSER` overrides the browser path; skipped locally if none is installed, required in CI) |
| `npm run audit:playwright` | browser interaction and screenshot audit across desktop and mobile layouts; requires the development dependencies and Chrome |

Needs Node 22+. The game build and unit tests need no packages; run `npm ci` to install the Playwright development dependency for the screenshot audit. `dist/` is not committed.

For E2E, run `npx playwright install chromium` after `npm ci`. On Linux CI use
`npx playwright install --with-deps chromium`. Set `PLAYWRIGHT_CHROME_PATH` to use an
existing Chromium-compatible executable. The CI E2E job is informational and does not
block deployment. Failed tests retain traces as a CI artifact.

## Layout — pick the file for your change

```
src/shell/head.html     doctype, <head>, <title>
src/css/NNN-*.css       styles, concatenated in filename order into one <style>
src/html/NNN-*.html     body markup, one file per overlay/panel (settings, shop, pause, ...)
src/js/NNN-*.js         game code, concatenated in order into ONE closure (shared scope)
src/audio/              short sound assets embedded by the build for offline play
src/pure/*.js           DOM-free logic (rng, bricks, economy, achievements) — unit-tested in Node
test/unit.test.js
scripts/build.js        the assembler        scripts/dev.js   watch + serve
```

`src/js` files are slices of a single function scope, not ES modules: a function or `const`
declared in one file is visible in all of them. File order matters only for top-level statements
that *run* at load (constants must be declared before use at load time); functions can be called
from anywhere. `010-prelude.js` opens the closure and `990-end.js` closes it — don't put code
after `990`.

A pure module is pulled in with a line `  //@include pure/<name>.js`; the build inlines it
(indented). **Edit `src/pure/*.js`, never the inlined copy** — it only exists in `dist/`.

### Adding things without touching shared files
- New feature → new `src/js/NNN-name.js`. Numbers are spaced by 10; pick one between neighbours.
- New overlay → new `src/html/NNN-name.html` + `src/css/NNN-name.css`.
- Don't reformat or reorder existing files; that's what creates merge conflicts.

## Working in parallel (two agents / people)
- Commit small and often; pull/rebase before starting each task.
- Treat one file as owned by one task at a time. Likely hot spots: `500-update.js` (per-frame
  logic), `580-turret-and-world-rendering.js` (drawing), `120-settings.js` + `100-settings.html`
  (every setting touches both).
- Only the first-run defaults/save shape live in `120-settings.js`; announce changes to saved
  data before making them — saves are unversioned localStorage today.

## Deterministic levels
Levels are seeded (`pure/rng.js`): same level + difficulty + mode ⇒ same layout, and the Daily
Challenge uses a date seed. Changing `mulberry32`, `levelSeed`, or the brick patterns changes
every player's levels — the golden values in `test/unit.test.js` exist to make that deliberate.

## Daily mutators
`src/pure/mutators.js` defines the rule twists (ball speed, paddle width, starting lives). One is
picked per day from the date seed, so everyone's daily score was set under the same rules. They
never touch level layouts. **Append new mutators at the end** — the pick is index-based, so
inserting in the middle changes which day gets which. Balance numbers are a first guess.

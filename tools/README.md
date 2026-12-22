# Nine Dragon City tools

Run commands from the [repository root](../README.md#run-the-game). Use `pnpm build` followed by `pnpm preview` for browser checks. Set `URL` to the address printed by the preview server, including the trailing slash.

| Task | Where to start |
|---|---|
| Inspect the city | [city/](city/) · `node tools/city/draw.mjs` writes SVG plans to `.vite/drawings/`. `node tools/city/measure.mjs` lists the routes. [shots.mjs](city/shots.mjs) uses the dev server and agent-browser for fixed district views. |
| Measure performance | [bench/](bench/) · `node tools/bench/nav.mjs /tmp/nav.json` replays path queries without a renderer. [run.mjs](bench/run.mjs) drives Chrome with `--stack`. See the [performance notes](../docs/v2/astra/PERFORMANCE.md). |
| Time each part of a frame | `node tools/timing.mjs -- node tools/bench/parts.mjs dist-site/play` walks the old city at full and half speed and times the main, shadow and mirror passes, game logic, physics and crowd apart ([parts.mjs](bench/parts.mjs)). `--plant physics=3` proves that it blames the right part. |
| Time the new pages | `node tools/timing.mjs -- node tools/bench/new-parts.mjs page <address>` times each part of a frame on a new page, and `fight` a tick with more and more foes ([new-parts.mjs](bench/new-parts.mjs)). [draws.mjs](bench/draws.mjs) times the ways of drawing. [quiet.mjs](bench/quiet.mjs) builds the last commit and takes all of these and the look street in one go, for a quiet window. Results: [FRAME-TIMES.md](../project/FRAME-TIMES.md). |
| Time one change | `node tools/bench/two.mjs <commit>^ <commit>` draws the deep street before and after a commit, by turns, and says whether the difference is larger than the readings of one commit lie apart. `--stand FOLDER` takes a small page of your own instead ([two.mjs](bench/two.mjs)) |
| See what each part of the street costs | `node tools/bench/costs.mjs` waits for its turn, then draws the deep street whole and without each part, in ms a picture; `--as 2,3` draws it as a chip two or three times slower would ([costs.mjs](bench/costs.mjs)). |
| See how evenly a page runs | `node tools/bench/pace.mjs "train/?bot=1&mute=1"` gives pictures a second, the worst gaps and where the stalls fall ([pace.mjs](bench/pace.mjs)) |

| See if anything hangs in the air | `node tools/air.mjs` looks at the finished shapes of every ground of the new page, as drawn and as solid, never at the plan, and names a ground to look at only that. It says where, in metres, writes a picture of each to `.vite/air/`, and ends with 1 when it finds something. `--plan <folder>` does the same for the planned city before it reaches the game, the joined one for example, and writes each fault with its piece and owner to a list. [How it judges](air/stand.ts) · [what it must refuse and pass](../tests/air/cases.ts) |
| Replay a player journey | [playtest/](playtest/) · `node tools/playtest/square-exploration.mjs "$URL" /tmp/square.json --opening-only` checks the opening. The [controls](../docs/v2/astra/CONTROLS.md) and [physics](../docs/v2/astra/PHYSICS.md) reports describe longer routes and their save inputs. |
| Compare images | [capture/](capture/) · [turns.mjs](capture/turns.mjs) records the camera, [compare-turns.mjs](capture/compare-turns.mjs) compares matched views and [grey.mjs](capture/grey.mjs) measures PNG brightness. See the [lighting survey](../docs/v2/astra/LIGHTING.md). |
| Inspect a character or street | Use `pnpm exec vite --config tools/hero/vite.config.ts` for the [cast](hero/) or `pnpm exec vite --config tools/look/vite.config.ts` for the [street viewer](look/). |
| Find asset production scripts | [Foundry models](foundry/) · [painting](paint/) · [voice and mouth tracks](voice/) · [font baking](bake-letters.py). Check the [model selection](foundry/selection.json) and [audio notes](../docs/v2/astra/AUDIO.md) before regenerating assets. |
| Build the whole site | `pnpm site` runs [site.mjs](site.mjs) into `dist-site/`. The guide, `play/` and `look/` are the old game from the tag `dead-drop`; `next/` is the new one. [dead-drop.ts](dead-drop.ts) checks that the old half is unchanged. |

Some browser scripts use a separate Playwright installation. Point `PLAYWRIGHT_MODULE` to its package directory for the opening check. The capture scripts use `PLAYWRIGHT_PATH`. Each script lists its arguments at the top.

**Before regenerating the city** · [grow.mjs](city/grow.mjs) overwrites the hand-edited [back lanes](../src/city/strata/back-lanes.ts). Use a scratch checkout to compare seeds. Drawing and measuring the existing layout leave those edits intact.

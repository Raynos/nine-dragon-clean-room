# Repository structure audit

**Baseline** · [`dbb98f40`](https://github.com/Raynos/nine-dragon-clean-room/tree/dbb98f40e8dae2b07716f603c11552ecbd7277fd) on 20 December 2026, before the root move. The inventory covers 5,843 tracked files and 356.94 MB of uncompressed file contents. It excludes Git history and local output. [The root move](https://github.com/Raynos/nine-dragon-clean-room/commit/dfe2d970) landed on 21 December. The baseline below explains the decisions.

## Result

- [Game](../src/), [tests](../tests/), [tools](../tools/), [guide](https://github.com/Raynos/nine-dragon-clean-room/tree/dead-drop/site) and [voice takes](https://github.com/Raynos/nine-dragon-clean-room/tree/dead-drop/voices) each have one home. The game and Pages build share the root entry. The former `v2` script names are aliases, and saved games keep their keys.
- [Project status](README.md) links to the [master and six work plans](../docs/plans/README.md). Each plan carries its own progress. The remaining `docs/v2` contains live geometry inputs, design references and measured results. [The archive](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/README.md) includes the V1 recovery command and retired design work.
- Removed seven unreachable modules and three unused font packages. Moved the cast used by the game into [src/hero](../src/hero/) and the standalone viewers into [tools](../tools/). [The guide](../tools/field-guide.mjs) now reads the [shared credits](../src/credits.ts).
- Removed two redundant JPEGs after checking the six guide inputs and byte equality. Their originals are [the tower opening](../docs/mockups/day/through-tower-station/07-hole-from-below.jpg) and [the stair looking up](../docs/mockups/day/eighteen-steps/08-look-back-up.jpg). Together the duplicate files used 1,199,082 bytes.
- Kept local audio notes and the two independent Sites repositories outside this checkout’s tracked content.
- Moved the city drawing, growth, measurement and capture scripts into [tools/city](../tools/city/). Regenerated nine drawings and measured 95 routes in a scratch copy. The [prototype board](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/README.md#earlier-progress-board) is archived with its original plan.
- Tested a clean source export with the frozen lockfile, root and viewer typechecks, the game build and the complete guide build. The guide shows `Local build` when Git history is unavailable.
- Grouped 26 scripts and helpers under [benchmarks, captures and playtests](../tools/README.md). Updated the active reports and command examples to match. Archived reports retain their historical paths.
- Moved head reconstruction into [shared character rendering](../src/town/shared.ts). In production Chrome the opening used the character worker. Blocking `tailor-worker-*.js` on a fresh visit loaded the main-thread generator on demand. Both runs reached the square and accepted movement without page errors.

## What was in the tree

| Baseline paths | Files | Role |
| --- | ---: | --- |
| `src/`, `tests/`, `tools/` | 130 | V1 game, 12 test files, media production and mockup scripts |
| `v2/src/`, `v2/tests/`, `v2/tools/` | 2,676 | Active game, 217 test files, build plugins, benchmarks and asset tools |
| `v2/voices/` | 1,646 | 37.07 MB of recorded dialogue |
| `v2/hero/`, `v2/look/`, `v2/combat/` | 166 | Two viewers and 139 files under `shots/`. The top-level combat folder held captures only. |
| `v2/site/` | 16 | Public guide, film, captions and artwork shared with the game |
| `docs/` | 1,194 | Includes V1 media (111.01 MB), mockups (108.77 MB), plans, code, geometry and the progress board |
| Both entry pages and configurations, root documents, package, lockfile, workflow, skill and ignore rules | 15 | Shared tooling and project instructions |

The default scripts built V1 and served it on port 47319. Pages built V2, served locally on 47329. Tracing imports from the game, viewers, tests and tools found no dependency on V1 source. Stripping the `v2/` prefix collides with 18 existing paths. V1 is recoverable as a unit at that commit, including its scripts and lockfile.

## Findings at the baseline

- Commit `fbad7ea7` retired city tests. No remaining entry point reached `src/city/walk.ts`, `src/world/see.ts`, `tests/ground/sight.ts`, `tests/places/{body,eyes,survey}.ts` or `tests/world/known-bad.ts` under V2. The comment in `src/game/way.ts` was updated. Retained `tests/world/sweep.ts` because `run-sweep.mjs` loads it dynamically.
- `src/credits.ts` contained attribution text with no importer. The guide footer used different wording.
- Font generation uses only `noto-serif-tc` and `lxgw-wenkai-tc` from Fontsource. The other three font packages belonged to V1. Foundry reduction uses `meshoptimizer`.
- All 41 Foundry meshes matched the selection list. All 1,646 recording names matched the stamps, timing keys and mouth tracks. Four duplicate demo clips have explicit lookup precedence in `files.ts`.
- The 18 generated city drawings occupy 4.45 MB. The drawings and generator stay together. The canyon comparisons in [Graphics Maxx](../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md) remain in use.

## Risks and checks for a single game root

| Risk | How to verify the move |
| --- | --- |
| Wrong game or incomplete tests | Run the root typecheck, tests and production build. Keep the hero cast used by scenes and the head generator. |
| Paths outside the project | Check the hero and look servers’ `fs.allow`, the hero TypeScript config, the font and Foundry scripts, and the root used by `tools/site.mjs`. |
| Stale deployment | Build the guide, `play/` and `look/` together. Check Pages triggers for the city plan, stack modules, geometry, six day studies and four progress photos. Verify the separate board generator can find its archived master plan. |
| Missing assets or saves | Check a clean build for navigation, heads, dialogue and mouth tracks. Preserve `nine-dragon.v2.dead-drop` and exercise the optional `?old=1` and `?stack=0` routes. |
| Local work mistaken for output | Leave both independent Git checkouts under `sites/` and the locally excluded audio notes in place. Keep dependencies, build output, Vite caches and Python bytecode out of the index. |

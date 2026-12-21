# Repository structure audit

**Baseline** · [`dbb98f40`](https://github.com/Raynos/nine-dragon-clean-room/tree/dbb98f40e8dae2b07716f603c11552ecbd7277fd) on 20 December 2026, before the root move. The inventory covers 5,843 tracked files and 356.94 MB of uncompressed file contents. It excludes Git history and local output. The checks below describe the proposed layout.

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

The default scripts built V1 and served it on port 47319. Pages built V2, served locally on 47329. Tracing imports from the game, viewers, tests and tools found no dependency on V1 source. Stripping the `v2/` prefix collides with 18 existing paths. Retire V1 as a unit and use the baseline commit to recover it with its original scripts and lockfile.

## Cleanup findings

- Commit `fbad7ea7` retired city tests. No remaining entry point reached `src/city/walk.ts`, `src/world/see.ts`, `tests/ground/sight.ts`, `tests/places/{body,eyes,survey}.ts` or `tests/world/known-bad.ts` under V2. Update the comment in `src/game/way.ts` if removing the last file. Keep `tests/world/sweep.ts` because `run-sweep.mjs` loads it dynamically.
- Preserve the attribution text in `src/credits.ts`. No importer displayed it at the baseline. The guide footer used different wording.
- Font generation uses only `noto-serif-tc` and `lxgw-wenkai-tc` from Fontsource. Retire the other three font packages with V1. Foundry reduction uses `meshoptimizer`.
- All 41 Foundry meshes matched the selection list. All 1,646 recording names matched the stamps, timing keys and mouth tracks. Four duplicate demo clips have explicit lookup precedence in `files.ts`.
- The 18 generated city drawings occupy 4.45 MB. Keep their generator. Two day studies, `tower.jpg` and `stair.jpg`, duplicate district images byte for byte. Check links before pruning captures, especially the two canyon comparisons in `GRAPHICS-MAXX.md`.

## Risks and checks for a single game root

| Risk | How to verify the move |
| --- | --- |
| Wrong game or incomplete tests | Run the root typecheck, tests and production build. Keep the hero cast used by scenes and the head generator. |
| Paths outside the project | Check the hero and look servers’ `fs.allow`, the hero TypeScript config, the font and Foundry scripts, and the root used by `tools/site.mjs`. |
| Stale deployment | Build the guide, `play/` and `look/` together. Check Pages triggers for the city plan, stack modules, geometry, six day studies and four progress photos. Verify the separate board generator can find its archived master plan. |
| Missing assets or saves | Check a clean build for navigation, heads, dialogue and mouth tracks. Preserve `nine-dragon.v2.dead-drop` and exercise the optional `?old=1` and `?stack=0` routes. |
| Local work mistaken for output | Leave both independent Git checkouts under `sites/` and the locally excluded audio notes in place. Keep dependencies, build output, Vite caches and Python bytecode out of the index. |

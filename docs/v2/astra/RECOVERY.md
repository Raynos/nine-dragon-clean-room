# Recovery ledger · 19 December 2026

**Update, 20 December** · [Current playable build](BUILD.md). The audit below preserves the integration day as it happened. The replacement layout has since passed the checker and now drives levels 1–6. The latest run checked 8,454 drops across 5,914 landing cells, 27 legs, 41 rooms and 270 ways with zero reported faults.

Five old GitHub work branches were ancestors of `main` at `71ccb618`. The separate WebGPU spike held three experimental commits. Before retiring all six names, we verified their original tips against the first recovery archive, created a second self-contained bundle, restored it into an empty repository and ran a full Git object check. No open pull requests depended on them. The branch deletions were atomic and required each tip to match the archived commit. The new Foundry `art` branch was receiving original assets during cleanup and remains separate.

**Local game integration at 5710690. GitHub main was 900380e at audit.** The four remaining WIPs are together, and the playable opening is still The Covered Road. The new stack is an inactive design experiment. No Dead Drop mission, new district or phone score is implied by this merge.

## What was recovered

The Mac mini had 11 registered working directories including main, seven agent branches, three detached directories and no listed stash. Checked each against the live remote heads, the index, untracked files and ignored paths. All seven agent directories were clean. The only dirty secondary tree was the detached trial. Before consolidation we saved a verified full Git bundle, an integration bundle, the worktree list, the trial archive and patch, untracked source, the HUD build outputs and a verified pack of otherwise unreachable history outside the game repository. The ten extra worktrees and seven local agent branches have since been removed. The remote branches remain.

| Source at audit | Disposition and test still owed |
|---|---|
| Bodies 4b7c11d, station rails f8fe0dd | Already ancestors of main. Inspect direction of falls and two-character contact, then ride past the landing. |
| Fight cba2822 → 5613162 | Hawk, hit star, camera. Original builder reported 16/20 bot wins with 51–72 s of fighting. Verify telegraphs, retry, phase persistence and end state by hand on all screens. |
| Look 3ccfc96 → 9b7c188 | Combined the warm flash, pooled effects and trail with the hit star and its expiry in combat/view.ts. Watch for double impact, check discarded meshes and confirm the moving shadow. The canyon is still a separate stand. |
| HUD 84ba954 → f5b10b1 | Reconciled character preview, boss and scene cameras in game/play.ts. Retained equipment posing, camera yaw, loot drawing, held meshes and quiet names in game/show.ts. Kept the retired first-ten and old-town tests deleted. Check wide-phone buttons and subtitles, Parry icon, coin visibility at the shop and gear on the live body. |
| Stack f59cc56 → 5710690 | Chose the derived coupling and cab dimensions from the stack version of course/car-plan.ts. Train geometry is available. Map, collision and spawn still use the old districts. Do not copy the obsolete stack illustrations into any brief. |
| Spike 3765b9d | The recovery bundles retain all three renderer experiment commits under `refs/remotes/origin/spike/webgpu`. |
| Detached base 9ed1287 and merge 900380e | Clean ancestors. No unique game changes. |
| Detached trial 8254de7 | 11 tracked edits, five untracked source/test files and 1,250 generated output files. Compared all 3,161 tracked and untracked files byte for byte against the archive. Twelve of 16 changed source blobs already occurred in reachable history. The other four were places/types.ts, dragon-gate-square/layout.ts and plan.ts, and tests/ground/lead.test.ts. Keep as experiments on the disowned layout. |
| Unreachable history | 16 commits outside live refs including WIP snapshots d8c2381 (crowd), 32050b0 (game), 269305c (lighting) and 18efb6b (graph and physics). Some differ from current blobs. Compare the exact behaviour before reviving any. A difference alone does not mean a lost feature. |

The rehearsal used the exact merged tree, existing dependencies and an isolated Chrome profile. A first run while the train file still contained conflicts failed collection. After reconciliation, the new run passed 76 files, **1,005 tests passed, 2 skipped**. The skips are the small portrait and small landscape shot-height cases in [subtitles](../../../tests/scene/subtitles.test.ts). The safe-area cases are separate. Production build passed. Verify a clean dependency install independently. The earlier handoff flagged an undeclared Node types dependency.

A 120 s muted Chrome bot run at 402×874 with phone tier, touch and 2× CPU slowdown began play after 5.9 s. 7,209 callbacks, p95 and p99 about 17 ms, worst 33 ms, no reported errors or shader compiles during play. Three final samples measured 16.9%, 19.7%, 19.2% nearly black. All missed the 15% ceiling. The ten-second shot faces an exposed temple street. At 120 seconds Pang is speaking in the old town. This establishes the merge survived a short browser run. It does not test the new art, iOS, the audio mix or a complete manual run.

## The actual 764 failures

Reproduce with `node docs/v2/stack-plan.check.mjs`. At f59cc56 the input has 27 legs, 35 rooms and 168 ways. Counting every unique printed fault gives the following breakdown. The stale JSON warning is additional.

| Count | Failure | First repair and verification |
|---:|---|---|
| 644 | Drops of 26–50 m from 29 named pieces. 176 samples at 40 m and 106 at 50 m. | Plot landing columns under Tank and Water Gate bridges, drying decks and roof bridge. Offset decks or add occupied catch levels. Keep a way back visible. |
| 58 | Clearance under overlapping pieces | Split stair runs away from their own landing spans at Sump, Tank, Lantern and the dry channel. Recheck headroom from the actual lens. |
| 41 | Sun rays crossing floors and roof walks | Route slots jointly through all levels. Move cuts before displacing people or homes. Respect the three-grating allowance. |
| 14 | No return visible at landing | Add a legible stair, handhold chain or lift route visible from the actual drop. Verify orientation after a tumble. |
| 3 | Lost district views | Restore the Square → Cage bridge, T2 → Water Gate and W3 → channel connections in view. |
| 2 | Painting cameras | Fix the Station track-edge occlusion and Market chase clearance. Repaint from valid in-game transforms. |
| 2 | Whole-stack links | Give Sky Docks a way down and restore a glimpse of the upper city at E-hall. |

Repair dependency order. Draw a joint crossing and daylight section, resolve stair clearances, catch levels and ascent cues together, then retest sun, sight lines and cameras. Run the complete checker after each change. Avoid deleting routes or suppressing faults. The checker’s lap model predicts 38 minutes of story. It cannot measure the actual new player journey.

**Before activation.** The drawing script still imports WELL from stack-plan.data.mjs, which now defines CANYON. Inspect the table script for the same assumptions. Replace them with canyon sections. Only regenerate the stack after physical faults reach zero, then check for zero including staleness. Review a newly generated side view and plan with Jake. The checker’s write option only fills the stack portion of city-plan.json. It cannot migrate the playable district definitions, map, colliders, old saves or quest anchors. Ship a deliberate switch with a separate test save and old-save compatibility.

## What the Mac mini sessions add

Window 18 Dec 04:09 through 20 Dec 04:09 UTC. Scoped to the Nine Dragon Claude project. Indexed user and assistant text across 36 logs with matching direct text, including subagents. Reviewed queued feedback, project memory and relevant scratch reports separately. No private transcripts, tokens or unrelated session contents are shipped. The following local line references are for reproduction against that snapshot. The main transcript prefix is d8249fe9.

| Evidence | What to retain |
|---|---|
| 808–831, 11351–11563 and the independent scratch audit | The generated route showed roughly 25 m ahead and the hand plan about 28 m. A handmade maze still fails. The whole-city prompt itself requested a cutaway, open sky and one broad ribbon. Fix the prompt, walk a street and review the section before dressing. |
| 6275, 9042–9083, 9381–9425 | Keep performances and voices across the game. The old scene demonstrated the player machinery. Give the new cast its own performances. |
| 13730, 14239–14247, 14885–14888, 15907–16475 | A tool detour, dark pictures, HUD during loading, pop-in and a new district built away from the actual start. Launch through the public entry point with a clean profile and inspect the first camera before crediting a renderer improvement. See 253e17d and 8338bcb for shader retention and warm-up attempts. |
| 23721–25975 | Newcomers picked the right way in 163/174 stills, yet the independent playable review scored 5.0. Keep route recognition, depth and enjoyment separate. |
| 26120–27263 | Floor flicker, train quality, lost density, weak errands and missing grind led to the reset. Commit 120f8ad addresses overlap. Reproduce at moving camera angles. Keep daylight and recover the city. |
| 27444–27930, 28976–28998 | Cutting lower districts to balance the top was rejected. The hole came back when the next brief omitted the rule. Every world brief includes the cross-section and the 3 + 14 + 14 reservation. |
| 29406–29849 | Retire the obsolete city assertions. Work was parked as models reached limits. 1,466 before deletion is a historical suite, not a target for new coverage. |
| aa43b69b0 line 8541, 10349–10519 | Fable still scored round 22 at six. Empty shops, dark coat, bare housing and lifeless tanks survived. Some bench frames over 50 ms, including a repeat near 33 s. Test the actual street before trusting a stand. |
| a673e95b8 lines 8858–8878, a8b16f427 line 8658, acca7f5fc line 8039, a6ec0aedc lines 10717–11259 | Last UI edits, Hawk, new layout and bodies had different test histories. Build them together and then judge what the player sees. |

The 48-hour all-ref snapshot before rehearsal contained 476 non-merge commits, 365 tagged Opus and 109 Fable. These count Git trailers. They do not measure authorship, time or quality. The [earlier review](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/reviews/r1-first-slice.md), [visual findings](VISUAL-RESEARCH.md) and [comparison with all eight rooms](EIGHT-ROOMS.md) explain what the next pass has to prove.

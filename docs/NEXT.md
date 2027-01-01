# Next session · Nine Dragon City

## 1 January 2027 · Remaster handoff

[Play the game](https://raynos.github.io/nine-dragon-clean-room/) · [Ten changes and test evidence](night/finale/verification.md) · [Before and after](night/finale/README.md) · [Independent scores](night/finale/review.md)

**The final ten fixes shipped. The city remains uneven.** The opening, cable car and rooftop duel received much more attention than the rest of the map. Of 71 changed files under individual district directories since `04354e3fa`, 49 belonged to Dragon Gate. Shared systems also changed. Use the inherited game as the baseline. The December plans below are historical scope references.

| Question | Working estimate | Basis and limits |
| --- | ---: | --- |
| How much of the gap to the requested quality did we close? | About 50% | The unweighted mean of 42 scores rose from 4.50 to 7.24 out of 10. That closes roughly half the gap to 10. The later reviews covered more scenes, so this is a rough indicator. Photorealism remains at 5–6 and performance at 5–6. |
| [V3 remake](plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md#progress) | 40–50% | The inherited survey counted 567 of 1,120 rooms. That leaves 553 against the target. The first two of four district walks have partial evidence. The older campaign run reached M19. This pass verified M8–14 through the M15 prompt following the theatre repair. Both endings, neighbourhood depth and full device checks remain open. |
| [V3.1 whole-city graphics](plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3.1-graphics-PLAN.md#production-order) | 15–25% | The survey, selected buildings and shared lighting, weather and motion systems exist. Evidence is sparse for the full height of 24 districts, their reverse views, 375 exterior sections and physical phones. |

The plan ranges are low-confidence judgments about implementation. Neither plan has release sign-off. V3.1 expands V3 and the figures overlap.

### What shipped and what to do next

1. **Keep the fixes.** Alongside the kite flight, the work covers wet paving and foot contacts, the moving inspection, the roof duel, the blocked theatre path, crowd clearance, shop transactions, the darkroom and Nineteen. [The first roughly twelve hours](https://github.com/Raynos/nine-dragon-clean-room/compare/04354e3fa...3a009ee89) touched 477 source files and 283 test files in the shared checkout. File counts cannot establish time or quota spent per feature.
2. **Start away from Dragon Gate.** Walk Riverside, The Well and Black Streets from street to roof and back. Use the weakest return in each to choose the first repair. Recheck the [lost West Market detail](plans/NINE-DRAGON-CITY-SAGA/v3.1/evidence/dec30.md). Prioritize playable streets over further films.
3. **Measure the first second of takeoff and nearby faces.** One recorded release interval hit 116.6 ms. Median desktop walking performance across three runs was 51.02 fps at a 60 fps cap. Check on a real phone. Finish the campaign from retained saves through both endings and repeat the room census before claiming city coverage.

The [deployed game](https://github.com/Raynos/nine-dragon-clean-room/actions/runs/53082990063) is `14ee0a2ee`. The [test correction](https://github.com/Raynos/nine-dragon-clean-room/actions/runs/53085279023) at `0a0e89c43` passed GitHub CI after the wall swap check was made to run without a district selection. All 365 focused tests passed locally. No gameplay changes followed deployment. Local ZIPs are in `dist/`, the playable site in `dist-site/`. The [viewer](night/compare.html) works from the checkout.

## Historical handoff

**29 December checkpoint.** [Play the one public game](https://raynos.github.io/nine-dragon-clean-room/). The [build and cleanup record](plans/NINE-DRAGON-CITY-SAGA/v3/evidence/one-game.md) includes an earned M2 train ride and the Station Road ticket choice. The [campaign](plans/NINE-DRAGON-CITY-SAGA/v3/evidence/journey.md) reached M19 and the [room survey](plans/NINE-DRAGON-CITY-SAGA/v3/evidence/survey-rooms.md) counted 567 rooms. Keep the archive open.

## V3.1 whole-city graphics · 29 December 2026 UTC

Start with [A city worth looking back at](plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3.1-graphics-PLAN.md) and the [work map](plans/NINE-DRAGON-CITY-SAGA/v3.1/map.html). Build out the parts of each territory beyond its dressed streets first. The first large floor gaps are in Riverside, The Well and Black Streets. Finish the backs of the good streets too, then follow every way into the remaining accessible city. The [24 briefs](plans/NINE-DRAGON-CITY-SAGA/v3.1/DISTRICTS.md) and [outside approaches](plans/NINE-DRAGON-CITY-SAGA/v3.1/CROSSINGS.md) include staged first pictures and physical starts.

The 44.34% district and 31.91% exterior allocations describe space. Visual acceptance is still open. The [evidence procedure](plans/NINE-DRAGON-CITY-SAGA/v3.1/PROOF.md) separates the map, building census and later room, stair and walking builds. Rebuild against the current candidate, retain the old evidence and continue through the V3 production rows below.

## V3 remake plan · 29 December 2026 UTC

Start with the [remake plan](plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md) and [its first working session](plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md#first-working-session). The first rows cover saves, the city baseline and the thirteen repairs. The [field atlas](plans/NINE-DRAGON-CITY-SAGA/v3/atlas.html) is a planning snapshot. Open it locally to inspect a floor or export a list.

Implementation resumed on 29 December. Start from the [save replay](plans/NINE-DRAGON-CITY-SAGA/v3/evidence/saves.md), the [first walk](plans/NINE-DRAGON-CITY-SAGA/v3/evidence/firstwalk.md) and the [look receipts](LOOK.md). The old title wiped a level-seven save and an ordinary forward walk dropped through the first car lookout on all three layouts. Keep both as regressions. The [review book](plans/NINE-DRAGON-CITY-SAGA/v3/REVIEW.md) distinguishes observed results from open questions. The handoff below is historical.

## December handoff

26 December 2026 · **V3, the remaster, has stopped and is not finished.**
Nothing is running and nothing is half pushed. Start here if work goes on.

- **Play:** https://raynos.github.io/nine-dragon-clean-room/
- **Plan:** [V3 remaster](plans/NINE-DRAGON-CITY-SAGA/2026-12-25-opus-v3-remaster-PLAN.md).
  Its section "Where it stopped" says what is live and what proves it.
- **Last game commit:** `63243e3c0`.
- **Rules for helpers:** [HELPERS.md](../project/HELPERS.md). Push only with
  `node tools/ship.mjs`.

## Look at this first: checks still open on 26 December, 13:25

- **Full tests on `63243e3c0`:** run 51987302718, parts 1 and 2 passed, the
  rest not through yet.
- **Walks on `63243e3c0`:** mission 2 (51988689897) and mission 3
  (51988693278), both by finger, not through yet.

`gh run view <number>` shows each result.

## If work goes on, most visible first

There are no saved patches: on 26 December every leftover was finished or
deleted. Each of these starts from main.

1. **Try a real iPhone.** Never done, and neither is Safari. Does it crash or
   reload, does it get hot, what does the FPS counter say? Everything we know
   about phones comes from Chrome acting as one: memory peaks at 1.9 to
   2.1 GB, the goal is 1.6.
2. **Bare walls.** 31 places are done. Big stairwell walls still have much
   bare concrete, and beyond mission 5 nothing is hung.
3. **Rooms.** Half have a bare back wall, five fish shops look alike, and the
   door curtain hides Rope burn from the street. On phones 51 of 53 are shut.
4. **Temple hall** on Dragon Gate Square: a painted front, not a room yet.
5. **Light on people:** Ren Tao's face is too dark in talks in missions 2
   and 4.

## Known faults in the live game

- **Falls:** 20 open edges are known, 4 of them near a way (Wheel Makers).
  From 18 more edges a leap kills him.
- **Engine Row's railings:** two leaps take him over at five places, and he
  falls: (-216.5, -145), (-216.3, -158), (-213.5, -175.8), (-218.3, -228.8),
  (-220.5, -214.1). The fitter there hardly walks his round. The walk
  `engine-row` is red for both. That is older than 26 December's afternoon:
  `2d2c9a1e1` fails at the same six points.
- **Mission 6, the stair:** a clumsy player gets through within three tries in
  19 of 30. A 0.6 s pause after each blow made it 24; the goal is 27.
- **Stuck fights:** a man nobody can reach should come another way, or run off
  after 60 s. "Comes another way" was only ever seen in tests. If a man pops
  up in plain view, take `442d352ae` back, alone.
- **Slow pictures:** about 10 a lap round The Well's ring take over 33 ms; the
  goal is 2. Drawing Coffin Row in the worker, and sending big buffers in
  pieces, did not help.
- **Phones:** the city shows plain for about 1.3 s before the Night Market,
  and the floor at The Well's noodle counter is black.
- **Last Stair to The Wheel Makers:** Engine Row's railing bars the way at
  (-185, 400, -159). One jump gets him over. The floors the arrow knows run
  straight through it; the railing needs a gap before that column (1,1) can be
  felt anew.
- **Homes in the rock:** the doors have no landing and can't be opened.
- **The handcart event** in West Market was played with scripts clearing the
  gangs. Nobody has tried its real fight, or seen it start by itself.
- **Coat:** its tail flies up for a moment when he runs on to a landing.

## Waiting for the owner

- The iPhone try.
- Voices and music for the 45 s trailer.
- New pictures and films for the website and the showcase.
- Hosting, credits and terms.
- Final portraits, and the final looks and voices of Yun and Fei.

## Lessons that cost time

- Run every test that builds a wall or a street after changing plants or
  goods: `look/climb-wall`, `look/kit`, `look/hand-over`.
- After taking anything solid away, feel its floor column anew
  (`node tools/zone/ways.mjs`) and run `floors-carry` with `EVERY=1`.
- A skipped test is not a green one. Say which were skipped.
- A push throws the waiting test run out of GitHub's queue. Let the last one
  start before pushing papers.
- Never save half-done work as patches. Finish it or delete it the same day.
- Check types with `node tools/types.mjs`.

## Finding your way

- The game lives in `pages/one`. `pnpm dev` serves it on port 47331, under
  `one/`. Other folders in `pages/` are pages for the makers.
- `node tools/walk-there.mjs <walk>` plays a walk from `tools/walks` on GitHub.
- The old game, Dead Drop, is kept under the git tag
  [`dead-drop`](https://github.com/Raynos/nine-dragon-clean-room/tree/dead-drop).

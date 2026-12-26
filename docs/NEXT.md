# Next session · Nine Dragon City

26 December 2026 · **V3, the remaster, has stopped and is not finished.**
Nothing is running and nothing is half pushed. Start here if work goes on.

- **Play:** https://raynos.github.io/nine-dragon-clean-room/
- **Plan:** [V3 remaster](plans/NINE-DRAGON-CITY-SAGA/2026-12-25-opus-v3-remaster-PLAN.md).
  Its section "Where it stopped" says what is live and what proves it.
- **Last game commit:** `63243e3c0`.
- **Rules for helpers:** [HELPERS.md](../project/HELPERS.md). Push only with
  `node tools/ship.mjs`.

## Look at this first: checks still open on 26 December, 13:25

- **The walk `engine-row` is red on `63243e3c0`** (run 51988696406). Two leaps
  over a railing end in a fall at five places: (-216.5, -145), (-216.3, -158),
  (-213.5, -175.8), (-218.3, -228.8), (-220.5, -214.1). The fitter also hardly
  walks his round. Is it new? The same walk runs on `2d2c9a1e1`, before the
  afternoon (51989281736), and on `decae1c87`, before the paving (51989284876).
  If both are red too, it is old. If only the newest is, look at `842a4d942`
  and `63243e3c0`. `rails-hold` for Engine Row: 4 passed, 9 skipped.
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

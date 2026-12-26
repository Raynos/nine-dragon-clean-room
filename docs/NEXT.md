# Next session · Nine Dragon City

26 December 2026 · **V3, the remaster, has stopped and is not finished.**
Nothing is running and nothing is half pushed. Start here if work goes on.

- **Play:** https://raynos.github.io/nine-dragon-clean-room/
- **Plan:** [V3 remaster](plans/NINE-DRAGON-CITY-SAGA/2026-12-25-opus-v3-remaster-PLAN.md).
  Its section "Where it stopped" says what is live and what proves it.
- **Last game commit:** `2d2c9a1e1`. The full tests on GitHub are green.
- **Rules for helpers:** [HELPERS.md](../project/HELPERS.md). Push only with
  `node tools/ship.mjs`.

## Where the unfinished work is

Patches, pictures and a README for each area lie **only on the build Mac**, in
`~/.cache/nine-dragon-handover/v3/left/<area>/`. They are not in git: if that
folder goes, they are gone. Each README names the commit its patch was made
on, what was green and what is missing. Most patches are older than main, so
lay them on a copy first and run their tests again.

## Do first

1. **Try a real iPhone.** Never done, and neither is Safari. Does it crash or
   reload, does it get hot, what does the FPS counter say? Everything we know
   about phones comes from Chrome acting as one: memory peaks at 1.9 to
   2.1 GB, the goal is 1.6.
2. **The arrow to the Drowned Market** (`world/arrow-ahead.patch`). It says
   258 m; the test walks went 669 m and 1,291 m. The patch passes its own
   test. Still to run: the arrow's long tests (`LEADS=1`, `HELD=1`), the 31
   test files that use the arrow, and a walk.
3. **Clothes** (`people/clothes/`). Close up, people look like clay; this is
   the most visible fault left. The patch adds creases, weave and hems. To do:
   measure the cost (limit +0.1 ms at the Night Market) and judge the look.

## Then, most visible first

| What              | State                            | Area        |
|-------------------|----------------------------------|-------------|
| Bare walls        | 2 places done, list and tool     | `things`    |
|                   | ready                            |             |
| Homes in the rock | Trial; its last changes are      | `fronts`    |
|                   | neither built nor seen           |             |
| Rooms' look       | Bare back walls in half of them, | `rooms`     |
|                   | five fish shops alike, a curtain |             |
|                   | hides Rope burn                  |             |
| Rooms on phones   | 51 of 53 are shut, for memory    | `rooms`,    |
|                   |                                  | `mobile`    |
| Temple hall       | Planned, not built               | `rooms`     |
| Coffin maker,     | Built; the floors there must be  | `districts` |
| north arch,       | felt anew first                  |             |
| three pavings     |                                  |             |
| Ren Tao's face    | Patch ready, 7 of its 14 test    | `light`     |
| in talks          | files run, no cost measured      |             |
| Rim light on      | Look approved, no cost measured  | `light`     |
| people            |                                  |             |
| People's feet     | Draft; off on phones on purpose  | `feet`      |
| on stairs         |                                  |             |
| Fuller plants     | Taken back after three red       | `districts` |
|                   | tests; one has no mend yet       |             |
| Phone loading bar | Must be laid on main by hand     | `title`     |
| Train, sound, cat | Older main; never seen or heard  | `moving`    |
|                   | in the game                      |             |

## Known faults in the live game

- **Falls:** 20 open edges are known, 4 of them near a way (Wheel Makers).
  From 18 more edges a leap kills him. Lists: `moving/`.
- **Mission 6, the stair:** a clumsy player gets through within three tries in
  19 of 30. A 0.6 s pause after each blow made it 24; the goal is 27.
  Trial: `checker/stair-m6/`.
- **Stuck fights:** a man nobody can reach should come another way, or run off
  after 60 s. "Comes another way" was only ever seen in tests. If a man pops
  up in plain view, take `442d352ae` back, alone.
- **Slow pictures:** about 10 a lap round The Well's ring take over 33 ms; the
  goal is 2. Two ideas failed to help: `speed/`.
- **Phones:** the city shows plain for about 1.3 s before the Night Market,
  and the floor at The Well's noodle counter is black.
- **Soles** sink 5 cm into the paving in three districts (the three pavings
  above).
- **Coat:** its tail flies up for a moment when he runs on to a landing.

## Waiting for the owner

- The iPhone try.
- Voices and music for the 45 s trailer.
- New pictures and films for the website and the showcase.
- Hosting, credits and terms.
- Final portraits, and the final looks and voices of Yun and Fei.

## Uncommitted files in the working folder

They were left alone on purpose. Decide, then ship or delete them.

- `src/districts/west-market/{cart,cart-things,event}.ts` and
  `tests/districts/on-the-cart.test.ts`: a street event with a handcart in
  West Market. Written, but not hooked up, walked or measured.
- `src/zone/city/edges/878defec.json` and two empty lists beside it
  (`hatless-street`, `kite-roofs`): edges for White Wards and an empty entry
  for Cloud Gardens. Nobody has checked them.
- `.vitest/` (test output) and `docs/media/` (a note about the trailer).

## Lessons that cost time

- Run every test that builds a wall or a street after changing plants or
  goods: `look/climb-wall`, `look/kit`, `look/hand-over`.
- After taking anything solid away, feel its floor column anew
  (`node tools/zone/ways.mjs`) and run `floors-carry` with `EVERY=1`.
- A skipped test is not a green one. Say which were skipped.
- A push throws the waiting test run out of GitHub's queue. Let the last one
  start before pushing papers.
- Check types with `node tools/types.mjs`.

## Finding your way

- The game lives in `pages/one`. `pnpm dev` serves it on port 47331, under
  `one/`. Other folders in `pages/` are pages for the makers.
- `node tools/walk-there.mjs <walk>` plays a walk from `tools/walks` on GitHub.
- The old game, Dead Drop, is kept under the git tag
  [`dead-drop`](https://github.com/Raynos/nine-dragon-clean-room/tree/dead-drop).

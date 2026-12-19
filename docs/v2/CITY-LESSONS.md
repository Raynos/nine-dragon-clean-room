# What the generated city taught us

Jake walked the first city and called it "an absolutely chaotic mess" and "a
maze of alleyways". The no-traps tests could all pass and he would still be
right. They ask "can you get out?", never "do you know where you are?". A
designer has to answer the second; the generator only serves the design.

## Keep the generator for this

- Walls, towers and roofs round and behind a designed place, and the far side
  of a canyon.
- Colliders, light mesh and dressing data for 64 m cells, built alone and in
  any order, so the city streams.
- The steps, anchors and ledges on a wall, where the design says "climb here".
- Checking. The walk graph finds ground with no way home in seconds; the
  controller then walks, falls, glides and hooks it.

## Never let it decide this again

- The route: which streets exist, where they lead, and what joins what.
- The shape of a public space: its size, edges, floor and what stands in it.
- Where a street turns, forks, climbs or ends.
- A way in or out of a District. If a place lacks one, a person draws it.

Nor does drawing by hand cure it. Without one grown lane the plan still took
4.5 turns to the next District and showed 28 m of street. I threaded those
streets between boxes too. Grown lanes then took junctions from 233 to 428 and
climbs from 239 to 520.

## Sizes that worked

From the controller on the real colliders. The game's movement numbers are in
`v2/src/metrics.ts`.

| What | Size |
| --- | --- |
| Step up with one jump, with two | 2.3 m, 3.5 m at most |
| Headroom | 1.8 m; less is not ground |
| A side street leaving another | level until 1 m past its paving |
| A stair that folds back | over 4 m from its own lower leg |
| A court on a lane | only where the lane is level |
| Hook throw | 3 to 14.7 m long, 10.4 m up at most |
| Hook landing | flat, 2.6 by 3 m; 0.45 m clear each side of the rope |
| Spot to throw from | under 1.4 m of slope over 2 m |
| Two climbs | far enough apart that aim cannot pick the wrong hook |
| Climb through a street | its 1.9 m hole beside the paving, not in it |
| Updraft | 5.8 m radius, all the way up |
| Leaving an updraft | start 5 m over the exit, plus 0.3 m a metre |
| Slot out of an updraft | 8 m wide, 11 m tall |
| Station platform | straight for the whole length of the train |

## What makes a place a trap

1. A floor the plan calls joined, with nothing that takes you there. The nets
   had "exits" 5 to 15 m overhead and no climb.
2. A ring of rock between where you land and the only ladder. Until level 7,
   who fell on the grate over the Throat's floor could not leave it.
3. A drop of more than 3.5 m into a spot with no step, anchor or door.
4. A climb whose hook cannot be thrown: a deck in the rope's way, a slope to
   stand on, or a better hook beside it.
5. An updraft that ends too low to glide to its own exit, or under a lip.
6. A street that lets you walk off its edge at a fork, or meets another at a
   different height.
7. A state of the story. Test all five: the nets hid traps 1 and 2.
8. A map kinder than the city. Only trust ways the controller has walked.

## The plan as it is, in numbers

`node v2/src/city/measure.mjs` prints both tables for any plan. Lengths come
from street centre lines; `measure.ts` says how each number is counted.

- **St**: streets drawn + back lanes grown. **Dead**: street ends that meet
  nothing (four are the gates in the city's outer edge).
- **Junc**: three ways on or more. **Lvl**: unbroken climbs or descents of
  3.5 m or more.
- **See**: metres of street ahead in sight, on average.
- **Pl**: places. **>12**: places over 12 m wide at their narrowest.
- **Foot**: ways in or out on foot. **Other**: by hook, ladder, updraft, drop
  or ride.

| # | District | St | Dead | Junc | Lvl | See | Pl | >12 | Foot | Other |
| -: | --- | -: | -: | -: | -: | -: | -: | -: | -: | -: |
| 1 | Spire Foot | 5+1 | 1 | 5 | 5 | 23 | 1 | 1 | 4 | 2 |
| 2 | Cloud Terrace | 8+2 | 0 | 12 | 18 | 27 | 2 | 2 | 3 | 2 |
| 3 | The Balance | 8+2 | 2 | 12 | 20 | 28 | 1 | 1 | 1 | 4 |
| 4 | Kite Village | 6+6 | 2 | 20 | 21 | 23 | 1 | 1 | 6 | 3 |
| 5 | Tea Terraces | 8+6 | 3 | 18 | 30 | 25 | 2 | 2 | 4 | 2 |
| 6 | Water Tower Village | 8+4 | 0 | 14 | 16 | 24 | 2 | 2 | 2 | 7 |
| 7 | Dragon Gate Square | 13+5 | 1 | 26 | 29 | 32 | 4 | 4 | 14 | 5 |
| 8 | Through-Tower Station | 9+5 | 3 | 20 | 22 | 28 | 3 | 2 | 6 | 2 |
| 9 | West Market | 13+7 | 3 | 27 | 29 | 27 | 3 | 2 | 8 | 5 |
| 10 | Eighteen Steps | 10+5 | 1 | 21 | 28 | 24 | 1 | 1 | 7 | 3 |
| 11 | Pear Garden | 9+6 | 2 | 21 | 25 | 23 | 4 | 2 | 7 | 2 |
| 12 | Taiping Ward | 8+5 | 0 | 21 | 22 | 22 | 2 | 2 | 5 | 1 |
| 13 | Dragon Vein | 7+7 | 2 | 19 | 22 | 22 | 5 | 3 | 4 | 5 |
| 14 | Hanging Wall | 9+5 | 3 | 17 | 19 | 32 | 1 | 1 | 4 | 5 |
| 15 | Sparrow Town | 8+6 | 2 | 21 | 24 | 24 | 1 | 1 | 4 | 2 |
| 16 | Temple Street | 11+6 | 1 | 24 | 31 | 24 | 2 | 2 | 5 | 6 |
| 17 | Coffin Row | 7+7 | 2 | 21 | 21 | 21 | 2 | 2 | 4 | 2 |
| 18 | Black Lotus | 7+5 | 3 | 15 | 24 | 22 | 3 | 2 | 4 | 3 |
| 19 | Ghost Station | 11+5 | 1 | 20 | 26 | 24 | 3 | 1 | 3 | 5 |
| 20 | Furnace Ward | 7+5 | 1 | 10 | 18 | 24 | 2 | 2 | 0 | 6 |
| 21 | Pump Cathedral | 10+5 | 1 | 17 | 22 | 20 | 1 | 1 | 2 | 4 |
| 22 | Throat's Foot | 8+4 | 2 | 14 | 15 | 24 | 4 | 1 | 5 | 4 |
| 23 | Pile Forest | 11+4 | 0 | 24 | 23 | 26 | 2 | 1 | 6 | 2 |
| 24 | Fort Ward | 8+0 | 2 | 9 | 10 | 28 | 2 | 2 | 4 | 2 |
| | All | 209+113 | 38 | 428 | 520 | 25 | 54 | 41 | 112 | 84 |

Each entry below is a neighbour's number, then the turns over 45 degrees and
the junctions on the shortest way there from the middle of the District. Climbs
and drops count, rides do not.

| # | Next District: turns/junctions |
| -: | --- |
| 1 | 2: 2/0, 3: 0/1, 4: 8/2 |
| 2 | 1: 3/3, 4: 5/4, 5: 3/3 |
| 3 | 1: 1/3, 6: 9/6 |
| 4 | 1: 1/0, 2: 3/2, 5: 1/2, 6: 3/7, 7: 10/4 |
| 5 | 2: 5/5, 4: 4/4, 8: 7/5, 9: 3/4 |
| 6 | 3: 0/0, 4: 0/2, 10: 4/5, 14: 5/2 |
| 7 | 4: 11/3, 8: 0/4, 9: 3/2, 10: 0/0, 11: 4/0, 14: 0/1, 22: 2/0 |
| 8 | 5: 8/3, 7: 4/2, 9: 4/2, 11: 6/3 |
| 9 | 5: 8/5, 7: 4/4, 8: 4/1, 10: 4/5, 13: 1/1 |
| 10 | 6: 9/8, 7: 4/4, 9: 4/1, 12: 2/1, 14: 7/9 |
| 11 | 7: 7/2, 8: 4/3, 12: 3/4, 13: 0/3, 15: 9/5 |
| 12 | 10: 3/2, 11: 3/3, 13: 4/3, 16: 6/0 |
| 13 | 9: 0/0, 11: 8/5, 12: 7/3, 16: 4/0 |
| 14 | 6: 7/1, 7: 9/7, 10: 2/2, 17: 15/8, 18: 12/8 |
| 15 | 11: 7/5, 16: 1/5, 19: 4/3 |
| 16 | 12: 1/0, 13: 1/0, 15: 4/7, 19: 5/3, 20: 1/0, 22: 6/1 |
| 17 | 14: 4/3, 18: 4/4, 21: 5/5 |
| 18 | 14: 9/6, 17: 2/2, 21: 8/5 |
| 19 | 15: 5/5, 16: 7/4, 22: 1/3, 23: 4/4 |
| 20 | 16: 1/0, 23: 3/1 |
| 21 | 17: 0/0, 18: 7/5, 24: 9/6 |
| 22 | 16: 12/6, 19: 0/0, 23: 0/1, 24: 0/1 |
| 23 | 19: 8/10, 20: 7/10, 22: 1/6, 24: 3/4 |
| 24 | 21: 13/4, 22: 6/3, 23: 0/1 |

What "maze" means here:

- A walker sees 25 m ahead. The best District shows 32 m and the worst 20 m,
  so none opens up and none feels different.
- A way to the next District is 200 m, 4.4 turns and 3.2 junctions on average,
  and 15 turns at worst (Hanging Wall to Coffin Row).
- There is a junction every 88 m of street and a climb or descent every 73 m.
- Half of all streets are 4 m wide or less. 14 of 322 are 8 m or more.
- Places are not the shortage: 41 of 54 are over 12 m wide. Nothing leads the
  eye to them.

To beat it, per District: one long view from the main place to its landmark,
one or two turns to each neighbour, and a junction only where the choice means
something. These targets are a proposal, not a measurement.

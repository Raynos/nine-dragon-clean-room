# B11 · Edges and returns

## V02 reproduction

I repeated the rail and floor searches in city `878defec-7f242b7d` on
`72610018f`. This is the numbered 43-line gap survey, with the same endpoint
pairs kept separate when they border the same landing. There were 22 positive
directions at 21 pairs. The Kite Roofs pair appears in both directions. Leaving
Engine Row itself aside gives the 20 pairs in the handoff.

| Original lines | What still reproduced |
| --- | --- |
| 1–2, 5, 10–12, 15–28, 31–32 | None of these 22 pairs still triggered the search. |
| 3–4 | Foundry Stair, tin outside the landing at (−196,79,194). |
| 6–9 | Wheel Makers, including two ends of the same stair at (−186,400,−87). |
| 13–14, 29–30 | Temple Yard at (−175,110,92) and Hanging Village at (−177,333,−91). These four on the route are the boarding ends of the brass lift and the village wheel. |
| 33–35 | Two endpoint pairs on one opening at Tea Terraces and one at Gorge Lift. |
| 36–38 | (162.6,395.1,−98.6), (147,440.7,−174.6) and (−136.1,318.8,−118.7). |
| 39–41 | Engine Row and two Last Roof ends at (−209.5,431,−144.2) and (−189.5,472,−144.2). |
| 42–43 | Kite Roofs at (171.5,404.9,−133.3) and Kitchen Line at (−151.2,249.3,−6.8). |

These are **search hits**. The gap assertion passed in all 24 districts
because it only fails for unclassified openings within four metres of a way.
Six hits were within that distance, including the two on the tin. All six
already have entries in `tests/zone/meant-gaps.json`. The original search
omits doors installed by a moving ride at runtime and does not require a
successful approach from the path.

| Floor search | Run-ups | More than 6 m below | Died | Reset by the old boundary | Walked on by the old test |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dragon Gate | 346 | 122 | 16 | 0 | 106 |
| The Well | 802 | 162 | 1 | 117 | 44 |

The carryover count of 18 predates a reduction from two to one at The Well.
I reproduced 17. All 16 Dragon Gate deaths are from the 250 m deck. The
market is 24 m below, but the jump apex makes the fall exceed the lethal
25 m. At The Well the launch is in +x from (−34,196,7) at the 196 m inner
rim (−31.5,196,7). A single leap reaches a brace. A dodge and two jump
presses overshoot it and hit the next brace at (−18.5,171.8,7), more than
25 m below the apex. Reset, hanging from the brace, and an automatically
opened umbrella do not prove a safe route back.

Dragon Gate, Engine Row, Wheel Makers and Last Roof coordinates went to
the respective district owners. The ramp and M6 stair have independent checks.

### Repeat the original searches

Run from the repository root with the film present. The floor command was
red on the revision above. The gap commands need the printed directions
even on green.

```sh
DROPS=1 ONLY=the-well,dragon-gate TRACE=1 node tools/test.mjs --minutes 12 tests/zone/rails-hold.test.ts -- -t 'leaps at every edge of a floor' --disableConsoleIntercept
GAPS=1 ONLY=tea-terraces,gorge-lift,four-towers,gold-street,kite-roofs,kitchen-line,wheel-makers,last-roof,engine-row,foundry-stair,hanging-village,temple-yard node tools/test.mjs --minutes 5 tests/zone/rails-hold.test.ts -- -t 'between two railings' --disableConsoleIntercept
GAPS=1 ONLY=red-door,temple-stair,ring-foot,the-well,riverside-street,temple-stair-low,drowned-market,sparrow-town-steps,sparrow-town,ring-above,the-well-west,golden-carp node tools/test.mjs --minutes 5 tests/zone/rails-hold.test.ts -- -t 'between two railings' --disableConsoleIntercept
```

## V03 · On foot

The new tests keep the old endpoints even when a rail closes the gap. A cast
must find the takeoff floor, then the capsule must settle there. Each side has
a minimum number of real approaches. The probes run straight and obliquely,
at the centre and at both shoulders, walking, sprinting, dodging and driven by
a blow. They keep the lower storeys of the neighbouring districts in play.
The old search cut the world off 25 m beyond the district's bounds.

| Lines | What happened with the player in the city |
| --- | --- |
| 3–4 | The tin is below and behind the wall on Foundry Stair. Running at the wall from the terrace held. From eight positions on the tin, move east to (−195.86,78.98,193.67) and jump diagonally round the corner to (−193.5,79.35,191.4). All eight returned in under 5 s. |
| 13–14, 29–30, 33–35 | The static search misses the brass lift, village wheel, cable car and gorge lift gates. With their real closed bodies in place the run-ups held. With the ride running the player walked through the same opening and boarded each car. The Tea barrier is set back from the edge, so a 1.1 m run-up starts outside it. No permanent rail across any of these openings. |
| 36 | The open end belongs to Kite Stair. Seven of 24 approaches from the thin sill escaped. The green return joins the stair to the washers’ terrace. Jump south off the sill to get inside the terrace. Its walking entrance is farther east at x = 177.35. |
| 37 | The loft rail stopped short of the first iron flight at Mill Roofs. Thirteen of 36 approaches dropped through. The two new lengths follow the edge of the deck, then the plate. Both directions up to 457.68 m remain passable. |
| 38 | A short patch left a drop at either end. The rail now follows the open side of the laundry gallery up its outside stringer. The lower plate and short bay have their own return where a sprint could cost 39 m. Both stairs and the next turn remain open. |
| 42 | The original search started on the sloping middle rail. Starting on the actual treads reproduced 18 spills in 75 dodges down the six-flight stair. The five blind landings now have a red crosspiece on the returns. A hand catch needs a release and a step across to the next flight. The exit onto the bridge stays open. |
| 43 | The old mark is below the kitchen floor. From 250.12 m, 21 of 36 approaches went through the notch behind the pier. An iron rail joins the house to the terrace rail. The hook from the kitchen to the higher ledge remains usable. |

At **The Well**, the gap in the rail for a hanging stair continued around the
walk long after the stair had risen overhead. On 71 radial starts, 53 runs
and 55 sprints fell over 2 m. In mission movement, 19 single jumps and 13
dodges with two jump presses were lethal. A handrail stopped the runs but
left the original leap. A thin pipe still let him through. The open-sided
tin shelter and the handrail stop it together. Each piece of tin has the
same corners in the picture and in the physics world. The rail has no
extension of the mission boundary. The two hanging stairs remain the way
between levels.

An oblique sprint could still go over the rail as the first flight fell
away. Short iron spans follow that flight on the inside. The outside stays
open for descents. The old Well floor search now tried **777** leaps.
Forty came down more than 6 m. None died, fell on through or got shut in.
The old boundary set 20 back and 20 walked on. The 20 resets are excluded
from the return evidence below. The separate free-city approach tests run
without that boundary, including 71 starts on the outer walks and 41 at
the three stair mouths.

I repeated the gap search for Four Towers, Gold Street, Kitchen Line, Kite
Roofs, Kite Stair, Mill Roofs and The Well. Out of 104 pairs it still
reported 51 openings away from routes, **zero by a gang or on a way**.
These are counts for the seven districts only. The four working boarding
gates above stay open when the car is there.

### Two small islands in the walking survey

The node numbers come from the original survey. The tests use coordinates
so the samples survive a rebake. No floor or hook was moved for either.

* From 276180 and 276306 at (−168.5,250.54,30.5–31), jump west to the
  pavement at x = −171.69, y = 250.05. South along the shelf also works.
* From the nine floors among 1706939–1707246 at x = 176–177.5,
  y = 418.28–419.03 and z = −216 to −214.5, jump east to the tiles.
  Walk up to the ridge at 423.15 m, then throw to the last kite post.
  Throwing from the low edge alone did not establish an exit.

The first jump at all eleven points ended on solid ground with full health
in 2.02 s including settling. The nearest floor at each finish led onward
to at least 250 samples in the directed walking survey.

### How to repeat the returns

Run with the city film present. Each `RETURN` row records the launch, first
landing, loss from the apex, first useful action, seconds to that action,
seconds to safe footing and the finish. Times include landing stun and slow
motion. The clock starts at contact. For stairs the first action has to
make progress towards the next corner. For a line the correct iron has to
catch. A missed grapple, a rescue or a finish hanging by the hands fails.

```sh
EDGES_LEDGER=1 node tools/test.mjs --minutes 5 tests/v3/edges.test.ts tests/v3/edges-paths.test.ts tests/v3/edges-drops.test.ts tests/v3/edges-doors.test.ts tests/v3/edges-returns.test.ts -- --disableConsoleIntercept
GAPS=1 ONLY=the-well,four-towers,kite-roofs,kitchen-line,gold-street,mill-roofs,kite-stair node tools/test.mjs --minutes 5 tests/zone/rails-hold.test.ts -- -t 'between two railings' --disableConsoleIntercept
```

The pad follows known routes without opening a map. These runs measure
whether the moves work. They cannot measure how readily a new player
discovers the return.

| Launch and landing | Trips | Return | Latest first move (s) | Back on solid ground (s) |
| --- | ---: | --- | ---: | ---: |
| Hanging flights, Well shaft | 8 | Reach a lower ring, walk to the foot of the flight and climb back | 1.07 | 9.43–13.58 |
| Iron stair to the lofts | 4 | Cross the lower plate and climb the stair | 1.02 | 7.38–7.68 |
| Kitchen ledge to the deck | 6 | Hook to the ledge | 0.95 | 2.32–2.38 |
| Laundry gallery upper flight | 2 | Reach the lower turn and climb back | 0.38 | 1.77–1.80 |
| Tower stair | 8 | Climb to the top and take the landing | 1.03 | 2.28–4.22 |
| Six kite houses to the street or crosspiece | 18 | Throw back to the right roof | 0.95 | 1.35–2.20 |
| Street to the kite nets | 8 | Take the street iron, jump the bar if outside | 0.28 | 1.45–2.82 |
| Two updrafts, umbrella opened and folded by hand | 6 | Land in the net and hook to the street | 0.95 | 2.17–2.33 |

All **60** start from a floor and land on a lower one. Five extra interrupted
throws drop the player back to street level. Throwing again reached the
intended roof in 1.82–1.88 s. The twelve `GATE` runs drop from a double
jump on both sides of the M12 station door and both M18 doors, before and
after opening. They release from the lintel if needed and walk back to
the launch in at most 1.93 s from settled footing. The same capsule then
tries the passage on foot. Only the open state allows it through.

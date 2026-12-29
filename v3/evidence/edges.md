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

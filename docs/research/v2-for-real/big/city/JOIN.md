# One city out of three parts

The skeleton, the under city and the upper city, joined and checked as one. **The joined
city has no collapse verdict yet**, only a few trial runs of parts. Everything below is
about shapes, and about which pieces a test has seen.

## How to join

```
JOIN_DIR=<a folder in your scratch space> tools/join/join.sh
```

It takes three to seven minutes. It joins what is **committed**, never the shared folder, so
nobody's half-made edit gets in and every city has a commit's name. (`join.sh live` takes
the working files, for a look only.) If something doesn't build, the last good city stays.
`versions.json` says which version of every file went in, and which tester. At its end the
join runs the air check (`tools/air.mjs --plan`). Then, with the same `JOIN_DIR`:

| Script        | What it says                                               |
|---------------|------------------------------------------------------------|
| `clash.py`    | pieces inside each other, blocked streets, filled air,     |
|               | pieces with no way to the rock, floors inside the rock     |
| `untested.py` | pieces that no collapse run sees                           |
| `asdrawn.py`  | pieces tested in another shape, weight or strength than    |
|               | they are drawn                                             |
| `walk.py`     | which floors he can reach on foot                          |
| `parts.py`    | cuts the city into tests without cutting a structure       |
| `page.py`     | writes the lists below, after the five above               |
| `feet.py`     | feet that are drawn into other feet                        |
| `seams.py`    | where two buildings meet: do they share room, lie on each  |
|               | other, or only touch? Reads a table of first causes too    |
| `sunk.py`     | pieces so deep in rock that nothing holds them from below  |
| `hand.py`     | pressure in the rock, wind that lifts light pieces         |
| `test.py`     | one collapse test of the joined city                       |
| `togame.py`   | the city as one file for the game, piece for piece         |

## Rules for these lists

- **MUST** means that the collapse test of that part does not start before its list is
  empty.
- The game takes the drawn pieces. So in the end every piece is tested as it is drawn, or
  its owner writes the reason under "Left on purpose".
- Being on a run list is not a pass. It only means that a test looks at the piece.
- Mended things disappear at the next join. Strike them off when you have saved the file.
- What you leave on purpose goes under "Left on purpose", with the reason.
- **Where two buildings share room, the one that carries less gives way and keeps 0.2 m
  clear.** A joint can't mend that: of 46 seams that broke in city `e5c6107c`, 43 shared
  room. Only when just the joint is wrong does the join mend it, and it says so each time.
- Two feet in one place become one common foot, drawn once.
- Positions are x, y, z in metres, with the start at 0.

## One export, one runner, one answer

What holds a piece up belongs in the exported data, and what blows on it in the shared
files (`tools/city/teststand.py`, `scene.py`, `wind.py`). No lane adds rock, bolts, joints
or loads in a runner of its own. Otherwise the same house stands in one test and falls in
the next. A part must give the same answer inside a big test as alone, or the difference
has a cause with a name; `test.py` checks that on every run.

The skeleton's `tools/city/teststand.py` holds all kinds of support, the bolts and the
wind on signs. The join takes it as it is, and stops if a lane has changed it on the way
in. When the under city's patch moved into it, the same pieces gave the same export, piece
for piece and joint for joint, and the same blocks fell: tried on `d.spau0`, `d.terrace`,
`d.red`, `lantern`, `u.laststair` and `u.carp`.

Looked through on 22 December, all runners under `tools/`. What a lane still adds in a
runner of its own:

| Where                 | What it adds                                  | Owner    |
|-----------------------|-----------------------------------------------|----------|
| `upper/mytest.py`     | its own bolts, rock and wind. Out of use:     | upper    |
|                       | `careful.py` replaces it and adds nothing     |          |
| `under/fast.py`       | its own way to cut blocks small               | under    |
| `city/why.py`,        | the old wind, or gaps not cleaned up. For     | skeleton |
| `city/trial.py`       | finding causes only                           |          |

- The upper city's bolts are in its data since `f290db44`, and give the same result in both
  runners.
- **Wind:** until `c1e6a32e` all houses of a half counted as one building, so in a run with
  several of them most got too little wind and some too much. Zeros of the under city, the
  upper city, the wall stairs, the roads and the railway legs from such runs don't count
  until run again.
- The great bridges and the New Tower's bones have no runner of their own. The new stairs
  are not saved yet, so they were not looked at.

## Left on purpose

- The small houses round the start square stand on the hall's roof. They cover part of
  its floor, and do no harm there.
- The New Tower stands in the space kept for it on the Drum.

## Ways out and ways up

Rule: he can **walk**, by stairs, ramps and streets alone, from the lowest street to the
highest roof, and out by all four ways. `walk.py` checks it, with steps up to 0.55 m and
1.9 m of air, over everything that is drawn. In city `7a6db39c`:

- From the start square he reaches all 124 lengths of the street at 0 m, and nothing above
  +20 or below -23. 285 of 5,299 walkable floors are reached.
- **North and south:** he can walk to the edge of the model, over the dam and along the
  ridge.
- **West and east: neither tunnel can be entered.** The doors are at z -47 and z -55. The
  holes in the rock behind them are at z -19 to -9 (skeleton).
- No shelf of the six wall stairs leads to the next, and neither does any ring street of
  the four towers. New stairs are being built in `tools/city/stairs.py`.
- **A clash with the story:** `places.py` shuts the feet of four wall stairs (`Wgorge0`,
  `Wbowl0`, `Egorge0`, `Ebowl0`) with gates, and leaves the pump shaft as the only way up
  from the river. Missions 11 to 13 want that. So the gates must be able to open, and be
  open in the rest of the game.

## Places the missions need

Looked for by name in the model's own files, not yet looked at in pictures. These
were **not found**. The last column is a proposal:

| Place                                          | Mission      | Owner    |
|------------------------------------------------|--------------|----------|
| Terminus platform in the rock behind the       | M2, M19      | skeleton |
| market, and the branch down to it              |              |          |
| Loops of rail in the rock behind both walls    | M2           | skeleton |
| Train shed inside the east cliff               | M19          | skeleton |
| Shaft of the company lift, -50 to +145 (its    | M7           | skeleton |
| top room and two of its three clear roofs are  |              |          |
| there)                                         |              |          |
| Storm doors just under the start square        | M9, M19, M20 | skeleton |
| Water main: tank, shaft, pipe, grilles         | M19          | upper    |
| Burial wall and burial stair                   | M8           | under    |
| Zhen's bare roof, in sight of the ward         | M14          | upper    |
| Drum that winds in the village's four ropes    | M15          | upper    |
| Gallery of the seven doors                     | side story 1 | upper    |
| Records hall, over the front hall              | side story 12| upper    |

## The lists

<!-- lists: written by tools/join/page.py -->

Joined 05:58, city `7a6db39c`: 14086 skeleton, 64 band, 13634 under, 5469 upper pieces.

Four numbers of this join:

- pairs of buildings inside each other: **41**
- pieces that no test sees: **67** of 33253
- floors reached on foot: **285** of 5299
- pieces tested as they are drawn: **55%** (18436 of 33253). Another 21% are houses: one
  box in the drawing, one hollow box in the test

### Skeleton

**MUST. In no collapse run** (4)

- [ ] `spur bridge 39.seat`: 2 pieces, such as `spur bridge 39.seat0`
- [ ] `spur bridge `: 7 pieces, such as `spur bridge 39.arch`
- [ ] `spur bridge 72.seat`: 2 pieces, such as `spur bridge 72.seat0`
- [ ] `spur bridge 130.seat`: 2 pieces, such as `spur bridge 130.seat0`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (5)

- [ ] `lantern.market`: 1, the first at (2, -150, 4)
- [ ] `lantern.rim.0`: 32, the first at (50, -36, 9)
- [ ] `gauge.rim.0`: 24, the first at (29, 106, -136)
- [ ] `well.rim.0`: 24, the first at (-94, -62, 126)
- [ ] `drum.rim.0`: 32, the first at (163, -5, 144)

**MUST. Feet drawn into other feet or buildings** (89)

- [ ] With another owner: line.E2.foot-1 in d.nextlow.raft: 2.6 m deep over 44.4 m2,
  carrying 62.2 and 143.4 MN, at (150, -60, 9)
- [ ] With another owner: line.W1.foot-1 in d.gate.foot1: 2.0 m deep over 33.7 m2,
  carrying 189.2 and 14.4 MN, at (-94, -188, 8)
- [ ] With another owner: line.E2.foot-1 in d.nextlow.homes: 1.4 m deep over 42.4 m2,
  carrying 62.2 and 59.2 MN, at (150, -57, 9)
- [ ] With another owner: line.W1.foot-1 in d.gate.jamb1: 2.0 m deep over 15.0 m2,
  carrying 189.2 and 11.7 MN, at (-94, -186, 8)
- [ ] With another owner: d.hearth.f3 in line.W1.leg-1.0: 3.06 m deep over 7.2 m2,
  carrying 6.5 and 181.3 MN, at (-96, -184, 6)
- [ ] With another owner: line.W1.foot-1 in d.hearth.f3: 2.0 m deep over 7.8 m2,
  carrying 189.2 and 6.5 MN, at (-96, -186, 6)
- [ ] With another owner: arch.post0.-1 in u.gold23: 0.75 m deep over 8.8 m2, carrying
  13.7 and 1.6 MN, at (-173, 74, -70)
- [ ] With another owner: zero.Erow.0.raft in dam.endE.5.1: 1.73 m deep over 3.8 m2,
  carrying 10.3 and 25.5 MN, at (95, -3, -208)
- [ ] With another owner: d.duck0 in drum.floor, and 11 like it: 0.2 m deep over 21.6
  m2, carrying 0.9 and 27.4 MN, at (126, -186, 144)
- [ ] With another owner: u.lastlawn.leg2.0 in rise.Ebowl4.0.top, and 2 like it: 0.8 m
  deep over 3.5 m2, carrying 5.2 and 2.2 MN, at (221, 144, -39)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.4.prop: 0.5 m deep over 4.9 m2,
  carrying 67.9 and 0.1 MN, at (-145, -71, 8)
- [ ] With another owner: rise.Egorge4.0.0.street in u.rink: 0.3 m deep over 7.5 m2,
  carrying 13.4 and 8.3 MN, at (153, 80, -104)
- [ ] With another owner: d.slot3.3.0.pega in rise.Ebowl2.1.2.homes, and 1 like it: 0.7
  m deep over 2.9 m2, carrying 0.2 and 6.0 MN, at (131, -16, -46)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.boxb0, and 2 like it: 1.08 m deep
  over 1.7 m2, carrying 54.8 and 0.1 MN, at (126, -15, -53)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.top, and 1 like it: 0.8 m deep
  over 2.0 m2, carrying 67.9 and 3.1 MN, at (-142, -71, 11)
- [ ] With another owner: d.sump.1 in drum.floor, and 3 like it: 0.2 m deep over 6.8 m2,
  carrying 4.5 and 27.4 MN, at (128, -186, 148)
- [ ] With another owner: zero.W40 in d.kit0.4.6.prop1, and 1 like it: 0.5 m deep over
  2.7 m2, carrying 2.5 and 0.0 MN, at (-196, -1, 62)
- [ ] With another owner: zero.W39 in d.kit0.4.6.prop, and 9 like it: 0.5 m deep over
  2.6 m2, carrying 2.4 and 0.0 MN, at (-194, -1, 54)
- [ ] With another owner: u.rink in rise.Egorge4.0.0.pier: 0.5 m deep over 2.3 m2,
  carrying 8.3 and 12.7 MN, at (152, 80, -102)
- [ ] With another owner: line.W1.foot1 in d.hearth.b2, and 1 like it: 0.94 m deep over
  1.1 m2, carrying 189.2 and 7.9 MN, at (-98, -186, -8)
- [ ] With another owner: rise.Egorge4.1.0.wall1 in u.richA.raft: 0.6 m deep over 1.7
  m2, carrying 5.7 and 808.3 MN, at (156, 80, -120)
- [ ] With another owner: d.coffin.15.8.pega in high.W.leg-1.0: 0.7 m deep over 1.3 m2,
  carrying 0.4 and 51.6 MN, at (-95, -8, -147)
- [ ] With another owner: high.W.foot-1 in d.coffin.15.7.pegb: 0.48 m deep over 1.8 m2,
  carrying 56.7 and 0.3 MN, at (-95, -11, -148)
- [ ] With another owner: high.W.foot1 in d.coffin.15.5.pegb, and 1 like it: 0.48 m deep
  over 1.8 m2, carrying 56.7 and 0.4 MN, at (-95, -11, -160)
- [ ] With another owner: high.W.foot1 in d.coffin.15.6.pega: 0.48 m deep over 1.8 m2,
  carrying 56.7 and 0.2 MN, at (-95, -11, -159)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.3.homesa: 0.89 m deep over 0.9
  m2, carrying 67.9 and 0.7 MN, at (-142, -73, 10)
- [ ] With another owner: u.kite row24 in rise.Egorge4.1.top, and 3 like it: 0.38 m deep
  over 2.1 m2, carrying 1.3 and 2.4 MN, at (170, 144, -112)
- [ ] With another owner: zero.W33 in d.line1.raft1, and 1 like it: 0.7 m deep over 1.1
  m2, carrying 1.8 and 38.7 MN, at (-172, -1, 6)
- [ ] With another owner: d.slot3.3.0.pegb in rise.Ebowl2.1.2.homes, and 1 like it: 0.7
  m deep over 1.1 m2, carrying 0.2 and 6.0 MN, at (130, -16, -48)
- [ ] With another owner: cable top.-4.4 in u.kite row11, and 1 like it: 0.75 m deep
  over 1.0 m2, carrying 2.0 and 0.6 MN, at (222, 144, -76)
- [ ] With another owner: zero.W35 in d.line2.raft1: 0.8 m deep over 0.9 m2, carrying
  2.3 and 35.8 MN, at (-187, -1, 14)
- [ ] With another owner: d.slot3.3.0.pega.prop in rise.Ebowl2.1.2.homes, and 2 like it:
  1.41 m deep over 0.5 m2, carrying 0.0 and 6.0 MN, at (130, -19, -46)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.pegb, and 1 like it: 0.7 m deep
  over 1.0 m2, carrying 54.8 and 0.2 MN, at (126, -16, -53)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.road, and 1 like it: 0.28 m deep
  over 2.0 m2, carrying 54.8 and 0.3 MN, at (126, -16, -52)
- [ ] With another owner: high.W.foot-1 in d.coffin.15.7.pegb.prop, and 1 like it: 1.35
  m deep over 0.4 m2, carrying 56.7 and 0.0 MN, at (-95, -14, -148)
- [ ] With another owner: high.W.foot1 in d.coffin.15.5.pegb.prop, and 1 like it: 1.35 m
  deep over 0.4 m2, carrying 56.7 and 0.0 MN, at (-95, -14, -160)
- [ ] With another owner: high.W.foot1 in d.coffin.15.6.pega.prop: 1.35 m deep over 0.4
  m2, carrying 56.7 and 0.0 MN, at (-95, -14, -159)
- [ ] With another owner: line.W1.foot1 in d.hearth.f2: 0.75 m deep over 0.7 m2,
  carrying 189.2 and 7.9 MN, at (-93, -186, -6)
- [ ] With another owner: high.W.foot-1 in d.coffin.15.8.pega.prop: 1.23 m deep over 0.4
  m2, carrying 56.7 and 0.0 MN, at (-95, -12, -147)
- [ ] With another owner: d.slot3.3.0.pegb in rise.Ebowl2.1.2.wall1, and 1 like it: 0.7
  m deep over 0.6 m2, carrying 0.2 and 3.7 MN, at (129, -16, -48)
- [ ] With another owner: d.slot3.1.0.pega.prop in rise.Ebowl2.1.1.floor, and 1 like it:
  0.8 m deep over 0.5 m2, carrying 0.0 and 19.0 MN, at (130, -40, -46)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.pegb.prop, and 1 like it: 0.86 m
  deep over 0.4 m2, carrying 54.8 and 0.0 MN, at (127, -20, -53)
- [ ] With another owner: arch.post0.1 in u.carphall.0.eave: 0.67 m deep over 0.5 m2,
  carrying 30.3 and 113.1 MN, at (-183, 83, -47)
- [ ] With another owner: rise.Egorge5.1.0.street in u.gardenA.raft: 0.66 m deep over
  0.5 m2, carrying 30.2 and 251.5 MN, at (229, 144, -121)
- [ ] With another owner: zero.W29 in d.line0.raft-1, and 1 like it: 0.62 m deep over
  0.5 m2, carrying 1.4 and 31.2 MN, at (-161, -1, -16)
- [ ] With another owner: u.gardenA.raft in rise.Egorge5.1.0.pier2: 0.2 m deep over 1.5
  m2, carrying 251.5 and 1.0 MN, at (229, 145, -123)
- [ ] With another owner: d.slot3.3.0.pegb.prop in rise.Ebowl2.1.2.wall1, and 1 like it:
  0.72 m deep over 0.4 m2, carrying 0.0 and 3.7 MN, at (128, -19, -48)
- [ ] With another owner: rise.Wgorge0.0.0.street in d.shut.Wgorge00.foota, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 61.2 and 0.4 MN, at (-70, -187, -191)
- [ ] With another owner: rise.Wgorge0.0.0.street in d.shut.Wgorge00.footb, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 61.2 and 0.4 MN, at (-70, -187, -188)
- [ ] With another owner: rise.Wbowl0.0.0.street in d.shut.Wbowl00.foota, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 10.5 and 0.4 MN, at (-82, -187, -34)
- [ ] With another owner: rise.Wbowl0.0.0.street in d.shut.Wbowl00.footb, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 10.5 and 0.4 MN, at (-82, -187, -31)
- [ ] With another owner: rise.Egorge0.0.0.street in d.shut.Egorge00.foota, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 57.8 and 0.4 MN, at (57, -187, -98)
- [ ] With another owner: rise.Egorge0.0.0.street in d.shut.Egorge00.footb, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 57.8 and 0.4 MN, at (57, -187, -101)
- [ ] With another owner: rise.Ebowl0.0.0.street in d.shut.Ebowl00.foota, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 12.4 and 0.4 MN, at (125, -187, 44)
- [ ] With another owner: rise.Ebowl0.0.0.street in d.shut.Ebowl00.footb, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 12.4 and 0.4 MN, at (123, -187, 41)
- [ ] With another owner: d.coffin.15.6.pega in high.W.leg1.0: 0.22 m deep over 1.2 m2,
  carrying 0.2 and 51.6 MN, at (-95, -10, -159)
- [ ] With another owner: d.slot3.3.1.pega in rise.Ebowl2.1.2.wall1, and 2 like it: 0.64
  m deep over 0.4 m2, carrying 0.2 and 3.7 MN, at (128, -16, -49)
- [ ] With another owner: d.slot3.3.0.pegb.prop in rise.Ebowl2.1.2.floor, and 1 like it:
  0.56 m deep over 0.4 m2, carrying 0.0 and 10.8 MN, at (130, -20, -48)
- [ ] With another owner: rise.Ebowl2.1.0.wall1 in d.slot3.1.0.pegb.prop: 0.7 m deep
  over 0.3 m2, carrying 6.0 and 0.0 MN, at (128, -41, -48)
- [ ] With another owner: rise.Egorge4.1.0.floor in u.richA.raft: 0.39 m deep over 0.4
  m2, carrying 13.7 and 808.3 MN, at (157, 79, -119)
- [ ] With another owner: zero.W33 in d.line0.pod1, and 1 like it: 0.1 m deep over 1.5
  m2, carrying 1.8 and 159.4 MN, at (-169, -1, 6)
- [ ] With another owner: line.W3.foot1 in d.line1.foot-1: 0.48 m deep over 0.3 m2,
  carrying 28.2 and 24.3 MN, at (-176, -2, -11)
- [ ] With another owner: u.lastlawn.leg3.0 in rise.Ebowl4.1.3.wall1: 0.48 m deep over
  0.3 m2, carrying 5.2 and 3.2 MN, at (221, 131, -46)
- [ ] With another owner: zero.W33 in d.line1.half1, and 2 like it: 0.1 m deep over 1.4
  m2, carrying 1.8 and 36.9 MN, at (-172, 0, 6)
- [ ] With another owner: d.slot3.3.0.pega in rise.Ebowl2.1.2.lining, and 1 like it: 0.7
  m deep over 0.2 m2, carrying 0.2 and 1.4 MN, at (132, -16, -48)
- [ ] With another owner: d.slot3.3.0.pegb in rise.Ebowl2.1.2.lining, and 1 like it: 0.7
  m deep over 0.2 m2, carrying 0.2 and 1.4 MN, at (131, -16, -49)
- [ ] With another owner: u.fan row7 in rise.Wgorge4.1.top, and 3 like it: 0.14 m deep
  over 0.7 m2, carrying 1.3 and 2.6 MN, at (-180, 149, -179)
- [ ] With another owner: d.slot3.3.0.pegb.prop in rise.Ebowl2.1.2.homes: 0.42 m deep
  over 0.2 m2, carrying 0.0 and 6.0 MN, at (130, -19, -48)
- [ ] With another owner: u.ledgeN9 in rise.Wbowl3.0.3.floor: 0.36 m deep over 0.2 m2,
  carrying 0.2 and 7.6 MN, at (-170, 56, -57)
- [ ] With another owner: rise.Egorge4.1.0.wall1 in u.richA.s0: 0.3 m deep over 0.2 m2,
  carrying 5.7 and 726.7 MN, at (156, 90, -120)
- [ ] With another owner: u.engine row7 in rise.Wgorge5.1.top, and 3 like it: 0.12 m
  deep over 0.3 m2, carrying 0.9 and 2.2 MN, at (-222, 199, -177)
- [ ] With another owner: d.coffin.15.8.pega.prop in high.W.leg-1.0: 0.15 m deep over
  0.2 m2, carrying 0.0 and 51.6 MN, at (-95, -10, -147)
- [ ] With another owner: line.E2.foot-1 in d.redm0.0.7.prop: 0.25 m deep over 0.1 m2,
  carrying 62.2 and 0.1 MN, at (144, -59, 7)
- [ ] line.W3.foot-1 in zero.W34, and 1 like it: 0.9 m deep over 38.8 m2, carrying 28.2
  and 2.3 MN, at (-179, -1, 8)
- [ ] land.road SE.0 in prow.0.6.6, and 3 like it: 3.26 m deep over 6.4 m2, carrying
  222.8 and 33.9 MN, at (34, -186, 141)
- [ ] zero.W0 in dam.endW.5.0, and 3 like it: 0.8 m deep over 26.0 m2, carrying 1.9 and
  25.5 MN, at (-102, -1, -210)
- [ ] zero.E61 in dam.endE.5.0, and 3 like it: 0.8 m deep over 24.7 m2, carrying 1.9 and
  25.5 MN, at (89, -1, -209)
- [ ] zero.E61 in dam.2.5: 0.8 m deep over 24.3 m2, carrying 1.9 and 76.7 MN, at (86,
  -1, -211)
- [ ] zero.W0 in dam.23.5: 0.8 m deep over 19.6 m2, carrying 1.9 and 76.7 MN, at (-99,
  -1, -211)
- [ ] arch.post0.1 in rise.Wbowl3.1.3.homes, and 3 like it: 2.22 m deep over 5.3 m2,
  carrying 30.3 and 3.8 MN, at (-172, 56, -53)
- [ ] zero.W22 in zero.W23, and 61 like it: 0.9 m deep over 11.5 m2, carrying 1.9 and
  1.2 MN, at (-146, -1, -41)
- [ ] zero.E46 in zero.E47, and 60 like it: 0.9 m deep over 10.2 m2, carrying 2.2 and
  2.0 MN, at (92, -1, -94)
- [ ] arch.post2.-1 in zero.W18, and 1 like it: 0.9 m deep over 8.9 m2, carrying 44.5
  and 2.1 MN, at (-125, -1, -70)
- [ ] arch.post13.-1 in zero.E41, and 1 like it: 0.9 m deep over 8.6 m2, carrying 45.9
  and 2.2 MN, at (128, -1, -68)
- [ ] arch.post0.1 in rise.Wbowl3.0.1.floor, and 5 like it: 0.8 m deep over 9.0 m2,
  carrying 30.3 and 17.0 MN, at (-171, 18, -53)
- [ ] arch.post0.1 in rise.Wbowl3.0.top, and 1 like it: 0.8 m deep over 9.0 m2, carrying
  30.3 and 3.1 MN, at (-171, 74, -53)
- [ ] arch.post0.1 in rise.Wbowl3.0.0.floor, and 1 like it: 0.8 m deep over 8.9 m2,
  carrying 30.3 and 12.6 MN, at (-171, -1, -53)
- [ ] land.road SE.0 in prow.1.bz6.5, and 2 like it: 1.8 m deep over 3.3 m2, carrying
  222.8 and 0.8 MN, at (34, -153, 139)
- [ ] 56 more pairs inside this lane; feet.py names them

**Pieces inside each other** (15)

- [ ] `d.hearth` and `line.W1` at (-96, -175, 5): 817 m3, 4.0 m deep
- [ ] `d.nextlow` and `line.E2` at (146, -46, 7): 628 m3, 4.8 m deep
- [ ] `d.gate` and `line.W1` at (-93, -175, 8): 339 m3, 2.6 m deep
- [ ] `d.slot3.3.0` and `rise.Ebowl2` at (130, -11, -47): 35 m3, 2.7 m deep
- [ ] `rise.Egorge5` and `u.gardenA` at (234, 157, -116): 25 m3, 1.3 m deep
- [ ] `dam.end` and `zero.Erow.0` at (95, -2, -210): 11 m3, 1.7 m deep
- [ ] `d.coffin.15.8` and `high.W` at (-94, -6, -147): 10 m3, 0.7 m deep
- [ ] `rise.Ebowl4` and `u.lastlawn` at (223, 138, -45): 8 m3, 0.8 m deep
- [ ] `arch` and `u.gold23` at (-172, 75, -68): 7 m3, 0.8 m deep
- [ ] `d.court` and `line.W2` at (-144, -70, 8): 6 m3, 0.9 m deep
- [ ] `rise.Egorge5` and `u.footbridge.a` at (233, 170, -101): 6 m3, 2.2 m deep
- [ ] `arch` and `d.slot3.3.1` at (126, -14, -52): 6 m3, 1.1 m deep
- [ ] `rise.Egorge4` and `u.rink` at (158, 80, -103): 3 m3, 0.5 m deep
- [ ] `arch` and `d.slot3.1.1` at (126, -32, -52): 3 m3, 0.7 m deep
- [ ] Less than 3 m3 each, 26 pairs: `rise.Wbowl4` with `u.carphall`, `d.slot3.1.0` with
  `rise.Ebowl2`, `d.kit0` with `zero.W37`, `d.wellstair4` with `lantern`, `d.wellstair0`
  with `lantern`, `d.wellstair1` with `lantern`, `d.wellstair2` with `lantern`,
  `d.wellstair3` with `lantern`, `rise.Egorge4` with `u.kite row23`, `rise.Egorge4` with
  `u.kite row24`, `d.kit0` with `zero.W39`, `d.kit0` with `zero.W40`, `d.kit1` with
  `zero.W40`, `d.kit0` with `zero.W38`, `d.kit1` with `zero.W41`, `rise.Egorge4` with
  `u.richA`, `d.wellstair5` with `lantern`, `d.coffin.15.7` with `high.W`,
  `d.coffin.15.5` with `high.W`, `d.coffin.15.6` with `high.W`, `d.kit1` with
  `zero.W42`, `cable top` with `u.kite row12`, `d.line1` with `zero.W33`, `d.line2` with
  `zero.W35`, `cable top` with `u.kite row11`, `d.kit0` with `zero.W36`

**Not reached on foot from the start square** (14)

- [ ] `gauge`: 336 floors cut off, on 325 separate pieces of ground, y -186 to 128
- [ ] `lantern`: 275 floors cut off, on 18 separate pieces of ground, y -150 to -36
- [ ] `drum`: 220 floors cut off, on 19 separate pieces of ground, and 32 with no room
  to stand, y -186 to -5
- [ ] `prow`: 220 floors cut off, on 10 separate pieces of ground, and 10 with no room
  to stand, y -168 to -24
- [ ] `well`: 167 floors cut off, on 15 separate pieces of ground, y -186 to -62
- [ ] `rise.Wgorge`: 52 floors cut off, on 23 separate pieces of ground, y -186 to 200
- [ ] `rise.Egorge`: 50 floors cut off, on 21 separate pieces of ground, y -186 to 205
- [ ] `rise.Wbowl`: 44 floors cut off, on 19 separate pieces of ground, y -186 to 150
- [ ] `rise.Ebowl`: 42 floors cut off, on 19 separate pieces of ground, y -186 to 145
- [ ] `rise.Earm`: 32 floors cut off, on 14 separate pieces of ground, y -186 to 80
- [ ] `land`: 26 floors cut off, on 25 separate pieces of ground, y -150 to 70
- [ ] `rise.Warm`: 26 floors cut off, on 11 separate pieces of ground, y -186 to -18
- [ ] `arch`: 14 floors cut off, on 1 separate pieces of ground, y 88 to 88
- [ ] `rail`: 11 floors cut off, on 5 separate pieces of ground, y 28 to 28

**Streets with less than 1.2 m left** (2)

- [ ] `d.slot3.3.0.road` and 1 more at (129, -15, -48): 0.0 of 5 m left beside
  `rise.Ebowl2.1.2.homes`
- [ ] `u.footbridge.a` at (233, 172, -103): 0.7 of 2 m left beside
  `rise.Egorge5.0.1.wall`

**No touching way to the rock** (1)

- [ ] `spur bridge 130.seat1` at (7, -138, 82), said to stand on `prow.2.floor3.0`

**Floors inside the rock, with no room cut** (1)

- [ ] `prow.1.floor1.4` and 25 like it at (-14, -150, 130): up to 7.0 m in

**Tested in another shape, weight or strength than drawn** (4)

- [ ] Another shape: 1079 pieces, 2823 blocks in the test. Most in `gauge` (288, 40% of
  the drawn volume), `lantern` (224, 55% of the drawn volume), `rise` (192, 64% of the
  drawn volume), `drum` (192, 36% of the drawn volume), `well` (120, 47% of the drawn
  volume), and 7 more
- [ ] Houses, each tested as one hollow box: 1485 pieces, 2590 blocks in the test. Most
  in `gauge` (422), `drum` (372), `lantern` (294), `well` (221), `rise` (105), and 9
  more
- [ ] Weight set by hand: 14 pieces, 224 blocks in the test. Most in `arch` (14, lighter
  than steel)
- [ ] Look like another material: 877 pieces, 1114 blocks in the test. Most in `gauge`
  (288, looks like brick/rc/rc_old/stone, tested as box), `lantern` (224, looks like
  brick/rc/rc_old/stone, tested as box), `drum` (192, looks like brick/rc/rc_old/stone,
  tested as box), `well` (120, looks like brick/rc/rc_old/stone, tested as box), `arch`
  (51, looks like brick/rc/rc_old/stone, tested as steel), and 1 more

### The band at 0 m (skeleton)

**MUST. Feet drawn into other feet or buildings** (2)

- [ ] With another owner: zero.Erow.0.raft in dam.endE.5.1: 1.73 m deep over 3.8 m2,
  carrying 10.3 and 25.5 MN, at (95, -3, -208)
- [ ] With another owner: station.base1 in u.E3b0l0: 0.06 m deep over 0.0 m2, carrying
  30.8 and 40.9 MN, at (197, 0, 20)

**Pieces inside each other** (1)

- [ ] `dam.end` and `zero.Erow.0` at (95, -2, -210): 11 m3, 1.7 m deep

**In space the skeleton keeps** (1)

- [ ] `square.e5` at (26, 9, 139): 2.9 m into landing road SE

**Tested in another shape, weight or strength than drawn** (2)

- [ ] Houses, each tested as one hollow box: 56 pieces, 532 blocks in the test. Most in
  `ridge` (20), `square` (14), `ridgeback` (14), `fooktak` (2), `zero` (2), and 3 more
- [ ] Look like another material: 4 pieces, 24 blocks in the test. Most in `fooktak` (2,
  looks like steel, tested as rc), `ferry house` (2, looks like steel, tested as rc)

### Under city

**MUST. Left out by the export** (1)

- [ ] `d.legs`: 12 pieces, such as `d.legs.haunch1`

**MUST. Feet drawn into other feet or buildings** (74)

- [ ] With another owner: line.E2.foot-1 in d.nextlow.raft: 2.6 m deep over 44.4 m2,
  carrying 62.2 and 143.4 MN, at (150, -60, 9)
- [ ] With another owner: line.W1.foot-1 in d.gate.foot1: 2.0 m deep over 33.7 m2,
  carrying 189.2 and 14.4 MN, at (-94, -188, 8)
- [ ] With another owner: line.E2.foot-1 in d.nextlow.homes: 1.4 m deep over 42.4 m2,
  carrying 62.2 and 59.2 MN, at (150, -57, 9)
- [ ] With another owner: line.W1.foot-1 in d.gate.jamb1: 2.0 m deep over 15.0 m2,
  carrying 189.2 and 11.7 MN, at (-94, -186, 8)
- [ ] With another owner: d.hearth.f3 in line.W1.leg-1.0: 3.06 m deep over 7.2 m2,
  carrying 6.5 and 181.3 MN, at (-96, -184, 6)
- [ ] With another owner: line.W1.foot-1 in d.hearth.f3: 2.0 m deep over 7.8 m2,
  carrying 189.2 and 6.5 MN, at (-96, -186, 6)
- [ ] With another owner: d.duck0 in drum.floor, and 11 like it: 0.2 m deep over 21.6
  m2, carrying 0.9 and 27.4 MN, at (126, -186, 144)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.4.prop: 0.5 m deep over 4.9 m2,
  carrying 67.9 and 0.1 MN, at (-145, -71, 8)
- [ ] With another owner: d.slot3.3.0.pega in rise.Ebowl2.1.2.homes, and 1 like it: 0.7
  m deep over 2.9 m2, carrying 0.2 and 6.0 MN, at (131, -16, -46)
- [ ] With another owner: d.line2.raft-1 in u.carp.4.0.floor: 0.8 m deep over 2.5 m2,
  carrying 35.8 and 52.7 MN, at (-191, -1, -17)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.boxb0, and 2 like it: 1.08 m deep
  over 1.7 m2, carrying 54.8 and 0.1 MN, at (126, -15, -53)
- [ ] With another owner: d.line2.raft-1 in u.carp.4.0.street: 0.8 m deep over 2.1 m2,
  carrying 35.8 and 52.4 MN, at (-188, -1, -16)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.top, and 1 like it: 0.8 m deep
  over 2.0 m2, carrying 67.9 and 3.1 MN, at (-142, -71, 11)
- [ ] With another owner: d.sump.1 in drum.floor, and 3 like it: 0.2 m deep over 6.8 m2,
  carrying 4.5 and 27.4 MN, at (128, -186, 148)
- [ ] With another owner: zero.W40 in d.kit0.4.6.prop1, and 1 like it: 0.5 m deep over
  2.7 m2, carrying 2.5 and 0.0 MN, at (-196, -1, 62)
- [ ] With another owner: zero.W39 in d.kit0.4.6.prop, and 9 like it: 0.5 m deep over
  2.6 m2, carrying 2.4 and 0.0 MN, at (-194, -1, 54)
- [ ] With another owner: line.W1.foot1 in d.hearth.b2, and 1 like it: 0.94 m deep over
  1.1 m2, carrying 189.2 and 7.9 MN, at (-98, -186, -8)
- [ ] With another owner: d.coffin.15.8.pega in high.W.leg-1.0: 0.7 m deep over 1.3 m2,
  carrying 0.4 and 51.6 MN, at (-95, -8, -147)
- [ ] With another owner: high.W.foot-1 in d.coffin.15.7.pegb: 0.48 m deep over 1.8 m2,
  carrying 56.7 and 0.3 MN, at (-95, -11, -148)
- [ ] With another owner: high.W.foot1 in d.coffin.15.5.pegb, and 1 like it: 0.48 m deep
  over 1.8 m2, carrying 56.7 and 0.4 MN, at (-95, -11, -160)
- [ ] With another owner: high.W.foot1 in d.coffin.15.6.pega: 0.48 m deep over 1.8 m2,
  carrying 56.7 and 0.2 MN, at (-95, -11, -159)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.3.homesa: 0.89 m deep over 0.9
  m2, carrying 67.9 and 0.7 MN, at (-142, -73, 10)
- [ ] With another owner: zero.W33 in d.line1.raft1, and 1 like it: 0.7 m deep over 1.1
  m2, carrying 1.8 and 38.7 MN, at (-172, -1, 6)
- [ ] With another owner: d.slot3.3.0.pegb in rise.Ebowl2.1.2.homes, and 1 like it: 0.7
  m deep over 1.1 m2, carrying 0.2 and 6.0 MN, at (130, -16, -48)
- [ ] With another owner: zero.W35 in d.line2.raft1: 0.8 m deep over 0.9 m2, carrying
  2.3 and 35.8 MN, at (-187, -1, 14)
- [ ] With another owner: d.slot3.3.0.pega.prop in rise.Ebowl2.1.2.homes, and 2 like it:
  1.41 m deep over 0.5 m2, carrying 0.0 and 6.0 MN, at (130, -19, -46)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.pegb, and 1 like it: 0.7 m deep
  over 1.0 m2, carrying 54.8 and 0.2 MN, at (126, -16, -53)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.road, and 1 like it: 0.28 m deep
  over 2.0 m2, carrying 54.8 and 0.3 MN, at (126, -16, -52)
- [ ] With another owner: high.W.foot-1 in d.coffin.15.7.pegb.prop, and 1 like it: 1.35
  m deep over 0.4 m2, carrying 56.7 and 0.0 MN, at (-95, -14, -148)
- [ ] With another owner: high.W.foot1 in d.coffin.15.5.pegb.prop, and 1 like it: 1.35 m
  deep over 0.4 m2, carrying 56.7 and 0.0 MN, at (-95, -14, -160)
- [ ] With another owner: high.W.foot1 in d.coffin.15.6.pega.prop: 1.35 m deep over 0.4
  m2, carrying 56.7 and 0.0 MN, at (-95, -14, -159)
- [ ] With another owner: line.W1.foot1 in d.hearth.f2: 0.75 m deep over 0.7 m2,
  carrying 189.2 and 7.9 MN, at (-93, -186, -6)
- [ ] With another owner: high.W.foot-1 in d.coffin.15.8.pega.prop: 1.23 m deep over 0.4
  m2, carrying 56.7 and 0.0 MN, at (-95, -12, -147)
- [ ] With another owner: d.slot3.3.0.pegb in rise.Ebowl2.1.2.wall1, and 1 like it: 0.7
  m deep over 0.6 m2, carrying 0.2 and 3.7 MN, at (129, -16, -48)
- [ ] With another owner: d.slot3.1.0.pega.prop in rise.Ebowl2.1.1.floor, and 1 like it:
  0.8 m deep over 0.5 m2, carrying 0.0 and 19.0 MN, at (130, -40, -46)
- [ ] With another owner: arch.post13.1 in d.slot3.3.1.pegb.prop, and 1 like it: 0.86 m
  deep over 0.4 m2, carrying 54.8 and 0.0 MN, at (127, -20, -53)
- [ ] With another owner: zero.W29 in d.line0.raft-1, and 1 like it: 0.62 m deep over
  0.5 m2, carrying 1.4 and 31.2 MN, at (-161, -1, -16)
- [ ] With another owner: d.slot3.3.0.pegb.prop in rise.Ebowl2.1.2.wall1, and 1 like it:
  0.72 m deep over 0.4 m2, carrying 0.0 and 3.7 MN, at (128, -19, -48)
- [ ] With another owner: rise.Wgorge0.0.0.street in d.shut.Wgorge00.foota, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 61.2 and 0.4 MN, at (-70, -187, -191)
- [ ] With another owner: rise.Wgorge0.0.0.street in d.shut.Wgorge00.footb, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 61.2 and 0.4 MN, at (-70, -187, -188)
- [ ] With another owner: rise.Wbowl0.0.0.street in d.shut.Wbowl00.foota, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 10.5 and 0.4 MN, at (-82, -187, -34)
- [ ] With another owner: rise.Wbowl0.0.0.street in d.shut.Wbowl00.footb, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 10.5 and 0.4 MN, at (-82, -187, -31)
- [ ] With another owner: rise.Egorge0.0.0.street in d.shut.Egorge00.foota, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 57.8 and 0.4 MN, at (57, -187, -98)
- [ ] With another owner: rise.Egorge0.0.0.street in d.shut.Egorge00.footb, and 2 like
  it: 0.3 m deep over 0.9 m2, carrying 57.8 and 0.4 MN, at (57, -187, -101)
- [ ] With another owner: rise.Ebowl0.0.0.street in d.shut.Ebowl00.foota, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 12.4 and 0.4 MN, at (125, -187, 44)
- [ ] With another owner: rise.Ebowl0.0.0.street in d.shut.Ebowl00.footb, and 2 like it:
  0.3 m deep over 0.9 m2, carrying 12.4 and 0.4 MN, at (123, -187, 41)
- [ ] With another owner: d.coffin.15.6.pega in high.W.leg1.0: 0.22 m deep over 1.2 m2,
  carrying 0.2 and 51.6 MN, at (-95, -10, -159)
- [ ] With another owner: d.slot3.3.1.pega in rise.Ebowl2.1.2.wall1, and 2 like it: 0.64
  m deep over 0.4 m2, carrying 0.2 and 3.7 MN, at (128, -16, -49)
- [ ] With another owner: d.slot3.3.0.pegb.prop in rise.Ebowl2.1.2.floor, and 1 like it:
  0.56 m deep over 0.4 m2, carrying 0.0 and 10.8 MN, at (130, -20, -48)
- [ ] With another owner: rise.Ebowl2.1.0.wall1 in d.slot3.1.0.pegb.prop: 0.7 m deep
  over 0.3 m2, carrying 6.0 and 0.0 MN, at (128, -41, -48)
- [ ] With another owner: zero.W33 in d.line0.pod1, and 1 like it: 0.1 m deep over 1.5
  m2, carrying 1.8 and 159.4 MN, at (-169, -1, 6)
- [ ] With another owner: line.W3.foot1 in d.line1.foot-1: 0.48 m deep over 0.3 m2,
  carrying 28.2 and 24.3 MN, at (-176, -2, -11)
- [ ] With another owner: zero.W33 in d.line1.half1, and 2 like it: 0.1 m deep over 1.4
  m2, carrying 1.8 and 36.9 MN, at (-172, 0, 6)
- [ ] With another owner: d.slot3.3.0.pega in rise.Ebowl2.1.2.lining, and 1 like it: 0.7
  m deep over 0.2 m2, carrying 0.2 and 1.4 MN, at (132, -16, -48)
- [ ] With another owner: d.slot3.3.0.pegb in rise.Ebowl2.1.2.lining, and 1 like it: 0.7
  m deep over 0.2 m2, carrying 0.2 and 1.4 MN, at (131, -16, -49)
- [ ] With another owner: d.slot3.3.0.pegb.prop in rise.Ebowl2.1.2.homes: 0.42 m deep
  over 0.2 m2, carrying 0.0 and 6.0 MN, at (130, -19, -48)
- [ ] With another owner: d.coffin.15.8.pega.prop in high.W.leg-1.0: 0.15 m deep over
  0.2 m2, carrying 0.0 and 51.6 MN, at (-95, -10, -147)
- [ ] With another owner: line.E2.foot-1 in d.redm0.0.7.prop: 0.25 m deep over 0.1 m2,
  carrying 62.2 and 0.1 MN, at (144, -59, 7)
- [ ] d.legs.pier1.foot in d.riv7, and 9 like it: 3.0 m deep over 44.3 m2, carrying 31.6
  and 2.1 MN, at (46, -186, -168)
- [ ] d.legs.pier1.foot in d.riv7.raft, and 9 like it: 2.0 m deep over 47.3 m2, carrying
  31.6 and 8.2 MN, at (46, -188, -168)
- [ ] d.spa0.6.0.street in d.pen25.raft, and 1 like it: 1.3 m deep over 13.3 m2,
  carrying 1.5 and 26.6 MN, at (188, -187, 194)
- [ ] d.kit0.4.0.fw1.0 in d.kit1.0.0.fw.0, and 1 like it: 1.7 m deep over 7.6 m2,
  carrying 0.3 and 0.3 MN, at (-184, -73, 62)
- [ ] d.court.b5 in d.temple4, and 3 like it: 2.06 m deep over 4.4 m2, carrying 12.8 and
  1.5 MN, at (-147, -140, 30)
- [ ] d.kit0.4.0.wall1 in d.kit1.0.0.wall: 1.25 m deep over 6.9 m2, carrying 4.2 and
  32.0 MN, at (-187, -70, 65)
- [ ] d.fos1.3.0.floor in d.lid.arch14, and 1 like it: 1.1 m deep over 7.6 m2, carrying
  33.0 and 44.2 MN, at (-61, -187, 162)
- [ ] d.fos1.2.0.street in d.lid.deck15, and 7 like it: 0.2 m deep over 36.3 m2,
  carrying 6.0 and 9.0 MN, at (-72, -186, 165)
- [ ] d.fos1.3.0.wall1 in d.lid.deck14: 1.0 m deep over 7.0 m2, carrying 4.6 and 9.0 MN,
  at (-66, -186, 157)
- [ ] d.fos1.1.0.street in d.lid.arch16, and 2 like it: 1.1 m deep over 6.2 m2, carrying
  5.6 and 44.2 MN, at (-69, -187, 175)
- [ ] d.fos1.3.0.floor in d.lid.deck14, and 4 like it: 0.2 m deep over 26.0 m2, carrying
  33.0 and 9.0 MN, at (-67, -186, 159)
- [ ] d.block.raft in d.terrace.top4: 0.79 m deep over 6.0 m2, carrying 135.1 and 2.6
  MN, at (166, -59, 39)
- [ ] d.stack2 in d.lip.bx4.4: 1.35 m deep over 3.5 m2, carrying 40.4 and 0.2 MN, at
  (-115, -168, 83)
- [ ] d.shut.Wgorge00.foota in d.riv18.raft: 1.2 m deep over 3.9 m2, carrying 0.4 and
  7.2 MN, at (-66, -188, -192)
- [ ] d.pit.w in d.arc1.foot1: 0.7 m deep over 6.2 m2, carrying 7.2 and 5.4 MN, at (-38,
  -187, -106)
- [ ] 102 more pairs inside this lane; feet.py names them

**Pieces inside each other** (10)

- [ ] `d.hearth` and `line.W1` at (-96, -175, 5): 817 m3, 4.0 m deep
- [ ] `d.nextlow` and `line.E2` at (146, -46, 7): 628 m3, 4.8 m deep
- [ ] `d.gate` and `line.W1` at (-93, -175, 8): 339 m3, 2.6 m deep
- [ ] `d.line2` and `u.carp` at (-186, 9, -16): 91 m3, 1.4 m deep
- [ ] `d.slot3.3.0` and `rise.Ebowl2` at (130, -11, -47): 35 m3, 2.7 m deep
- [ ] `d.coffin.15.8` and `high.W` at (-94, -6, -147): 10 m3, 0.7 m deep
- [ ] `d.court` and `line.W2` at (-144, -70, 8): 6 m3, 0.9 m deep
- [ ] `arch` and `d.slot3.3.1` at (126, -14, -52): 6 m3, 1.1 m deep
- [ ] `arch` and `d.slot3.1.1` at (126, -32, -52): 3 m3, 0.7 m deep
- [ ] Less than 3 m3 each, 20 pairs: `d.slot3.1.0` with `rise.Ebowl2`, `d.kit0` with
  `zero.W37`, `d.wellstair4` with `lantern`, `d.wellstair0` with `lantern`,
  `d.wellstair1` with `lantern`, `d.wellstair2` with `lantern`, `d.wellstair3` with
  `lantern`, `d.kit0` with `zero.W39`, `d.kit0` with `zero.W40`, `d.kit1` with
  `zero.W40`, `d.kit0` with `zero.W38`, `d.kit1` with `zero.W41`, `d.wellstair5` with
  `lantern`, `d.coffin.15.7` with `high.W`, `d.coffin.15.5` with `high.W`,
  `d.coffin.15.6` with `high.W`, `d.kit1` with `zero.W42`, `d.line1` with `zero.W33`,
  `d.line2` with `zero.W35`, `d.kit0` with `zero.W36`

**Not reached on foot from the start square** (38)

- [ ] `d.black`: 289 floors cut off, on 181 separate pieces of ground, and 47 with no
  room to stand, y -239 to -199
- [ ] `d.coffin`: 207 floors cut off, on 87 separate pieces of ground, y -169 to -7
- [ ] `d.slot`: 102 floors cut off, on 65 separate pieces of ground, and 4 with no room
  to stand, y -177 to -11
- [ ] `d.block`: 106 floors cut off, on 41 separate pieces of ground, y -55 to -8
- [ ] `d.fos`: 76 floors cut off, on 14 separate pieces of ground, and 1 with no room to
  stand, y -186 to -120
- [ ] `d.spam`: 75 floors cut off, on 48 separate pieces of ground, y -119 to -56
- [ ] `d.spa`: 72 floors cut off, on 11 separate pieces of ground, y -186 to -126
- [ ] `d.spr`: 63 floors cut off, on 13 separate pieces of ground, y -186 to -120
- [ ] `d.fosm`: 63 floors cut off, on 33 separate pieces of ground, y -110 to -60
- [ ] `d.spau`: 61 floors cut off, on 44 separate pieces of ground, y -49 to -10
- [ ] `d.tie`: 61 floors cut off, on 61 separate pieces of ground, y -172 to -137
- [ ] `d.foum`: 60 floors cut off, on 34 separate pieces of ground, y -133 to -69
- [ ] `d.humm`: 59 floors cut off, on 54 separate pieces of ground, y -121 to -56
- [ ] `d.fosu`: 52 floors cut off, on 34 separate pieces of ground, y -49 to -11
- [ ] `d.fouu`: 47 floors cut off, on 38 separate pieces of ground, y -65 to -11
- [ ] `d.sprm`: 44 floors cut off, on 25 separate pieces of ground, y -112 to -58
- [ ] `d.kit`: 42 floors cut off, on 6 separate pieces of ground, y -70 to -15
- [ ] `d.temn`: 38 floors cut off, on 20 separate pieces of ground, y -140 to -70
- [ ] `d.humu`: 36 floors cut off, on 26 separate pieces of ground, y -46 to -11
- [ ] `d.red`: 30 floors cut off, on 10 separate pieces of ground, y -186 to -126
- [ ] `d.temb`: 30 floors cut off, on 5 separate pieces of ground, y -186 to -140
- [ ] `d.spru`: 28 floors cut off, on 19 separate pieces of ground, y -51 to -12
- [ ] `d.lid`: 27 floors cut off, on 1 separate pieces of ground, y -185 to -185
- [ ] `d.fou`: 25 floors cut off, on 9 separate pieces of ground, y -186 to -140
- [ ] `d.courtup`: 24 floors cut off, on 4 separate pieces of ground, y -97 to -70
- [ ] `d.redm`: 16 floors cut off, on 8 separate pieces of ground, y -126 to -58
- [ ] `d.tem`: 16 floors cut off, on 8 separate pieces of ground, y -140 to -70
- [ ] `d.switchup`: 15 floors cut off, on 3 separate pieces of ground, y -149 to -126
- [ ] `d.cofq`: 14 floors cut off, on 3 separate pieces of ground, y -186 to -173
- [ ] `d.yard`: 12 floors cut off, on 9 separate pieces of ground, y -173 to -146
- [ ] `d.legs`: 12 floors cut off, on 1 separate pieces of ground, y -173 to -173
- [ ] `d.court`: 12 floors cut off, on 1 separate pieces of ground, y -110 to -110
- [ ] `d.sump`: 12 floors cut off, on 1 separate pieces of ground, y -169 to -169
- [ ] `d.duck`: 12 floors cut off, on 12 separate pieces of ground, y -184 to -184
- [ ] `d.switch`: 9 floors cut off, on 1 separate pieces of ground, y -156 to -156
- [ ] `d.hearth`: 6 floors cut off, on 1 separate pieces of ground, y -160 to -160
- [ ] `d.last`: 6 floors cut off, on 3 separate pieces of ground, y -150 to -140
- [ ] `d.terrace`: 5 floors cut off, on 1 separate pieces of ground, y -58 to -58

**Streets with less than 1.2 m left** (1)

- [ ] `d.slot3.3.0.road` and 1 more at (129, -15, -48): 0.0 of 5 m left beside
  `rise.Ebowl2.1.2.homes`

**In air that must stay clear** (1)

- [ ] `d.lid.deck0` at (-82, -186, 48), 1.0 m into the fall and its mouth

**No touching way to the rock** (6)

- [ ] `d.arc0.arch` at (-46, -185, -160), said to stand on `d.arc0.foot0`,
  `d.arc0.foot1`
- [ ] `d.arc0` at (-46, -182, -160), said to stand on `d.arc0.arch`
- [ ] `d.arc2.arch` at (-50, -185, -82), said to stand on `d.arc2.foot0`, `d.arc2.foot1`
- [ ] `d.arc2` at (-50, -182, -82), said to stand on `d.arc2.arch`
- [ ] `d.arc3.arch` at (-66, -185, -36), said to stand on `d.arc3.foot0`, `d.arc3.foot1`
- [ ] `d.arc3` at (-66, -182, -36), said to stand on `d.arc3.arch`

**In space the skeleton keeps** (21)

- [ ] `d.nextlow.homes` at (154, -42, 11): 9.0 m into line legs 146
- [ ] `d.nextlow.homes` at (154, -42, 11): 6.3 m into cross street
- [ ] `d.hearth.rib2.0` at (-98, -164, -6): 5.0 m into line legs -95
- [ ] `d.lid.arch0` at (-97, -192, 51): 4.7 m into the gate and its stair
- [ ] `d.gate.head` at (-101, -164, 8): 3.6 m into line legs -95
- [ ] `d.block.posta1` at (182, -56, 41): 3.5 m into Red Door block and its gap
- [ ] `d.lid.foot0.-1` at (-66, -218, 46): 2.3 m into the open mouth of the buried river
- [ ] `d.bars.6` at (-79, -187, 41): 2.2 m into the open mouth of the buried river
- [ ] `d.bars.7` at (-79, -187, 45): 2.0 m into the gate and its stair
- [ ] `d.line1.foot-1` at (-173, -2, -14): 1.2 m into line legs -179
- [ ] `d.legs.pier2.foot` at (49, -186, -142): 1.1 m into landing gauge E-149
- [ ] `d.courtup0.2.3.homesa` at (-137, -73, 14): 1.0 m into line legs -146
- [ ] `d.humm0.0.7.needlea` at (84, -66, -66): 0.8 m into the great arch, east leg -1
- [ ] `d.slot13.4.0.pegb` at (-173, -17, 12): 0.7 m into line legs -179
- [ ] `d.rest0.ledge` at (-66, -222, 16): 0.7 m into the open mouth of the buried river
- [ ] `d.rest1.ledge` at (-66, -204, 18): 0.7 m into the open mouth of the buried river
- [ ] `d.lid.deck13` at (-70, -186, 148): 0.7 m into landing well S-86
- [ ] `d.lid.deck11` at (-63, -186, 133): 0.7 m into landing road SW
- [ ] `d.switch.b0` at (74, -175, -61): 0.6 m into landing lantern E-72
- [ ] `d.redm0.0.7.prop` at (141, -58, 7): 0.5 m into line legs 146
- [ ] `d.slot13.3.0.pegb` at (-173, -25, 12): 0.4 m into line legs -179

**Tested in another shape, weight or strength than drawn** (5)

- [ ] Another body is tested in their place: 287 pieces, 216 blocks in the test. Most in
  `d.block` (287)
- [ ] Another shape: 2479 pieces, 7266 blocks in the test. Most in `d.coffin` (414, 224%
  of the drawn volume), `d.slot` (212, 224% of the drawn volume), `d.spam` (150, 248% of
  the drawn volume), `d.fos` (136, 68% of the drawn volume), `d.spau` (130, 236% of the
  drawn volume), and 26 more
- [ ] Houses, each tested as one hollow box: 3447 pieces, 6637 blocks in the test. Most
  in `d.coffin` (483), `d.slot` (259), `d.spam` (225), `d.spau` (195), `d.fosm` (189),
  and 30 more
- [ ] Held by a concrete block that is tested but not drawn: 1728 pieces, 2579 blocks in
  the test. Most in `d.coffin` (414), `d.slot` (212), `d.spam` (150), `d.spau` (130),
  `d.fosm` (126), and 10 more
- [ ] Look like another material: 182 pieces, 499 blocks in the test. Most in `d.lip`
  (25, looks like brick/rc/rc_old/stone, tested as steel), `d.spam` (17, looks like
  steel, tested as rc), `d.fouu` (16, looks like steel, tested as rc), `d.fosm` (14,
  looks like steel, tested as rc), `d.fos` (13, looks like steel, tested as rc), and 16
  more

### Upper city

**MUST. In no collapse run** (1)

- [ ] `u.roofwalk`: 42 pieces, such as `u.roofwalk0`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (4)

- [ ] `u.beach.sand`: 1, the first at (-215, 112, -200)
- [ ] `u.kite0.ridge`: 7, the first at (186, 173, -221)
- [ ] `u.mover.flight0`: 16, the first at (127, 2, -79)
- [ ] `u.new.top0`: 32, the first at (154, 181, 143)

**MUST. Feet drawn into other feet or buildings** (35)

- [ ] With another owner: arch.post0.-1 in u.gold23: 0.75 m deep over 8.8 m2, carrying
  13.7 and 1.6 MN, at (-173, 74, -70)
- [ ] With another owner: u.lastlawn.leg2.0 in rise.Ebowl4.0.top, and 2 like it: 0.8 m
  deep over 3.5 m2, carrying 5.2 and 2.2 MN, at (221, 144, -39)
- [ ] With another owner: rise.Egorge4.0.0.street in u.rink: 0.3 m deep over 7.5 m2,
  carrying 13.4 and 8.3 MN, at (153, 80, -104)
- [ ] With another owner: d.line2.raft-1 in u.carp.4.0.floor: 0.8 m deep over 2.5 m2,
  carrying 35.8 and 52.7 MN, at (-191, -1, -17)
- [ ] With another owner: d.line2.raft-1 in u.carp.4.0.street: 0.8 m deep over 2.1 m2,
  carrying 35.8 and 52.4 MN, at (-188, -1, -16)
- [ ] With another owner: u.rink in rise.Egorge4.0.0.pier: 0.5 m deep over 2.3 m2,
  carrying 8.3 and 12.7 MN, at (152, 80, -102)
- [ ] With another owner: rise.Egorge4.1.0.wall1 in u.richA.raft: 0.6 m deep over 1.7
  m2, carrying 5.7 and 808.3 MN, at (156, 80, -120)
- [ ] With another owner: u.kite row24 in rise.Egorge4.1.top, and 3 like it: 0.38 m deep
  over 2.1 m2, carrying 1.3 and 2.4 MN, at (170, 144, -112)
- [ ] With another owner: cable top.-4.4 in u.kite row11, and 1 like it: 0.75 m deep
  over 1.0 m2, carrying 2.0 and 0.6 MN, at (222, 144, -76)
- [ ] With another owner: arch.post0.1 in u.carphall.0.eave: 0.67 m deep over 0.5 m2,
  carrying 30.3 and 113.1 MN, at (-183, 83, -47)
- [ ] With another owner: rise.Egorge5.1.0.street in u.gardenA.raft: 0.66 m deep over
  0.5 m2, carrying 30.2 and 251.5 MN, at (229, 144, -121)
- [ ] With another owner: u.gardenA.raft in rise.Egorge5.1.0.pier2: 0.2 m deep over 1.5
  m2, carrying 251.5 and 1.0 MN, at (229, 145, -123)
- [ ] With another owner: rise.Egorge4.1.0.floor in u.richA.raft: 0.39 m deep over 0.4
  m2, carrying 13.7 and 808.3 MN, at (157, 79, -119)
- [ ] With another owner: u.lastlawn.leg3.0 in rise.Ebowl4.1.3.wall1: 0.48 m deep over
  0.3 m2, carrying 5.2 and 3.2 MN, at (221, 131, -46)
- [ ] With another owner: u.fan row7 in rise.Wgorge4.1.top, and 3 like it: 0.14 m deep
  over 0.7 m2, carrying 1.3 and 2.6 MN, at (-180, 149, -179)
- [ ] With another owner: u.ledgeN9 in rise.Wbowl3.0.3.floor: 0.36 m deep over 0.2 m2,
  carrying 0.2 and 7.6 MN, at (-170, 56, -57)
- [ ] With another owner: rise.Egorge4.1.0.wall1 in u.richA.s0: 0.3 m deep over 0.2 m2,
  carrying 5.7 and 726.7 MN, at (156, 90, -120)
- [ ] With another owner: u.engine row7 in rise.Wgorge5.1.top, and 3 like it: 0.12 m
  deep over 0.3 m2, carrying 0.9 and 2.2 MN, at (-222, 199, -177)
- [ ] With another owner: station.base1 in u.E3b0l0: 0.06 m deep over 0.0 m2, carrying
  30.8 and 40.9 MN, at (197, 0, 20)
- [ ] u.gap1a in u.richC.s0: 5.28 m deep over 67.2 m2, carrying 18.8 and 344.1 MN, at
  (146, 90, -178)
- [ ] u.gap1b in u.richC.s0: 5.48 m deep over 59.2 m2, carrying 23.7 and 344.1 MN, at
  (152, 90, -178)
- [ ] u.gap1a in u.richC.front: 5.24 m deep over 52.4 m2, carrying 18.8 and 126.8 MN, at
  (142, 104, -178)
- [ ] u.gap1b in u.richC.rear: 5.48 m deep over 45.5 m2, carrying 23.7 and 150.4 MN, at
  (156, 104, -178)
- [ ] u.gold14~19050 in u.gold15~19051, and 9 like it: 3.16 m deep over 20.0 m2,
  carrying 5.2 and 12.2 MN, at (-165, 75, -87)
- [ ] u.W5j1.foot3 in u.W5j3.foot5, and 3 like it: 4.1 m deep over 15.5 m2, carrying
  26.4 and 11.7 MN, at (-240, 146, -73)
- [ ] u.richC.raft in u.gap1a: 0.6 m deep over 73.7 m2, carrying 425.6 and 18.8 MN, at
  (146, 80, -178)
- [ ] u.richC.raft in u.gap1b: 0.6 m deep over 64.7 m2, carrying 425.6 and 23.7 MN, at
  (152, 80, -178)
- [ ] u.gap1b in u.richC.link122.-1: 2.0 m deep over 13.7 m2, carrying 23.7 and 1.9 MN,
  at (152, 122, -174)
- [ ] u.gap1a in u.richC.lob01, and 1 like it: 4.93 m deep over 4.0 m2, carrying 18.8
  and 27.4 MN, at (144, 81, -172)
- [ ] u.gap1b in u.richC.lob02, and 1 like it: 4.69 m deep over 4.0 m2, carrying 23.7
  and 27.4 MN, at (154, 81, -172)
- [ ] u.fan row11 in u.laststair.strip0, and 3 like it: 0.75 m deep over 23.9 m2,
  carrying 1.5 and 144.0 MN, at (-184, 149, -146)
- [ ] u.gap1b in u.richC.lobcore: 1.41 m deep over 11.8 m2, carrying 23.7 and 41.6 MN,
  at (152, 81, -178)
- [ ] u.beachwall.0 in u.beach.ledge2, and 3 like it: 1.2 m deep over 11.5 m2, carrying
  51.3 and 0.8 MN, at (-182, 111, -204)
- [ ] u.fan row28 in u.fan row32, and 38 like it: 0.75 m deep over 17.9 m2, carrying 0.8
  and 0.6 MN, at (-228, 149, -66)
- [ ] 332 more pairs inside this lane; feet.py names them

**Pieces inside each other** (7)

- [ ] `d.line2` and `u.carp` at (-186, 9, -16): 91 m3, 1.4 m deep
- [ ] `rise.Egorge5` and `u.gardenA` at (234, 157, -116): 25 m3, 1.3 m deep
- [ ] `rise.Ebowl4` and `u.lastlawn` at (223, 138, -45): 8 m3, 0.8 m deep
- [ ] `arch` and `u.gold23` at (-172, 75, -68): 7 m3, 0.8 m deep
- [ ] `rise.Egorge5` and `u.footbridge.a` at (233, 170, -101): 6 m3, 2.2 m deep
- [ ] `rise.Egorge4` and `u.rink` at (158, 80, -103): 3 m3, 0.5 m deep
- [ ] Less than 3 m3 each, 6 pairs: `rise.Wbowl4` with `u.carphall`, `rise.Egorge4` with
  `u.kite row23`, `rise.Egorge4` with `u.kite row24`, `rise.Egorge4` with `u.richA`,
  `cable top` with `u.kite row12`, `cable top` with `u.kite row11`

**Not reached on foot from the start square** (62)

- [ ] `u.laststair`: 101 floors cut off, on 9 separate pieces of ground, and 23 with no
  room to stand, y 150 to 240
- [ ] `u.E3c`: 70 floors cut off, on 23 separate pieces of ground, and 33 with no room
  to stand, y 6 to 80
- [ ] `u.E3a`: 68 floors cut off, on 23 separate pieces of ground, and 34 with no room
  to stand, y 6 to 80
- [ ] `u.W5j`: 49 floors cut off, on 34 separate pieces of ground, and 24 with no room
  to stand, y 155 to 191
- [ ] `u.mover`: 44 floors cut off, on 32 separate pieces of ground, and 20 with no room
  to stand, y 2 to 80
- [ ] `u.vplank`: 54 floors cut off, on 42 separate pieces of ground, and 2 with no room
  to stand, y 84 to 141
- [ ] `u.W3a`: 39 floors cut off, on 9 separate pieces of ground, and 15 with no room to
  stand, y 8 to 75
- [ ] `u.v`: 0 floors cut off, on 0 separate pieces of ground, and 49 with no room to
  stand, y 84 to 141
- [ ] `u.carp`: 43 floors cut off, on 6 separate pieces of ground, and 2 with no room to
  stand, y 19 to 75
- [ ] `u.roofwalk`: 42 floors cut off, on 38 separate pieces of ground, y 10 to 191
- [ ] `u.tower road`: 39 floors cut off, on 1 separate pieces of ground, y 80 to 80
- [ ] `u.W3d`: 32 floors cut off, on 24 separate pieces of ground, and 5 with no room to
  stand, y 7 to 75
- [ ] `u.fan row`: 33 floors cut off, on 1 separate pieces of ground, y 150 to 150
- [ ] `u.E4f`: 22 floors cut off, on 8 separate pieces of ground, and 11 with no room to
  stand, y 89 to 121
- [ ] `u.new`: 32 floors cut off, on 8 separate pieces of ground, y 169 to 215
- [ ] `u.kite row`: 28 floors cut off, on 1 separate pieces of ground, y 145 to 145
- [ ] `u.W3b`: 15 floors cut off, on 8 separate pieces of ground, and 12 with no room to
  stand, y 8 to 75
- [ ] `u.gold`: 24 floors cut off, on 1 separate pieces of ground, y 75 to 75
- [ ] `u.clW315s`: 24 floors cut off, on 23 separate pieces of ground, y 3 to 75
- [ ] `u.clW41s`: 24 floors cut off, on 23 separate pieces of ground, y 78 to 150
- [ ] `u.clE323s`: 22 floors cut off, on 21 separate pieces of ground, y 3 to 70
- [ ] `u.clE42s`: 21 floors cut off, on 20 separate pieces of ground, y 83 to 145
- [ ] `u.clE418s`: 21 floors cut off, on 17 separate pieces of ground, y 83 to 145
- [ ] `u.goldlip`: 20 floors cut off, on 5 separate pieces of ground, y 82 to 82
- [ ] `u.engine row`: 19 floors cut off, on 1 separate pieces of ground, y 200 to 200
- [ ] `u.lastlawn`: 16 floors cut off, on 3 separate pieces of ground, and 2 with no
  room to stand, y 154 to 172
- [ ] `u.W5k`: 13 floors cut off, on 13 separate pieces of ground, and 5 with no room to
  stand, y 158 to 200
- [ ] `u.richA`: 17 floors cut off, on 2 separate pieces of ground, y 162 to 197
- [ ] `u.climb`: 16 floors cut off, on 9 separate pieces of ground, y 5 to 75
- [ ] `u.clW54s`: 16 floors cut off, on 15 separate pieces of ground, y 153 to 200
- [ ] `u.goldS`: 6 floors cut off, on 1 separate pieces of ground, and 9 with no room to
  stand, y 75 to 75
- [ ] `u.studio`: 3 floors cut off, on 3 separate pieces of ground, and 10 with no room
  to stand, y 95 to 107
- [ ] `u.ledgeN`: 10 floors cut off, on 1 separate pieces of ground, y 56 to 56
- [ ] `u.gardenA`: 9 floors cut off, on 2 separate pieces of ground, and 1 with no room
  to stand, y 153 to 162
- [ ] `u.ledge`: 9 floors cut off, on 1 separate pieces of ground, y 56 to 56
- [ ] `u.vpath`: 8 floors cut off, on 1 separate pieces of ground, and 1 with no room to
  stand, y 76 to 84
- [ ] `u.clE36h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 72
- [ ] `u.clE39h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 69
- [ ] `u.clE330h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 69
- [ ] `u.kite`: 7 floors cut off, on 1 separate pieces of ground, y 173 to 173
- [ ] `u.clW316h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 63
- [ ] `u.clW318h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 68
- [ ] `u.clE313s`: 7 floors cut off, on 7 separate pieces of ground, y 3 to 22
- [ ] `u.clE318h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 71
- [ ] `u.clE324h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 63
- [ ] `u.W5i`: 5 floors cut off, on 5 separate pieces of ground, and 1 with no room to
  stand, y 154 to 175
- [ ] `u.clW319h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 10 to 61
- [ ] `u.clW46h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 81 to 136
- [ ] `u.clE34h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 29 to 71
- [ ] `u.clE329h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 6 to 72
- [ ] `u.clE420h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 136
- [ ] `u.clE421h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 135
- [ ] `u.clE423h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 138
- [ ] `u.beach`: 5 floors cut off, on 2 separate pieces of ground, y 112 to 112
- [ ] `u.clW31h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 21 to 62
- [ ] `u.clW32h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 27 to 65
- [ ] `u.clW33h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 29 to 61
- [ ] `u.clW43h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 101 to 138
- [ ] `u.clW44h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 99 to 136
- [ ] `u.clE38h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 24 to 68
- [ ] `u.clE311h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 14 to 64
- [ ] `u.clE510h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 151 to 192

**Streets with less than 1.2 m left** (1)

- [ ] `u.footbridge.a` at (233, 172, -103): 0.7 of 2 m left beside
  `rise.Egorge5.0.1.wall`

**In space the skeleton keeps** (2)

- [ ] `u.carp.0.0.pier` at (-177, 9, -40): 4.0 m into W gate
- [ ] `u.footbridge.foot` at (234, 144, -89): 0.7 m into cable top

**Tested in another shape, weight or strength than drawn** (5)

- [ ] Another body is tested in their place: 2 pieces, 0 blocks in the test. Most in
  `u.beach` (2)
- [ ] Another shape: 37 pieces, 433 blocks in the test. Most in `u.carp` (25, 44% of the
  drawn volume), `u.beach` (12, 152% of the drawn volume)
- [ ] Houses, each tested as one hollow box: 1848 pieces, 14962 blocks in the test. Most
  in `u.new` (522), `u.E` (391), `u.W` (353), `u.clE` (104), `u.mover` (96), and 34 more
- [ ] Weight set by hand: 415 pieces, 1209 blocks in the test. Most in `u.W` (60,
  heavier than rc), `u.clE` (53, heavier than steel), `u.laststair` (42, heavier than
  steel), `u.clW` (38, heavier than steel), `u.vplank` (35, heavier than steel), and 28
  more
- [ ] Look like another material: 810 pieces, 2979 blocks in the test. Most in `u.clE`
  (208, looks like brick/rc/rc_old/stone, tested as steel), `u.laststair` (144, looks
  like brick/rc/rc_old/stone, tested as steel), `u.clW` (144, looks like
  brick/rc/rc_old/stone, tested as steel), `u.v` (133, looks like brick/rc/rc_old/stone,
  tested as steel), `u.engine` (40, looks like brick/rc/rc_old/stone, tested as steel),
  and 11 more

<!-- end of lists -->

## How the whole city will be tested

The city is made of structures that share nothing but rock. By far the largest is made of
the four towers, the great arch, the railway, the bridges and the roads: 15,460 pieces that
hold on to each other. `parts.py` puts everything into 9 tests. No structure is split: it
goes by the joints that the tester itself finds. Each piece is counted once, with all that
carries it and all that rests on it, and every joint between two owners is inside a test.

- `test.py` checks itself on every run. A structure must give the same answer alone as in
  its test, or the difference gets a cause with a name.
- **A part counts as standing only if nothing falls with small blocks either** (`fine=1`),
  at normal load. With big blocks the main tower once gave 0, and with small ones 7,467 of
  9,178 fell, because one foundation was drawn up into another. `feet.py` looks for such
  places.
- At the lock the whole city runs in one piece, with small blocks if that is possible.
- Then twenty supports are taken away, one at a time. What they held must come down, and
  nothing may stay in the air.
- Not covered: two structures on the same rock are judged apart. `hand.py` sums the
  pressure in the rock under both. The tester has no wind that lifts, so `hand.py` lists
  what weighs less than the wind pulls.

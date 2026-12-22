# One city out of three parts

The skeleton, the under city and the upper city, joined and checked as one. **The joined
city has no collapse verdict yet**, only a few trial runs of parts. Everything below is
about shapes, and about which pieces a test has seen.

## How to join

```
JOIN_DIR=<a folder in your scratch space> tools/join/join.sh
```

Building takes about three minutes of computing, 12 minutes on a crowded machine; the checks
at the end as long again. It joins what is **committed**, never the shared folder, so
nobody's half-made edit gets in and every city has a commit's name. (`join.sh live` takes
the working files, for a look only.) If something doesn't build, the last good city stays.
`versions.json` says which version of every file went in, and which tester.

At its end the join runs the air check (`tools/air.mjs --plan`), walks through the city
(`walk.py`, `floors.py`), and runs `rows.py`, `pins.py`, `hang.py`, `asdrawn.py` and
`edges.py`. Its last line, by `first.py`, is **the first line of every report**:

- pieces tested as drawn or on the safe side,
- pins that hold like clamps,
- pieces that hang from what they should carry,
- feet over an edge,
- feet that would slide,
- ways open on foot.

Before the lock that has to be 100%, four times 0, and all ways. A check without an answer
says so and never counts as 0. A collapse run adds whether the load from leaning was
counted. Then, with the same `JOIN_DIR`:

| Script        | What it says                                               |
|---------------|------------------------------------------------------------|
| `clash.py`    | pieces inside each other, blocked streets, filled air,     |
|               | pieces with no way to the rock, floors inside the rock     |
| `untested.py` | pieces that no collapse run sees                           |
| `asdrawn.py`  | pieces tested in another shape, weight or strength than    |
|               | they are drawn, and which of them the test treats too      |
|               | kindly: deeper, bigger, stronger or lighter than drawn     |
| `walk.py`     | which floors he can reach on foot                          |
| `floors.py`   | the same for streets, places of the missions and homes     |
|               | apart, and the whole way through the city                  |
| `way.py`      | which way he goes, point by point, for the game's own body |
| `islands.py`  | what is still cut off, with the shortest gap to each       |
| `rows.py`     | buildings with dense open rows, which need more wind       |
| `pins.py`     | pins that lie on several blocks and hold like clamps       |
| `hang.py`     | pieces that hang from what they should carry               |
| `edges.py`    | feet on rock that have air under them                      |
| `streets.py`  | long decks that hang or span and have no street name       |
| `slide.py`    | in `tools/feet`: feet that would slide, and feet without a |
|               | result, which never count as held                          |
| `alone.py`    | the buildings that fell in the whole city, once more alone |
| `drawn.py`    | what is only painted: a list for the game, and the parts   |
|               | over 3 m, which become measured pieces or go               |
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
- The game takes the drawn pieces. So every piece that carries must be tested as it is
  drawn, or worse than it is drawn, never better. Thinner is safe for the piece itself but
  not for what is under it: a thinner body still needs the full weight. Otherwise the owner
  writes the reason under "Left on purpose".
- Being on a run list is not a pass. It only means that a test looks at the piece.
- Mended things disappear at the next join. Strike them off when you have saved the file.
- What you leave on purpose goes under "Left on purpose", with the reason.
- **Where two buildings share room, the one that carries less gives way and keeps 0.2 m
  clear.** A joint can't mend that: of 46 seams that broke in city `e5c6107c`, 43 shared
  room. Only when just the joint is wrong does the join mend it, and it says so each time.
- Two feet in one place become one common foot, drawn once.
- Positions are x, y, z in metres, with the start at 0.
- **A street that hangs or spans says which street it is:** `"street": "arch"` on its piece,
  one short name per street (`arch`, `rail`, `goodnight` and so on). Streets on rock need
  none. The word goes into `pieces.json` and the game file, and no test reads it: with and
  without it, both testers let the same 56 of 288 blocks fall.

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

| Where               | What it adds                               | Owner    |
|---------------------|--------------------------------------------|----------|
| `under/fast.py`     | its own way to cut blocks small            | under    |
| `city/why.py`,      | the old wind, or gaps not cleaned up. For  | skeleton |
| `city/trial.py`     | finding causes only                        |          |

- `upper/mytest.py` had bolts, rock and wind of its own. Since `f72a8a5d` it only calls the
  shared runner.
- The upper city's bolts are in its data since `f290db44`, and give the same result in both
  runners.
- **Wind:** until `c1e6a32e` all houses of a half counted as one building, so in a run with
  several of them most got too little wind and some too much. Zeros of the under city, the
  upper city, the wall stairs, the roads and the railway legs from such runs don't count
  until run again.
- The great bridges, the stairs and the New Tower's bones have no runner of their own.

## Pins that are clamps

A pin over several blocks doesn't turn, so what must fall stays up. A run of a part stops at
the first one (`pincheck` in `teststand.py`, since 22 December, 06:00). A run of the whole
city goes on with `PINS=1`, and **its result is always written as "too kind at N clamps"**
until `pins.py` says 0. The city isn't locked before that. The run of city `7a6db39c` is
older than the check.

## Houses with an open shop front

In the test a house is one hollow box, equally strong in every direction. Along an open
shop front the real one is weaker. Two worked out by hand:

| House               | Walls           | Along the front | Box      | Share |
|---------------------|-----------------|----------------:|---------:|-------|
| `drum.1.16.homes`   | concrete, 0.2 m |        1,680 kN | 3,000 kN | 1/1.8 |
| `d.spau0.6.3.home3` | timber, 40 mm   |          160 kN |   262 kN | 1/1.6 |

Under weight and pull both boxes are weaker than the house. The cure is a frame round every
shop front: posts at both ends, a beam above, stiff corners. Until it is drawn, every house
counts with that share of its strength in everything (`FRONT` in `teststand.py`). **Brick
at 1/1.8 is assumed, not worked out.** Steel houses and the towers' cores stay as they are.

## Dense rows

The wind rule gives nothing to what stands 0.3 to 3 m behind something else. Behind an open
row of legs or props that is too kind. With half a share for them, the whole city would get
about 1% more, but these buildings over 10%. The rule stays as it is, and **these get their
last run with `WIND=1.5`**. `rows.py` measures it again at every join and warns when a
building over 10% is not on the list.

<!-- dense: written by tools/join/rows.py -->

| Building       | Wind along | kN today | More |
|----------------|------------|---------:|-----:|
| `d.slot3`      | z          |      549 |  63% |
| `d.slot5`      | z          |      721 |  45% |
| `d.slot4`      | z          |      773 |  44% |
| `d.spr0`       | z          |     3400 |  41% |
| `d.slot6`      | z          |      784 |  30% |
| `d.slot7`      | z          |      735 |  28% |
| `d.slot9`      | z          |      522 |  27% |
| `d.slot8`      | z          |      483 |  26% |
| `d.slot0`      | z          |      684 |  24% |
| `d.coffin`     | z          |    14540 |  23% |
| `d.bars`       | z          |      744 |  20% |
| `line.rakers`  | x          |      772 |  19% |
| `u.carp`       | z          |     5314 |  18% |
| `d.slot1`      | z          |      853 |  17% |
| `u.white`      | x          |      940 |  17% |
| `u.E4f4`       | x          |     1821 |  15% |
| `d.fosu1`      | z          |     2583 |  13% |
| `d.slot10`     | z          |      476 |  13% |

City `d479c9e3`.
<!-- /dense -->

## Left on purpose

- The small houses round the start square stand on the hall's roof. They cover part of
  its floor, and do no harm there.
- The New Tower stands in the space kept for it on the Drum.

## Ways out and ways up

Rule: he can **walk**, by stairs, ramps and streets alone, from the lowest street to the
highest roof, and out by all four ways. `walk.py` tries it with steps up to 0.55 m and
1.9 m of air, over everything that is drawn. Water (`water.py`) is no ground: up to 0.5 m
deep he wades, deeper is no way. `floors.py` says which ways work. Every join does both,
and the answer stands under "The numbers of this join". Homes need a door to a
reached street; nobody has to walk through each room.

- **A clash with the story:** `places.py` shuts the feet of four wall stairs (`Wgorge0`,
  `Wbowl0`, `Egorge0`, `Ebowl0`) with gates, and leaves the pump shaft as the only way up
  from the river. Missions 11 to 13 want that. So the gates must be able to open, and be
  open in the rest of the game.

## Places the missions need

Forty places of the missions are looked for at every join (`PLACES` in `floors.py`). Those
without a floor, or not in the model at all, stand under "Mission places still owed", with
their owner; a place drops out once he can stand there. Smaller things looked for by name
once, on 22 December, and not found. The last column is a proposal:

| Thing                                          | Mission      | Owner    |
|------------------------------------------------|--------------|----------|
| Branch down to the terminus platform           | M2, M19      | skeleton |
| Loops of rail in the rock behind both walls    | M2           | skeleton |
| Train shed inside the east cliff               | M19          | skeleton |
| Zhen's bare roof, in sight of the ward         | M14          | upper    |
| Drum that winds in the village's four ropes    | M15          | upper    |
| Gallery of the seven doors                     | side story 1 | upper    |
| Records hall, over the front hall              | side story 12| upper    |

## The lists

<!-- lists: written by tools/join/page.py -->

Joined 07:20, city `d479c9e3`: 24017 skeleton, 68 band, 13403 under, 5538 upper pieces.

Built from commit `c243f8f3`. The last change of each lane in it:

- skeleton: `c243f8f3` of 07:05, Test towers and bridges as drawn, refuse false pins in
  rock, add the ring stair; huts fall (plan)
- stairs: `e00fa24b` of 07:03, Lay small steps along the Gauge's spiral street, with a
  stair up from its floor (plan)
- bridges: `cd2770d0` of 06:42, Stand the great arch without its homes, the high bridges
  and the railway on feet that hold (plan)
- shared: `c243f8f3` of 07:05, Test towers and bridges as drawn, refuse false pins in
  rock, add the ring stair; huts fall (plan)
- under: `2f2020b6` of 06:38, Stand the under city's walls in the mended wind, and clear
  its houses out of others' feet (plan)
- upper: `13e4dab3` of 06:24, Hang 68 houses in the village, brace the Carp, and give
  way where two things share room (plan)

**First line:** city d479c9e3 of commit c243f8f3: 35136 of 43026 pieces (81%) tested as
drawn or on the safe side; at least 53 pins hold like clamps; 10 pieces hang from what
they should carry; 1 feet stand over an edge; sliding feet: NO ANSWER; 5 of 7 ways open
on foot.

The numbers of this join:

- pairs of buildings inside each other: **53**
- pieces that no test sees: **88** of 43026
- pieces tested as drawn or on the safe side: **81%** (35136 of 43026); tested kinder
  than drawn: **7605**
- streets, galleries, bridges and stairs reached on foot: **1832** of 4662
- places of the missions reached on foot: **13** of 40
- house blocks with a reached street at the wall: **1620** of 7437
- pieces in the air, by what is drawn: **0**; held at one side only: **4**; on too small
  a seat: **0**; decks too thin if they were concrete: **2**

The whole way on foot:

- **no**: from the lowest street (d.nave.walk0, -243 m) to the start; he gets down to
  -239 m
- yes: from every ring inside the main tower to the start; 7 of 7 rings
- **no**: from the start to the highest roof (+240); he gets up to 201 m
- yes: from the start to the west edge of the city
- yes: from the start to the east edge of the city
- yes: from the start to the north edge of the city
- yes: from the start to the south edge of the city

Mission places still owed, by owner:

- [ ] skeleton: the company lift (M7), not in the model
- [ ] skeleton: the station (M2, 19), no floor to stand on
- [ ] skeleton: the storm doors (M9, 19, 20), not in the model
- [ ] skeleton: the terminus in the rock (M2, 19), not in the model
- [ ] under: the burial wall and stair (M8), not in the model
- [ ] upper: the New Tower, floor 40 (M18), no floor to stand on
- [ ] upper: the cells (M17), no floor to stand on
- [ ] upper: the water main (M19), not in the model

Mission places, cut off: Red Door block, its rooms (M6), Red Door block, its roof (M5),
Black Streets (M3, 11), the flooded hall (M4), Hum Street, cable galleries (M5), Hum
Street, switch hall (M5), the changing room (M7), the gate and the hearth (M10), the
pump pit (M11), First Station, the walkway (M12, 13), Goodnight Bridge, the studio (M13,
19), the Hanging Village (M15), the Carp (M15), the cold ledge (M15), the beach (M16),
the ballroom (M17), the footbridge (M17), the last lawn (M17), the highest roof (M20).

### Skeleton

**MUST. In no collapse run** (4)

- [ ] `spur bridge 39.seat`: 2 pieces, such as `spur bridge 39.seat0`
- [ ] `spur bridge `: 27 pieces, such as `spur bridge 39.arch`
- [ ] `spur bridge 72.seat`: 2 pieces, such as `spur bridge 72.seat0`
- [ ] `spur bridge 130.seat`: 2 pieces, such as `spur bridge 130.seat0`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (5)

- [ ] `lantern.market`: 1, the first at (2, -150, 4)
- [ ] `lantern.rim.0`: 32, the first at (50, -36, 9)
- [ ] `gauge.rim.0`: 24, the first at (29, 106, -136)
- [ ] `well.rim.0`: 24, the first at (-94, -62, 126)
- [ ] `drum.rim.0`: 32, the first at (163, -5, 144)

**MUST. Pins that hold like clamps** (32)

- [ ] `zero.W34` on `line.W3.foot-1`: 4 joints, 4.6 m, at (-179, 0, 9)
- [ ] `lantern.st2.9.tip` on `d.wellstair1.flight`: 2 joints, 1.5 m, at (-27, -115, 16)
- [ ] `lantern.st2.9.f3r1.rail` on `d.wellstair1.flight`: 2 joints, 1.5 m, at (-22,
  -117, 23)
- [ ] `lantern.st2.9.f4r1.rail` on `d.wellstair1.flight`: 2 joints, 1.4 m, at (-25,
  -114, 18)
- [ ] `lantern.st2.9.f1l0.rail` on `d.wellstair1.flight`: 2 joints, 1.2 m, at (-12,
  -126, 34)
- [ ] `lantern.st2.9.l4` on `d.wellstair1.flight`: 2 joints, 0.9 m, at (-24, -117, 22)
- [ ] `lantern.st2.9.i3.rail` on `d.wellstair1.flight`: 2 joints, 0.9 m, at (-19, -120,
  25)
- [ ] `lantern.st2.9.l2` on `d.wellstair1.flight`: 2 joints, 0.8 m, at (-16, -124, 30)
- [ ] `lantern.st2.9.rock4` on `d.wellstair1.flight`: 2 joints, 0.8 m, at (-27, -115,
  17)
- [ ] `lantern.st2.9.arm3` on `d.wellstair1.flight`: 2 joints, 0.7 m, at (-22, -121, 28)
- [ ] `lantern.st2.9.arm4` on `d.wellstair1.flight`: 2 joints, 0.7 m, at (-27, -118, 23)
- [ ] `lantern.st2.9.i2.rail` on `d.wellstair1.flight`: 2 joints, 0.6 m, at (-15, -123,
  29)
- [ ] `gauge.1.23.lip` on `gauge.2.0.bracket2 + gauge.2.0.lip`: 2 joints, 0.6 m, at (17,
  -150, -142)
- [ ] `gauge.2.23.lip` on `gauge.3.0.bracket2 + gauge.3.0.lip`: 2 joints, 0.6 m, at (17,
  -127, -142)
- [ ] `gauge.3.23.lip` on `gauge.4.0.bracket2 + gauge.4.0.lip`: 2 joints, 0.6 m, at (17,
  -104, -142)
- [ ] `gauge.4.23.lip` on `gauge.5.0.bracket2 + gauge.5.0.lip`: 2 joints, 0.6 m, at (17,
  -81, -142)
- [ ] `gauge.5.23.lip` on `gauge.6.0.bracket2 + gauge.6.0.lip`: 2 joints, 0.6 m, at (17,
  -58, -142)
- [ ] `gauge.6.23.lip` on `gauge.7.0.bracket2 + gauge.7.0.lip`: 2 joints, 0.6 m, at (17,
  -35, -142)
- [ ] `gauge.7.23.lip` on `gauge.8.0.bracket2 + gauge.8.0.lip`: 2 joints, 0.6 m, at (17,
  -12, -142)
- [ ] `gauge.8.23.lip` on `gauge.9.0.bracket2 + gauge.9.0.lip`: 2 joints, 0.6 m, at (17,
  11, -142)
- [ ] `gauge.9.23.lip` on `gauge.10.0.bracket2 + gauge.10.0.lip`: 2 joints, 0.6 m, at
  (17, 34, -142)
- [ ] `gauge.10.23.lip` on `gauge.11.0.bracket2 + gauge.11.0.lip`: 2 joints, 0.6 m, at
  (17, 57, -142)
- [ ] `gauge.11.23.lip` on `gauge.12.0.bracket2 + gauge.12.0.lip`: 2 joints, 0.6 m, at
  (17, 80, -142)
- [ ] `lantern.st2.9.heel3` on `d.wellstair1.flight`: 2 joints, 0.5 m, at (-24, -118,
  22)
- [ ] `zero.W32` on `d.line1.foot-1 + line.W3.foot1`: 2 joints, 0.5 m, at (-172, 0, -5)
- [ ] `lantern.st2.9.hang3` on `d.wellstair1.flight`: 2 joints, 0.4 m, at (-24, -118,
  22)
- [ ] `lantern.st2.9.heel3` on `d.wellstair1.flight + lantern.st2.9.rock3`: 3 joints,
  0.4 m, at (-24, -118, 22)
- [ ] `lantern.st2.9.nib4` on `d.wellstair1.flight`: 2 joints, 0.1 m, at (-27, -115, 17)
- [ ] Stairs: `rise.Wgorge4.0.0.st_foot2` on `u.W4f0l0.base`: 2 joints, 3.8 m, at (-173,
  74, -176)
- [ ] Stairs: `rise.Wbowl2.0.0.st_floor` on `arch.shoe0.1`: 2 joints, 1.2 m, at (-127,
  -70, -43)
- [ ] Stairs: `rise.Wbowl4.1.3.st_sill` on `rock:rise.Wbowl4.1.3.st_sill:13006~02 +
  rock:rise.Wbowl4.1.3.st_sill:13006~12 + rock:rise.Wbowl4.1.3.st_sill:13006~22 +
  u.Ws4o3 + u.Ws4o3.base`: 5 joints, 0.5 m, at (-218, 150, -63)
- [ ] Stairs: `rise.Egorge4.1.0.st_floor` on `cliff.u_E4f4.0.0~11`: 2 joints, 0.3 m, at
  (165, 80, -110)

**MUST. Hangs from what it should carry** (2)

- [ ] `spur bridge 72.seat1` at (-3, -80, 82), from `spur bridge 72.arch`
- [ ] `spur bridge 130.seat1` at (7, -138, 82), from `spur bridge 130.arch`

**MUST. Feet drawn into other feet or buildings** (78)

- [ ] With another owner: d.switch.b4 in rise.Egorge0.0.0.side001, and 5 like it: 2.16 m
  deep over 4.8 m2, carrying 7.3 and 0.1 MN, at (67, -183, -95)
- [ ] With another owner: u.carphall.0 in rise.Wbowl3.1.0.st_fin2: 1.5 m deep over 5.7
  m2, carrying 161.0 and 23.4 MN, at (-182, 75, -44)
- [ ] With another owner: u.E4f4.3.0.wall1 in rise.Egorge4.0.0.st_fin0: 1.04 m deep over
  5.1 m2, carrying 3.2 and 24.3 MN, at (166, 80, -101)
- [ ] With another owner: rise.Wgorge4.1.3.st_heel2 in u.clW45h17, and 2 like it: 1.42 m
  deep over 3.4 m2, carrying 2.5 and 1.1 MN, at (-180, 140, -174)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_fin0, and 2 like it:
  3.6 m deep over 1.1 m2, carrying 8.1 and 24.3 MN, at (166, 80, -101)
- [ ] With another owner: d.duck0 in drum.floor, and 11 like it: 0.2 m deep over 21.6
  m2, carrying 0.9 and 27.4 MN, at (126, -186, 144)
- [ ] With another owner: d.hearth.b0 in rise.Wbowl0.1.0.side220, and 3 like it: 1.43 m
  deep over 2.2 m2, carrying 13.4 and 0.1 MN, at (-93, -177, -22)
- [ ] With another owner: u.rink in rise.Ebowl4.0.0.street, and 1 like it: 0.3 m deep
  over 13.2 m2, carrying 8.3 and 0.6 MN, at (204, 80, -40)
- [ ] With another owner: d.tem0.0.0.wall in rise.Wbowl1.1.0.side201: 1.03 m deep over
  3.0 m2, carrying 30.1 and 0.1 MN, at (-112, -137, -30)
- [ ] With another owner: d.sump.0 in drum.st0.0.f1, and 7 like it: 1.26 m deep over 2.2
  m2, carrying 4.5 and 0.1 MN, at (141, -184, 146)
- [ ] With another owner: rise.Egorge4.0.2.st_heel0 in u.E4f4.3.top: 0.8 m deep over 3.2
  m2, carrying 1.9 and 1.4 MN, at (169, 128, -100)
- [ ] With another owner: u.E4f4.1.0.wall in rise.Egorge4.0.0.st_f0, and 3 like it: 1.13
  m deep over 2.2 m2, carrying 7.6 and 0.1 MN, at (166, 82, -102)
- [ ] With another owner: rise.Egorge4.0.0.st_heel0 in u.E4f4.3.1.wall1, and 5 like it:
  1.02 m deep over 1.2 m2, carrying 0.6 and 3.7 MN, at (168, 88, -101)
- [ ] With another owner: rise.Egorge4.0.2.st_heel0 in u.E4f4.3.4.floor, and 3 like it:
  0.8 m deep over 2.7 m2, carrying 1.9 and 4.5 MN, at (170, 118, -101)
- [ ] With another owner: u.engine row5 in rise.Wgorge5.0.2.st_sill, and 1 like it: 0.5
  m deep over 4.3 m2, carrying 0.8 and 0.1 MN, at (-226, 200, -186)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.0.0.st_foot2: 0.7 m deep over
  3.0 m2, carrying 56.5 and 31.9 MN, at (-171, 73, -172)
- [ ] With another owner: u.kite row24 in rise.Egorge4.1.3.st_sill, and 1 like it: 0.5 m
  deep over 3.9 m2, carrying 1.1 and 0.1 MN, at (174, 144, -113)
- [ ] With another owner: d.sump.1 in drum.st0.0.arm4, and 3 like it: 1.4 m deep over
  1.3 m2, carrying 4.5 and 0.6 MN, at (137, -179, 157)
- [ ] With another owner: u.E4f4.2.0.wall in rise.Egorge4.0.0.side010, and 2 like it:
  0.55 m deep over 3.3 m2, carrying 7.0 and 0.1 MN, at (166, 86, -100)
- [ ] With another owner: u.E4f4.2.0.floor in rise.Egorge4.0.0.st_fin0, and 3 like it:
  0.5 m deep over 3.3 m2, carrying 3.8 and 24.3 MN, at (165, 80, -100)
- [ ] With another owner: rise.Wgorge4.1.3.st_heel2 in u.clW45h17.floor, and 1 like it:
  0.4 m deep over 3.9 m2, carrying 2.5 and 1.7 MN, at (-180, 140, -174)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.st_fin2: 0.5 m deep over 2.9
  m2, carrying 56.5 and 31.6 MN, at (-171, 74, -172)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_foot0, and 3 like it:
  0.3 m deep over 4.8 m2, carrying 4.4 and 24.6 MN, at (165, 79, -100)
- [ ] With another owner: d.sump.1 in drum.floor, and 3 like it: 0.2 m deep over 6.8 m2,
  carrying 4.5 and 27.4 MN, at (128, -186, 148)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_floor, and 2 like it:
  0.5 m deep over 2.4 m2, carrying 4.4 and 0.7 MN, at (165, 80, -102)
- [ ] With another owner: d.switch.cab3.8.0.2 in rise.Egorge0.0.1.side020, and 2 like
  it: 0.87 m deep over 1.3 m2, carrying 0.8 and 0.1 MN, at (65, -160, -94)
- [ ] With another owner: u.ledgeN9 in rise.Wbowl3.0.2.st_heel0: 0.45 m deep over 2.5
  m2, carrying 0.1 and 2.2 MN, at (-169, 56, -60)
- [ ] With another owner: u.E4f4.3.0.wall1 in rise.Egorge4.0.0.side010: 0.55 m deep over
  1.8 m2, carrying 3.2 and 0.1 MN, at (166, 86, -100)
- [ ] With another owner: d.sump.1 in drum.st0.0.l4, and 3 like it: 0.4 m deep over 2.3
  m2, carrying 4.5 and 0.2 MN, at (136, -177, 156)
- [ ] With another owner: u.ledgeN4 in arch.post0.-1: 0.45 m deep over 2.0 m2, carrying
  0.2 and 36.9 MN, at (-156, 56, -71)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_l1, and 2 like it: 0.45
  m deep over 2.0 m2, carrying 8.1 and 0.3 MN, at (167, 82, -103)
- [ ] With another owner: d.sump.1 in drum.st0.0.hang3, and 3 like it: 1.05 m deep over
  0.8 m2, carrying 4.5 and 0.1 MN, at (136, -178, 155)
- [ ] With another owner: u.clW45h17.cut in rise.Wgorge4.1.3.st_heel2, and 1 like it:
  0.91 m deep over 0.9 m2, carrying 2.2 and 2.5 MN, at (-181, 139, -174)
- [ ] With another owner: u.E4f4.3.0.wall1 in rise.Egorge4.0.0.st_heel0: 0.88 m deep
  over 0.8 m2, carrying 3.2 and 0.6 MN, at (168, 80, -101)
- [ ] With another owner: d.sump.2 in drum.st0.0.nib6, and 3 like it: 0.4 m deep over
  1.7 m2, carrying 4.5 and 0.0 MN, at (125, -172, 161)
- [ ] With another owner: line.W1.foot1 in d.hearth.f2: 0.74 m deep over 0.7 m2,
  carrying 188.1 and 7.0 MN, at (-93, -186, -6)
- [ ] With another owner: d.coffin.4.25.pegb in rise.Wbowl1.0.0.side021: 0.7 m deep over
  0.7 m2, carrying 0.3 and 0.1 MN, at (-104, -130, -45)
- [ ] With another owner: rise.Ebowl1.0.3.st_sill in d.nextlow.homes: 0.34 m deep over
  1.3 m2, carrying 0.2 and 34.6 MN, at (154, -58, 18)
- [ ] With another owner: u.kite row22 in rise.Egorge4.0.3.st_heel0, and 1 like it: 0.65
  m deep over 0.6 m2, carrying 1.2 and 2.3 MN, at (175, 144, -102)
- [ ] With another owner: d.sump.2 in drum.st0.0.heel6, and 3 like it: 0.43 m deep over
  0.9 m2, carrying 4.5 and 0.0 MN, at (126, -171, 161)
- [ ] With another owner: rise.Egorge4.0.2.st_heel0 in u.E4f4.3.4.homes, and 5 like it:
  0.41 m deep over 0.9 m2, carrying 1.9 and 1.6 MN, at (171, 119, -101)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.3.homesa: 0.66 m deep over 0.5
  m2, carrying 67.3 and 0.7 MN, at (-142, -73, 10)
- [ ] With another owner: u.clW45h17.pad-1 in rise.Wgorge4.1.3.st_heel2, and 1 like it:
  0.52 m deep over 0.6 m2, carrying 0.1 and 2.5 MN, at (-180, 136, -175)
- [ ] With another owner: u.E4f4.1.0.floor in rise.Egorge4.0.0.st_f0, and 1 like it:
  0.31 m deep over 1.0 m2, carrying 4.1 and 0.1 MN, at (164, 80, -101)
- [ ] With another owner: d.coffin.4.25.pegb.prop in rise.Wbowl1.0.0.side021: 0.55 m
  deep over 0.4 m2, carrying 0.0 and 0.1 MN, at (-104, -131, -44)
- [ ] With another owner: rise.Egorge4.0.1.st_heel0 in u.E4f4.3.3.shops, and 1 like it:
  0.33 m deep over 0.6 m2, carrying 1.5 and 2.0 MN, at (170, 110, -101)
- [ ] With another owner: rise.Wgorge4.1.3.st_heel2 in u.clW45h17.prop-1: 0.43 m deep
  over 0.4 m2, carrying 2.5 and 0.0 MN, at (-179, 138, -175)
- [ ] With another owner: zero.W33 in d.line0.pod1, and 1 like it: 0.1 m deep over 1.5
  m2, carrying 1.8 and 159.1 MN, at (-169, -1, 6)
- [ ] With another owner: zero.W33 in d.line1.half1, and 2 like it: 0.1 m deep over 1.4
  m2, carrying 1.8 and 36.9 MN, at (-172, 0, 6)
- [ ] With another owner: line.W3.foot1 in d.line1.foot-1: 0.46 m deep over 0.3 m2,
  carrying 27.7 and 24.3 MN, at (-176, -2, -11)
- [ ] With another owner: d.fou1.0.0.wall in rise.Warm0.1.0.side200: 0.23 m deep over
  0.6 m2, carrying 18.7 and 0.1 MN, at (-198, -183, 195)
- [ ] With another owner: d.sump.0 in drum.st0.0.f1r0.rail, and 7 like it: 1.21 m deep
  over 0.1 m2, carrying 4.5 and 0.0 MN, at (141, -184, 145)
- [ ] With another owner: d.sump.1 in drum.st0.0.i4.rail, and 3 like it: 1.1 m deep over
  0.1 m2, carrying 4.5 and 0.0 MN, at (135, -177, 155)
- [ ] With another owner: u.Ws4o3.base in rise.Wbowl4.1.3.st_sill: 0.48 m deep over 0.2
  m2, carrying 22.7 and 0.3 MN, at (-219, 150, -67)
- [ ] With another owner: d.slot2.1.1.pega.prop in rise.Ebowl2.1.0.side231: 0.47 m deep
  over 0.2 m2, carrying 0.0 and 0.1 MN, at (126, -45, -48)
- [ ] With another owner: d.sump.2 in drum.st0.0.rock6, and 3 like it: 0.4 m deep over
  0.2 m2, carrying 4.5 and 0.0 MN, at (126, -171, 161)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.street: 0.21 m deep over 0.3
  m2, carrying 56.5 and 0.5 MN, at (-168, 74, -173)
- [ ] With another owner: u.engine row6 in rise.Wgorge5.1.2.st_heel1, and 1 like it:
  0.25 m deep over 0.2 m2, carrying 0.7 and 1.9 MN, at (-225, 199, -182)
- [ ] With another owner: u.bridgehead.pier in arch.landing: 0.32 m deep over 0.1 m2,
  carrying 1.0 and 2.2 MN, at (175, 85, -74)
- [ ] With another owner: line.W1.foot1 in d.hearth.b1, and 1 like it: 0.2 m deep over
  0.1 m2, carrying 188.1 and 14.2 MN, at (-96, -186, -11)
- [ ] With another owner: d.sump.0 in drum.st0.0.post, and 1 like it: 0.15 m deep over
  0.1 m2, carrying 4.5 and 0.2 MN, at (141, -186, 145)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_f1l0.rail: 0.33 m deep
  over 0.0 m2, carrying 8.1 and 0.0 MN, at (166, 83, -103)
- [ ] line.W3.foot-1 in zero.W34, and 1 like it: 0.9 m deep over 38.5 m2, carrying 27.7
  and 2.3 MN, at (-179, -1, 8)
- [ ] zero.W0 in dam.endW.5.0, and 3 like it: 0.8 m deep over 26.0 m2, carrying 1.9 and
  25.5 MN, at (-102, -1, -210)
- [ ] zero.E61 in dam.endE.5.0, and 3 like it: 0.8 m deep over 24.7 m2, carrying 1.9 and
  25.5 MN, at (89, -1, -209)
- [ ] zero.E61 in dam.2.5: 0.8 m deep over 24.3 m2, carrying 1.9 and 76.7 MN, at (86,
  -1, -211)
- [ ] zero.W0 in dam.23.5: 0.8 m deep over 19.6 m2, carrying 1.9 and 76.7 MN, at (-99,
  -1, -211)
- [ ] zero.W22 in zero.W23, and 61 like it: 0.9 m deep over 11.5 m2, carrying 1.9 and
  1.2 MN, at (-146, -1, -41)
- [ ] zero.E46 in zero.E47, and 60 like it: 0.9 m deep over 10.2 m2, carrying 2.2 and
  2.0 MN, at (92, -1, -94)
- [ ] rise.Wbowl2.0.0.st_foot0 in arch.shoe0.1: 1.1 m deep over 5.8 m2, carrying 26.4
  and 282.4 MN, at (-123, -72, -46)
- [ ] arch.pad11.-1 in zero.E42, and 1 like it: 0.4 m deep over 13.4 m2, carrying 41.3
  and 2.4 MN, at (120, 0, -72)
- [ ] arch.pad12.1 in zero.E39, and 1 like it: 0.4 m deep over 12.6 m2, carrying 36.3
  and 1.9 MN, at (139, 0, -52)
- [ ] land.gauge E-35.0 in gauge E-35.seat1, and 1 like it: 1.1 m deep over 1.7 m2,
  carrying 157.2 and 11.6 MN, at (70, -41, -167)
- [ ] well.floor in well.st0.3.l0: 0.4 m deep over 4.2 m2, carrying 18.0 and 0.2 MN, at
  (-119, -186, 129)
- [ ] dam.3.0 in dam.endE.0.0: 0.36 m deep over 4.2 m2, carrying 776.1 and 574.5 MN, at
  (81, -186, -215)
- [ ] dam.22.0 in dam.endW.0.0: 0.36 m deep over 4.2 m2, carrying 776.1 and 574.5 MN, at
  (-93, -186, -215)
- [ ] land.low E.0 in low E.1.seat1: 0.87 m deep over 1.6 m2, carrying 24.8 and 7.7 MN,
  at (116, -116, -8)
- [ ] 45 more pairs inside this lane; feet.py names them

**Pieces inside each other** (28)

- [ ] `rise.Egorge4` and `u.E4f4` at (166, 104, -101): 1512 m3, 3.6 m deep
- [ ] `rise.Wgorge4` and `u.W4f0l0` at (-172, 103, -175): 588 m3, 2.8 m deep
- [ ] `d.tem0` and `rise.Wbowl1` at (-110, -127, -28): 223 m3, 2.2 m deep
- [ ] `d.switch` and `rise.Egorge0` at (67, -181, -95): 188 m3, 2.2 m deep
- [ ] `d.hearth` and `rise.Wbowl0` at (-95, -144, -22): 101 m3, 2.0 m deep
- [ ] `rise.Wgorge4` and `u.clW45h17` at (-180, 143, -175): 24 m3, 1.4 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r4` at (-26, -114, 18): 10 m3, 1.3 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r1` at (-13, -126, 32): 10 m3, 1.0 m deep
- [ ] `rise.Wbowl3` and `u.carphall` at (-172, 76, -48): 9 m3, 1.5 m deep
- [ ] `rise.Ebowl4` and `u.rink` at (206, 80, -38): 7 m3, 0.3 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r2` at (-16, -123, 29): 6 m3, 1.3 m deep
- [ ] `d.hearth` and `line.W1` at (-97, -165, -6): 5 m3, 0.9 m deep
- [ ] `rise.Wgorge4` and `u.clW45h15` at (-180, 129, -175): 5 m3, 0.4 m deep
- [ ] `d.sump` and `drum.st0.0.g4` at (136, -178, 156): 5 m3, 1.4 m deep
- [ ] `d.sump` and `drum.st0.16.g4` at (104, -178, 124): 5 m3, 1.4 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r5` at (-28, -113, 15): 4 m3, 0.7 m deep
- [ ] `d.sump` and `drum.st0.0.r1` at (141, -183, 146): 4 m3, 1.3 m deep
- [ ] `d.sump` and `drum.st0.16.r1` at (99, -183, 134): 4 m3, 1.3 m deep
- [ ] `d.nextlow` and `line.E2` at (143, -58, 4): 4 m3, 0.9 m deep
- [ ] `d.sump` and `drum.st0.0.g7` at (124, -170, 162): 4 m3, 0.7 m deep
- [ ] `d.sump` and `drum.st0.16.g7` at (116, -170, 118): 4 m3, 0.7 m deep
- [ ] `d.sump` and `drum.st0.0.r6` at (126, -171, 161): 3 m3, 1.1 m deep
- [ ] `d.sump` and `drum.st0.16.r6` at (114, -171, 119): 3 m3, 1.1 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.g2` at (-15, -124, 30): 3 m3, 1.0 m deep
- [ ] `d.sump` and `drum.st0.0.r7` at (123, -170, 162): 3 m3, 1.1 m deep
- [ ] `d.sump` and `drum.st0.16.r7` at (117, -170, 118): 3 m3, 1.1 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r3` at (-22, -118, 22): 3 m3, 0.9 m deep
- [ ] Less than 3 m3 each, 25 pairs: `d.wellstair4` with `lantern`, `d.wellstair5` with
  `lantern`, `d.wellstair3` with `lantern`, `d.wellstair0` with `lantern`,
  `d.wellstair1` with `lantern`, `d.wellstair2` with `lantern`, `rise.Wgorge5` with
  `u.engine row5`, `rise.Egorge4` with `u.kite row24`, `d.coffin.4.25` with
  `rise.Wbowl1`, `d.wellstair1` with `lantern.st2.9.g5`, `d.sump` with `drum.st0.0.g8`,
  `d.sump` with `drum.st0.16.g8`, `rise.Wgorge5` with `u.engine row6`, `d.court` with
  `line.W2`, `d.sump` with `drum.st0.0.r4`, `d.sump` with `drum.st0.16.r4`,
  `rise.Wbowl3` with `u.ledgeN9`, `rise.Egorge4` with `u.kite row23`, `arch` with
  `u.ledgeN4`, `d.sump` with `drum.st0.0.r3`, `d.sump` with `drum.st0.16.r3`,
  `d.nextlow` with `rise.Ebowl1`, `d.wellstair1` with `lantern.st2.9.g4`, `d.wellstair1`
  with `lantern.st2.9.r0`, `d.wellstair1` with `lantern.st2.9.g1`

**Not reached on foot from the start square** (8)

- [ ] `drum`: 367 floors cut off, on 15 separate pieces of ground, and 39 with no room
  to stand, y -186 to -5
- [ ] `prow`: 118 floors cut off, on 6 separate pieces of ground, and 10 with no room to
  stand, y -168 to -54
- [ ] `lantern`: 53 floors cut off, on 12 separate pieces of ground, and 1 with no room
  to stand, y -150 to -36
- [ ] `gauge`: 47 floors cut off, on 36 separate pieces of ground, y -171 to 128
- [ ] `well`: 46 floors cut off, on 9 separate pieces of ground, y -150 to -62
- [ ] `rise.Egorge`: 19 floors cut off, on 16 separate pieces of ground, y 83 to 126
- [ ] `rail`: 11 floors cut off, on 5 separate pieces of ground, y 28 to 28
- [ ] `land`: 8 floors cut off, on 3 separate pieces of ground, y -147 to -28

**Streets with less than 1.2 m left** (4)

- [ ] `lantern.st2.9.l5` and 1 more at (-27, -113, 16): 0.0 of 3 m left beside
  `d.wellstair1.flight`
- [ ] `drum.st0.0.l7` and 1 more at (124, -170, 162): 0.0 of 3 m left beside
  `d.sump.ring2`
- [ ] `rise.Egorge4.0.0.st_l1` and 5 more at (167, 83, -104): 0.0 of 2 m left beside
  `u.E4f4.2.0.homes`
- [ ] `u.ledgeN4` at (-156, 56, -72): 0.7 of 3 m left beside `arch.post0.-1`

**No touching way to the rock** (1)

- [ ] `spur bridge 130.seat1` at (7, -138, 82), said to stand on `prow.2.floor3.0`

**Floors inside the rock, with no room cut** (1)

- [ ] `prow.1.floor1.4` and 25 like it at (-14, -150, 130): up to 7.0 m in

**Tested kinder than drawn: deeper, bigger, stronger or lighter** (30)

- [ ] `rise`, `rail`: 1746 pieces, lighter, weight set by hand 0.12 times. Such as
  `rise.Egorge4.0.3.st_edge2.rail`
- [ ] `drum`, `rail`: 448 pieces, lighter, weight set by hand 0.12 times. Such as
  `drum.st2.1.o8.rail`
- [ ] `lantern`, `rail`: 416 pieces, lighter, weight set by hand 0.12 times. Such as
  `lantern.st5.19.e0.rail`
- [ ] `prow`, `rail`: 102 pieces, lighter, weight set by hand 0.12 times. Such as
  `prow.stair.land0.r10.rail`
- [ ] `well`, `rail`: 85 pieces, lighter, weight set by hand 0.12 times. Such as
  `well.st4.21.i3.rail`
- [ ] `gauge`, `rail`: 20 pieces, lighter, weight set by hand 0.12 times. Such as
  `gauge.st0.16.i9.rail`
- [ ] `lantern E-`, `l`: 16 pieces, lighter 0.24 times. Such as `lantern E-130.hall.l0`
- [ ] `lantern E-`, `r`: 16 pieces, lighter 0.24 times. Such as `lantern E-130.hall.r0`
- [ ] `lantern E-`, `roof`: 16 pieces, lighter 0.24 times. Such as `lantern
  E-150.hall.roof0`
- [ ] `arch`, `deck`: 15 pieces, lighter, weight set by hand 0.50 times. Such as
  `arch.deck4`
- [ ] `drum E-`, `l`: 10 pieces, lighter 0.24 times. Such as `drum E-54.hall.l2`
- [ ] `drum E-`, `r`: 10 pieces, lighter 0.24 times. Such as `drum E-54.hall.r2`
- [ ] `drum E-`, `roof`: 10 pieces, lighter 0.24 times. Such as `drum E-54.hall.roof2`
- [ ] `gauge E-`, `l`: 7 pieces, lighter 0.24 times. Such as `gauge E-102.hall.l3`
- [ ] `gauge E-`, `r`: 7 pieces, lighter 0.24 times. Such as `gauge E-102.hall.r3`
- [ ] `gauge E-`, `roof`: 7 pieces, lighter 0.24 times. Such as `gauge E-102.hall.roof3`
- [ ] `spur bridge `, `l`: 7 pieces, lighter 0.24 times. Such as `spur bridge
  72.hall.l3`
- [ ] `spur bridge `, `r`: 7 pieces, lighter 0.24 times. Such as `spur bridge
  72.hall.r3`
- [ ] `spur bridge `, `roof`: 7 pieces, lighter 0.24 times. Such as `spur bridge
  72.hall.roof3`
- [ ] `drum S-`, `l`: 5 pieces, lighter 0.24 times. Such as `drum S-80.hall.l2`
- [ ] `drum S-`, `r`: 5 pieces, lighter 0.24 times. Such as `drum S-80.hall.r2`
- [ ] `drum S-`, `roof`: 5 pieces, lighter 0.24 times. Such as `drum S-80.hall.roof2`
- [ ] `well W-`, `l`: 4 pieces, lighter 0.24 times. Such as `well W-108.hall.l2`
- [ ] `well W-`, `r`: 4 pieces, lighter 0.24 times. Such as `well W-108.hall.r2`
- [ ] `well W-`, `roof`: 4 pieces, lighter 0.24 times. Such as `well W-108.hall.roof2`
- [ ] `gauge`, `gate`: 2 pieces, lighter 0.95 times. Such as `gauge.0.13.gate`
- [ ] `well W-`, `arch`: 1 pieces, lighter 0.94 times. Such as `well W-150.arch`
- [ ] `drum S-`, `arch`: 1 pieces, lighter 0.92 times. Such as `drum S-124.arch`
- [ ] `spur bridge `, `arch`: 1 pieces, lighter 0.90 times. Such as `spur bridge
  39.arch`
- [ ] `arch`, `landing`: 1 pieces, lighter, weight set by hand 0.50 times. Such as
  `arch.landing`

**Gaps on foot, the ones that bring most first** (20)

- [ ] `land.drum E-54.top` at (203, -54, 126): 0.0 m along and -4.0 m up to
  `d.spam3.0.7.deck`; joins 512 floors
- [ ] `drum.out1.0.1.gallery` at (168, -147, 149): 2.0 m along and +0.4 m up to `drum
  E-147`; joins 97 floors
- [ ] `low W.0` at (-50, -90, 0): 1.0 m along and +0.0 m up to `lantern.4.16.street`;
  joins 38 floors
- [ ] `gauge.rim.0` at (27, 106, -140): 0.5 m along and -1.2 m up to
  `gauge.12.23.street`; joins 24 floors
- [ ] `gauge.rim.1` at (26, 107, -134): 0.5 m along and -1.0 m up to `gauge.rim.0`;
  joins 23 floors
- [ ] `gauge.rim.2` at (24, 108, -127): 0.5 m along and -1.0 m up to `gauge.rim.1`;
  joins 22 floors
- [ ] `gauge.rim.3` at (20, 109, -121): 0.5 m along and -1.0 m up to `gauge.rim.2`;
  joins 21 floors
- [ ] `rise.Egorge4.0.2.st_l5` at (167, 126, -104): 0.5 m along and +1.6 m up to
  `rise.Egorge4.0.3.st_l1`; joins 20 floors
- [ ] `drum.out2.15.14.gallery` at (72, -124, 149): 2.0 m along and +0.0 m up to `drum
  S-124`; joins 20 floors
- [ ] `gauge.rim.4` at (14, 110, -114): 0.7 m along and -1.0 m up to `gauge.rim.3`;
  joins 20 floors
- [ ] `rise.Egorge4.0.2.st_l4` at (164, 124, -104): 3.5 m along and +1.9 m up to
  `rise.Egorge4.0.2.st_l5`; joins 19 floors
- [ ] `gauge.rim.5` at (8, 111, -110): 0.5 m along and -1.0 m up to `gauge.rim.4`; joins
  19 floors
- [ ] `rise.Egorge4.0.2.st_l3` at (167, 121, -107): 3.5 m along and +1.5 m up to
  `rise.Egorge4.0.2.st_l4`; joins 18 floors
- [ ] `gauge.rim.6` at (0, 112, -110): 0.5 m along and -1.0 m up to `gauge.rim.5`; joins
  18 floors
- [ ] `rise.Egorge4.0.2.st_l2` at (164, 119, -104): 3.5 m along and +1.7 m up to
  `rise.Egorge4.0.2.st_l3`; joins 17 floors
- [ ] `gauge.rim.7` at (-8, 113, -110): 0.5 m along and -1.0 m up to `gauge.rim.6`;
  joins 17 floors
- [ ] `gauge.rim.8` at (-16, 114, -114): 0.7 m along and -1.0 m up to `gauge.rim.7`;
  joins 16 floors
- [ ] `well.out2.12.13.gallery` at (-160, -150, 113): 1.6 m along and +0.0 m up to `well
  W-150`; joins 15 floors
- [ ] `rise.Egorge4.0.0.st_l1` at (168, 82, -104): 0.5 m along and -1.6 m up to
  `rise.Egorge4.0.0.street`; joins 15 floors
- [ ] `gauge.rim.9` at (-22, 115, -119): 0.7 m along and -1.0 m up to `gauge.rim.8`;
  joins 15 floors

### The band at 0 m (skeleton)

**In space the skeleton keeps** (1)

- [ ] `station.house1` at (194, 18, 12): 6.9 m into the station and its forecourt

### Under city

**MUST. In no collapse run** (1)

- [ ] `d.wellstair`: 6 pieces, such as `d.wellstair0.flight`

**MUST. Left out by the export** (1)

- [ ] `d.legs`: 12 pieces, such as `d.legs.haunch1`

**MUST. Pins that hold like clamps** (9)

- [ ] `d.terrace.top4` on `d.block.raft`: 2 joints, 4.1 m, at (159, -59, 40)
- [ ] `d.wellstair1.flight` on `lantern.3.14.street + lantern.st2.9.f5 +
  lantern.st2.9.f5l0.rail + lantern.st2.9.f5l1.rail + lantern.st2.9.f5r0.rail +
  lantern.st2.9.o5.rail + lantern.st2.9.tip2`: 7 joints, 3.2 m, at (-19, -120, 25)
- [ ] `d.wellstair1.flight` on `lantern.2.9.street + lantern.st2.9.f0 +
  lantern.st2.9.hang0 + lantern.st2.9.heel0 + lantern.st2.9.nib0 + lantern.st2.9.post1 +
  lantern.st2.9.rock0`: 7 joints, 2.7 m, at (-19, -120, 25)
- [ ] `d.nextlow.homes` on `rise.Ebowl1.0.3.st_sill`: 2 joints, 2.5 m, at (157, -44, 16)
- [ ] `d.hearth.roof0` on `rise.Wbowl0.1.1.side230`: 2 joints, 1.9 m, at (-92, -161,
  -17)
- [ ] `d.redm0.0.0.street` on `cliff.d.red1.1.5.prop`: 2 joints, 1.0 m, at (127, -127,
  12)
- [ ] `d.fos0.5.0.floor` on `rock.lid19.-1.bank`: 2 joints, 0.5 m, at (-64, -187, 201)
- [ ] `d.redm0.0.7.prop` on `d.nextlow.raft2 + stub.d.redm0.0.7.prop`: 2 joints, 0.5 m,
  at (140, -60, 9)
- [ ] `d.wellstair3.flight` on `lantern.4.23.street + lantern.st3.18.f5l1.rail`: 2
  joints, 0.4 m, at (14, -81, -23)

**MUST. Feet drawn into other feet or buildings** (43)

- [ ] With another owner: d.switch.b4 in rise.Egorge0.0.0.side001, and 5 like it: 2.16 m
  deep over 4.8 m2, carrying 7.3 and 0.1 MN, at (67, -183, -95)
- [ ] With another owner: d.duck0 in drum.floor, and 11 like it: 0.2 m deep over 21.6
  m2, carrying 0.9 and 27.4 MN, at (126, -186, 144)
- [ ] With another owner: d.hearth.b0 in rise.Wbowl0.1.0.side220, and 3 like it: 1.43 m
  deep over 2.2 m2, carrying 13.4 and 0.1 MN, at (-93, -177, -22)
- [ ] With another owner: d.tem0.0.0.wall in rise.Wbowl1.1.0.side201: 1.03 m deep over
  3.0 m2, carrying 30.1 and 0.1 MN, at (-112, -137, -30)
- [ ] With another owner: d.sump.0 in drum.st0.0.f1, and 7 like it: 1.26 m deep over 2.2
  m2, carrying 4.5 and 0.1 MN, at (141, -184, 146)
- [ ] With another owner: d.sump.1 in drum.st0.0.arm4, and 3 like it: 1.4 m deep over
  1.3 m2, carrying 4.5 and 0.6 MN, at (137, -179, 157)
- [ ] With another owner: d.sump.1 in drum.floor, and 3 like it: 0.2 m deep over 6.8 m2,
  carrying 4.5 and 27.4 MN, at (128, -186, 148)
- [ ] With another owner: d.switch.cab3.8.0.2 in rise.Egorge0.0.1.side020, and 2 like
  it: 0.87 m deep over 1.3 m2, carrying 0.8 and 0.1 MN, at (65, -160, -94)
- [ ] With another owner: d.sump.1 in drum.st0.0.l4, and 3 like it: 0.4 m deep over 2.3
  m2, carrying 4.5 and 0.2 MN, at (136, -177, 156)
- [ ] With another owner: d.sump.1 in drum.st0.0.hang3, and 3 like it: 1.05 m deep over
  0.8 m2, carrying 4.5 and 0.1 MN, at (136, -178, 155)
- [ ] With another owner: d.sump.2 in drum.st0.0.nib6, and 3 like it: 0.4 m deep over
  1.7 m2, carrying 4.5 and 0.0 MN, at (125, -172, 161)
- [ ] With another owner: line.W1.foot1 in d.hearth.f2: 0.74 m deep over 0.7 m2,
  carrying 188.1 and 7.0 MN, at (-93, -186, -6)
- [ ] With another owner: d.coffin.4.25.pegb in rise.Wbowl1.0.0.side021: 0.7 m deep over
  0.7 m2, carrying 0.3 and 0.1 MN, at (-104, -130, -45)
- [ ] With another owner: rise.Ebowl1.0.3.st_sill in d.nextlow.homes: 0.34 m deep over
  1.3 m2, carrying 0.2 and 34.6 MN, at (154, -58, 18)
- [ ] With another owner: d.sump.2 in drum.st0.0.heel6, and 3 like it: 0.43 m deep over
  0.9 m2, carrying 4.5 and 0.0 MN, at (126, -171, 161)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.3.homesa: 0.66 m deep over 0.5
  m2, carrying 67.3 and 0.7 MN, at (-142, -73, 10)
- [ ] With another owner: d.coffin.4.25.pegb.prop in rise.Wbowl1.0.0.side021: 0.55 m
  deep over 0.4 m2, carrying 0.0 and 0.1 MN, at (-104, -131, -44)
- [ ] With another owner: zero.W33 in d.line0.pod1, and 1 like it: 0.1 m deep over 1.5
  m2, carrying 1.8 and 159.1 MN, at (-169, -1, 6)
- [ ] With another owner: zero.W33 in d.line1.half1, and 2 like it: 0.1 m deep over 1.4
  m2, carrying 1.8 and 36.9 MN, at (-172, 0, 6)
- [ ] With another owner: line.W3.foot1 in d.line1.foot-1: 0.46 m deep over 0.3 m2,
  carrying 27.7 and 24.3 MN, at (-176, -2, -11)
- [ ] With another owner: d.fou1.0.0.wall in rise.Warm0.1.0.side200: 0.23 m deep over
  0.6 m2, carrying 18.7 and 0.1 MN, at (-198, -183, 195)
- [ ] With another owner: d.sump.0 in drum.st0.0.f1r0.rail, and 7 like it: 1.21 m deep
  over 0.1 m2, carrying 4.5 and 0.0 MN, at (141, -184, 145)
- [ ] With another owner: d.sump.1 in drum.st0.0.i4.rail, and 3 like it: 1.1 m deep over
  0.1 m2, carrying 4.5 and 0.0 MN, at (135, -177, 155)
- [ ] With another owner: d.slot2.1.1.pega.prop in rise.Ebowl2.1.0.side231: 0.47 m deep
  over 0.2 m2, carrying 0.0 and 0.1 MN, at (126, -45, -48)
- [ ] With another owner: d.sump.2 in drum.st0.0.rock6, and 3 like it: 0.4 m deep over
  0.2 m2, carrying 4.5 and 0.0 MN, at (126, -171, 161)
- [ ] With another owner: line.W1.foot1 in d.hearth.b1, and 1 like it: 0.2 m deep over
  0.1 m2, carrying 188.1 and 14.2 MN, at (-96, -186, -11)
- [ ] With another owner: d.sump.0 in drum.st0.0.post, and 1 like it: 0.15 m deep over
  0.1 m2, carrying 4.5 and 0.2 MN, at (141, -186, 145)
- [ ] d.court.b5 in d.temple4, and 3 like it: 2.06 m deep over 4.4 m2, carrying 12.8 and
  1.5 MN, at (-147, -140, 30)
- [ ] d.block.raft in d.terrace.top4: 0.79 m deep over 6.0 m2, carrying 135.2 and 2.6
  MN, at (166, -59, 39)
- [ ] d.pit.w in d.arc1.foot1: 0.7 m deep over 6.2 m2, carrying 7.2 and 5.6 MN, at (-38,
  -187, -106)
- [ ] d.pit.w in d.arc1.arch: 1.4 m deep over 3.1 m2, carrying 7.2 and 9.3 MN, at (-39,
  -185, -106)
- [ ] d.stack2 in d.lip.bx4.4: 1.35 m deep over 3.1 m2, carrying 40.4 and 0.2 MN, at
  (-115, -168, 83)
- [ ] d.shut.Wgorge00.footb in d.shut.Wgorge01.foota: 0.96 m deep over 3.4 m2, carrying
  0.4 and 0.4 MN, at (-68, -188, -186)
- [ ] d.shut.Wbowl00.footb in d.shut.Wbowl01.foota: 0.96 m deep over 3.4 m2, carrying
  0.4 and 0.4 MN, at (-81, -188, -29)
- [ ] d.shut.Ebowl00.footb in d.shut.Ebowl01.foota: 0.97 m deep over 3.3 m2, carrying
  0.4 and 0.4 MN, at (120, -188, 41)
- [ ] d.nave.p13.1 in d.nave.wood, and 3 like it: 1.0 m deep over 3.2 m2, carrying 29.1
  and 14.1 MN, at (-56, -246, -60)
- [ ] d.shut.Egorge00.footb in d.shut.Egorge01.foota: 0.96 m deep over 3.3 m2, carrying
  0.4 and 0.4 MN, at (55, -188, -103)
- [ ] d.pit.w in d.arc1: 0.6 m deep over 4.6 m2, carrying 7.2 and 2.8 MN, at (-43, -183,
  -106)
- [ ] d.nave.wood in d.nave.walk13: 0.8 m deep over 2.7 m2, carrying 14.1 and 0.6 MN, at
  (-52, -244, -59)
- [ ] d.stack2 in d.lip.roof3.3: 0.4 m deep over 4.5 m2, carrying 40.4 and 0.8 MN, at
  (-115, -166, 81)
- [ ] d.pit.n in d.arc1.foot1: 0.7 m deep over 1.7 m2, carrying 4.5 and 5.6 MN, at (-34,
  -187, -112)
- [ ] d.lip.c4.4 in d.stack2: 0.95 m deep over 0.8 m2, carrying 0.8 and 40.4 MN, at
  (-114, -186, 83)
- [ ] 15 more pairs inside this lane; feet.py names them

**Pieces inside each other** (23)

- [ ] `d.tem0` and `rise.Wbowl1` at (-110, -127, -28): 223 m3, 2.2 m deep
- [ ] `d.switch` and `rise.Egorge0` at (67, -181, -95): 188 m3, 2.2 m deep
- [ ] `d.hearth` and `rise.Wbowl0` at (-95, -144, -22): 101 m3, 2.0 m deep
- [ ] `d.line2` and `u.carp` at (-186, 9, -16): 82 m3, 1.4 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r4` at (-26, -114, 18): 10 m3, 1.3 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r1` at (-13, -126, 32): 10 m3, 1.0 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r2` at (-16, -123, 29): 6 m3, 1.3 m deep
- [ ] `d.hearth` and `line.W1` at (-97, -165, -6): 5 m3, 0.9 m deep
- [ ] `d.sump` and `drum.st0.0.g4` at (136, -178, 156): 5 m3, 1.4 m deep
- [ ] `d.sump` and `drum.st0.16.g4` at (104, -178, 124): 5 m3, 1.4 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r5` at (-28, -113, 15): 4 m3, 0.7 m deep
- [ ] `d.sump` and `drum.st0.0.r1` at (141, -183, 146): 4 m3, 1.3 m deep
- [ ] `d.sump` and `drum.st0.16.r1` at (99, -183, 134): 4 m3, 1.3 m deep
- [ ] `d.nextlow` and `line.E2` at (143, -58, 4): 4 m3, 0.9 m deep
- [ ] `d.sump` and `drum.st0.0.g7` at (124, -170, 162): 4 m3, 0.7 m deep
- [ ] `d.sump` and `drum.st0.16.g7` at (116, -170, 118): 4 m3, 0.7 m deep
- [ ] `d.sump` and `drum.st0.0.r6` at (126, -171, 161): 3 m3, 1.1 m deep
- [ ] `d.sump` and `drum.st0.16.r6` at (114, -171, 119): 3 m3, 1.1 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.g2` at (-15, -124, 30): 3 m3, 1.0 m deep
- [ ] `d.sump` and `drum.st0.0.r7` at (123, -170, 162): 3 m3, 1.1 m deep
- [ ] `d.sump` and `drum.st0.16.r7` at (117, -170, 118): 3 m3, 1.1 m deep
- [ ] `d.wellstair1` and `lantern.st2.9.r3` at (-22, -118, 22): 3 m3, 0.9 m deep
- [ ] Less than 3 m3 each, 19 pairs: `d.wellstair4` with `lantern`, `d.wellstair5` with
  `lantern`, `d.wellstair3` with `lantern`, `d.wellstair0` with `lantern`,
  `d.wellstair1` with `lantern`, `d.wellstair2` with `lantern`, `d.coffin.4.25` with
  `rise.Wbowl1`, `d.wellstair1` with `lantern.st2.9.g5`, `d.sump` with `drum.st0.0.g8`,
  `d.sump` with `drum.st0.16.g8`, `d.court` with `line.W2`, `d.sump` with
  `drum.st0.0.r4`, `d.sump` with `drum.st0.16.r4`, `d.sump` with `drum.st0.0.r3`,
  `d.sump` with `drum.st0.16.r3`, `d.nextlow` with `rise.Ebowl1`, `d.wellstair1` with
  `lantern.st2.9.g4`, `d.wellstair1` with `lantern.st2.9.r0`, `d.wellstair1` with
  `lantern.st2.9.g1`

**Not reached on foot from the start square** (37)

- [ ] `d.black`: 576 floors cut off, on 36 separate pieces of ground, and 96 with no
  room to stand, y -239 to -199
- [ ] `d.coffin`: 203 floors cut off, on 88 separate pieces of ground, y -169 to -9
- [ ] `d.block`: 106 floors cut off, on 41 separate pieces of ground, y -55 to -8
- [ ] `d.slot`: 75 floors cut off, on 44 separate pieces of ground, y -176 to -9
- [ ] `d.spam`: 73 floors cut off, on 47 separate pieces of ground, y -119 to -56
- [ ] `d.fos`: 68 floors cut off, on 21 separate pieces of ground, y -186 to -120
- [ ] `d.tie`: 68 floors cut off, on 68 separate pieces of ground, y -172 to -131
- [ ] `d.fosm`: 63 floors cut off, on 33 separate pieces of ground, y -110 to -60
- [ ] `d.spau`: 61 floors cut off, on 46 separate pieces of ground, y -49 to -10
- [ ] `d.spa`: 60 floors cut off, on 10 separate pieces of ground, y -174 to -126
- [ ] `d.foum`: 57 floors cut off, on 33 separate pieces of ground, y -133 to -69
- [ ] `d.spr`: 54 floors cut off, on 12 separate pieces of ground, y -173 to -120
- [ ] `d.fosu`: 52 floors cut off, on 35 separate pieces of ground, y -49 to -11
- [ ] `d.humm`: 48 floors cut off, on 42 separate pieces of ground, y -121 to -56
- [ ] `d.sprm`: 48 floors cut off, on 28 separate pieces of ground, y -114 to -58
- [ ] `d.fouu`: 43 floors cut off, on 35 separate pieces of ground, y -65 to -11
- [ ] `d.kit`: 35 floors cut off, on 10 separate pieces of ground, y -59 to -15
- [ ] `d.temn`: 34 floors cut off, on 18 separate pieces of ground, y -131 to -70
- [ ] `d.humu`: 32 floors cut off, on 23 separate pieces of ground, y -46 to -11
- [ ] `d.spru`: 27 floors cut off, on 19 separate pieces of ground, y -51 to -12
- [ ] `d.lid`: 27 floors cut off, on 1 separate pieces of ground, y -185 to -185
- [ ] `d.red`: 25 floors cut off, on 10 separate pieces of ground, y -175 to -126
- [ ] `d.temb`: 24 floors cut off, on 4 separate pieces of ground, y -175 to -140
- [ ] `d.courtup`: 24 floors cut off, on 4 separate pieces of ground, y -97 to -70
- [ ] `d.fou`: 20 floors cut off, on 8 separate pieces of ground, y -172 to -140
- [ ] `d.switchup`: 15 floors cut off, on 3 separate pieces of ground, y -149 to -126
- [ ] `d.redm`: 14 floors cut off, on 7 separate pieces of ground, y -117 to -58
- [ ] `d.tem`: 14 floors cut off, on 7 separate pieces of ground, y -131 to -70
- [ ] `d.nave`: 14 floors cut off, on 8 separate pieces of ground, y -243 to -243
- [ ] `d.yard`: 12 floors cut off, on 9 separate pieces of ground, y -173 to -146
- [ ] `d.legs`: 12 floors cut off, on 1 separate pieces of ground, y -173 to -173
- [ ] `d.court`: 12 floors cut off, on 1 separate pieces of ground, y -110 to -110
- [ ] `d.sump`: 12 floors cut off, on 1 separate pieces of ground, y -169 to -169
- [ ] `d.duck`: 12 floors cut off, on 12 separate pieces of ground, y -184 to -184
- [ ] `d.switch`: 9 floors cut off, on 1 separate pieces of ground, y -156 to -156
- [ ] `d.cofq`: 7 floors cut off, on 2 separate pieces of ground, y -173 to -173
- [ ] `d.hearth`: 6 floors cut off, on 1 separate pieces of ground, y -160 to -160

**Streets with less than 1.2 m left** (2)

- [ ] `lantern.st2.9.l5` and 1 more at (-27, -113, 16): 0.0 of 3 m left beside
  `d.wellstair1.flight`
- [ ] `drum.st0.0.l7` and 1 more at (124, -170, 162): 0.0 of 3 m left beside
  `d.sump.ring2`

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

**In space the skeleton keeps** (18)

- [ ] `d.nextlow.homes2` at (148, -44, 0): 9.0 m into line legs 146
- [ ] `d.nextlow.homes2` at (148, -44, 0): 6.3 m into cross street
- [ ] `d.hearth.rib2.0` at (-97, -164, -5): 5.0 m into line legs -95
- [ ] `d.lid.arch0` at (-97, -192, 51): 4.7 m into the gate and its stair
- [ ] `d.block.posta3` at (182, -56, 41): 3.5 m into Red Door block and its gap
- [ ] `d.lid.foot0.-1` at (-66, -218, 46): 2.3 m into the open mouth of the buried river
- [ ] `d.bars.6` at (-79, -187, 41): 2.2 m into the open mouth of the buried river
- [ ] `d.bars.6` at (-79, -187, 41): 2.0 m into the gate and its stair
- [ ] `d.line1.foot-1` at (-173, -2, -14): 1.2 m into line legs -179
- [ ] `d.courtup0.2.3.prop` at (-142, -79, 9): 1.2 m into line legs -146
- [ ] `d.legs.pier2.foot` at (49, -186, -142): 1.1 m into landing gauge E-149
- [ ] `d.humm0.0.7.needlea` at (84, -66, -66): 0.8 m into the great arch, east leg -1
- [ ] `d.rest0.ledge` at (-66, -222, 16): 0.7 m into the open mouth of the buried river
- [ ] `d.rest1.ledge` at (-66, -204, 18): 0.7 m into the open mouth of the buried river
- [ ] `d.lid.deck13` at (-70, -186, 148): 0.7 m into landing well S-86
- [ ] `d.lid.deck11` at (-63, -186, 133): 0.7 m into landing road SW
- [ ] `d.gate.head` at (-105, -164, 8): 0.6 m into line legs -95
- [ ] `d.switch.b0` at (74, -175, -61): 0.6 m into landing lantern E-72

**Tested kinder than drawn: deeper, bigger, stronger or lighter** (30)

- [ ] `d.coffin`, `prop`: 406 pieces, deeper 1.47 times; bigger section 2.60 times. Such
  as `d.coffin.0.17.pegb.prop`
- [ ] `d.coffin`, `pega`: 203 pieces, held by a block that is not drawn. Such as
  `d.coffin.2.25.pega`
- [ ] `d.coffin`, `pegb`: 203 pieces, held by a block that is not drawn. Such as
  `d.coffin.2.25.pegb`
- [ ] `d.slot`, `prop`: 150 pieces, deeper 1.47 times; bigger section 2.60 times. Such
  as `d.slot1.3.0.pegb.prop`
- [ ] `d.spam`, `needlea`: 75 pieces, held by a block that is not drawn. Such as
  `d.spam0.5.3.needlea`
- [ ] `d.spam`, `struta`: 75 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.spam0.3.0.struta`
- [ ] `d.spam`, `needleb`: 75 pieces, held by a block that is not drawn. Such as
  `d.spam0.5.3.needleb`
- [ ] `d.spam`, `strutb`: 75 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.spam0.3.3.strutb`
- [ ] `d.slot`, `pega`: 75 pieces, held by a block that is not drawn. Such as
  `d.slot4.3.0.pega`
- [ ] `d.slot`, `pegb`: 75 pieces, held by a block that is not drawn. Such as
  `d.slot4.3.0.pegb`
- [ ] `d.spa`, `prop`: 70 pieces, lighter 0.86 times; held by a block that is not drawn.
  Such as `d.spa0.6.3.prop`
- [ ] `d.spr`, `prop`: 66 pieces, lighter 0.87 times; held by a block that is not drawn.
  Such as `d.spr0.4.4.prop`
- [ ] `d.spau`, `needlea`: 65 pieces, held by a block that is not drawn. Such as
  `d.spau0.6.1.needlea`
- [ ] `d.spau`, `struta`: 65 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.spau0.4.5.struta`
- [ ] `d.spau`, `needleb`: 65 pieces, held by a block that is not drawn. Such as
  `d.spau0.6.1.needleb`
- [ ] `d.spau`, `strutb`: 65 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.spau0.4.2.strutb`
- [ ] `d.fosm`, `needlea`: 63 pieces, held by a block that is not drawn. Such as
  `d.fosm0.5.2.needlea`
- [ ] `d.fosm`, `struta`: 63 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.fosm0.4.1.struta`
- [ ] `d.fosm`, `needleb`: 63 pieces, held by a block that is not drawn. Such as
  `d.fosm0.5.2.needleb`
- [ ] `d.fosm`, `strutb`: 63 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.fosm0.4.0.strutb`
- [ ] `d.foum`, `needlea`: 60 pieces, held by a block that is not drawn. Such as
  `d.foum2.0.7.needlea`
- [ ] `d.foum`, `struta`: 60 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.foum1.0.7.struta`
- [ ] `d.foum`, `needleb`: 60 pieces, held by a block that is not drawn. Such as
  `d.foum2.0.7.needleb`
- [ ] `d.foum`, `strutb`: 60 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.foum1.0.6.strutb`
- [ ] `d.fosu`, `needlea`: 53 pieces, held by a block that is not drawn. Such as
  `d.fosu0.4.5.needlea`
- [ ] `d.fosu`, `struta`: 53 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.fosu0.1.2.struta`
- [ ] `d.fosu`, `needleb`: 53 pieces, held by a block that is not drawn. Such as
  `d.fosu0.4.5.needleb`
- [ ] `d.fosu`, `strutb`: 53 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.fosu0.2.3.strutb`
- [ ] `d.humm`, `needlea`: 48 pieces, held by a block that is not drawn. Such as
  `d.humm3.0.2.needlea`
- [ ] `d.humm`, `struta`: 48 pieces, deeper 1.50 times; bigger section 2.00 times. Such
  as `d.humm2.0.5.struta`

**Gaps on foot, the ones that bring most first** (20)

- [ ] `d.black.4.1.1.lane` at (-82, -232, 80): 11.7 m along and -4.3 m up to
  `d.temb0.0.0.street`; joins 576 floors
- [ ] `d.black.21.1.1.lane` at (-110, -232, 198): 1.6 m along and +0.0 m up to
  `d.black.20.1.1`; joins 322 floors
- [ ] `d.black.21.-1.1.lane` at (-93, -232, 205): 17.6 m along and +0.0 m up to
  `d.black.21.1.1.lane`; joins 312 floors
- [ ] `d.black.14.-1.1` at (-68, -232, 164): 1.4 m along and +0.0 m up to
  `d.black.15.-1.1.lane`; joins 290 floors
- [ ] `d.black.10.-1.1` at (-53, -232, 131): 4.3 m along and +0.0 m up to
  `d.black.11.-1.1.lane`; joins 282 floors
- [ ] `d.black.7.-1.1` at (-54, -232, 104): 3.6 m along and +0.0 m up to
  `d.black.8.-1.1.lane`; joins 276 floors
- [ ] `d.black.0.-1.2.lane` at (-69, -224, 44): 0.0 m along and -8.0 m up to
  `d.black.0.-1.1.lane`; joins 260 floors
- [ ] `d.black.4.1.2.lane` at (-82, -224, 80): 0.0 m along and -8.0 m up to
  `d.black.4.1.1.lane`; joins 220 floors
- [ ] `d.black.0.-1.3.lane` at (-69, -218, 44): 0.0 m along and -6.0 m up to
  `d.black.0.-1.2.lane`; joins 208 floors
- [ ] `d.black.4.1.3.lane` at (-82, -218, 80): 0.0 m along and -6.0 m up to
  `d.black.4.1.2.lane`; joins 176 floors
- [ ] `d.fosu0.6.6.deck` at (-50, -14, 189): 3.0 m along and +0.0 m up to
  `d.fosu1.0.6.deck`; joins 167 floors
- [ ] `d.fosu0.5.6.deck` at (-51, -11, 198): 0.5 m along and -2.4 m up to
  `d.fosu0.6.6.deck`; joins 166 floors
- [ ] `d.fosu0.3.5.deck` at (-46, -14, 228): 0.5 m along and +2.2 m up to
  `d.fosu0.2.6.deck`; joins 160 floors
- [ ] `d.black.0.-1.4.lane` at (-69, -211, 44): 0.0 m along and -7.0 m up to
  `d.black.0.-1.3.lane`; joins 156 floors
- [ ] `d.fosu0.5.3.deck` at (-50, -23, 214): 0.0 m along and +2.5 m up to
  `d.fosu0.4.5.deck`; joins 150 floors
- [ ] `d.fosu0.4.3.deck` at (-52, -32, 206): 0.5 m along and +0.8 m up to
  `d.fosu0.5.3.deck`; joins 142 floors
- [ ] `d.black.8.-1.4.lane` at (-53, -211, 108): 3.6 m along and +0.0 m up to
  `d.black.7.-1.4`; joins 140 floors
- [ ] `d.fosu0.5.2.deck` at (-46, -34, 206): 1.0 m along and +2.0 m up to
  `d.fosu0.4.3.deck`; joins 137 floors
- [ ] `d.black.11.-1.4.lane` at (-54, -211, 135): 4.3 m along and +0.0 m up to
  `d.black.10.-1.4`; joins 134 floors
- [ ] `d.black.4.1.4.lane` at (-82, -211, 80): 0.0 m along and -7.0 m up to
  `d.black.4.1.3.lane`; joins 132 floors

### Upper city

**MUST. In no collapse run** (1)

- [ ] `u.roofwalk`: 37 pieces, such as `u.roofwalk0`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (9)

- [ ] `u.gold21`: 1, the first at (-161, 75, -80)
- [ ] `u.goldS4`: 9, the first at (-191, 75, -50)
- [ ] `u.tower road1`: 8, the first at (216, 80, 20)
- [ ] `u.fan row10`: 4, the first at (-185, 150, -155)
- [ ] `u.engine row1`: 1, the first at (-229, 200, -207)
- [ ] `u.beach.sand`: 1, the first at (-215, 112, -200)
- [ ] `u.kite0.ridge`: 7, the first at (186, 173, -221)
- [ ] `u.mover.flight0`: 16, the first at (127, 2, -79)
- [ ] `u.new.top0`: 32, the first at (154, 181, 143)

**MUST. Pins that hold like clamps** (12)

- [ ] `u.gardenA.f1.1.0` on `u.cloudbridge`: 3 joints, 4.2 m, at (210, 162, -126)
- [ ] `u.cloudbridge` on `u.gardenA.body1 + u.gardenA.f1.1.0 + u.gardenA.f1.body`: 5
  joints, 2.2 m, at (191, 160, -126)
- [ ] `u.clW45h15` on `u.roofwalk23`: 2 joints, 1.1 m, at (-180, 130, -171)
- [ ] `u.footbridge.b` on `u.lastlawn.body2 + u.lastlawn.f2.body`: 2 joints, 1.1 m, at
  (236, 170, -76)
- [ ] `u.Ws4o3` on `u.roofwalk25`: 2 joints, 1.0 m, at (-221, 167, -72)
- [ ] `u.W4e0l0` on `u.roofwalk6`: 2 joints, 0.7 m, at (-178, 99, -225)
- [ ] `u.roofwalk0` on `u.E4f2.1.6.a + u.E4f2.1.6.shops + u.E4f2.1.6.street`: 3 joints,
  0.7 m, at (200, 93, -71)
- [ ] `u.tall6` on `u.roofwalk5`: 2 joints, 0.6 m, at (203, 161, -182)
- [ ] `u.bridgehead.flight0` on `arch.landing + u.bridgehead.pier`: 2 joints, 0.5 m, at
  (182, 84, -76)
- [ ] `u.roofwalk20` on `u.E3a0.2.4.over + u.E3a0.2.4.shops + u.E3a0.3.4.a`: 3 joints,
  0.5 m, at (121, 32, -150)
- [ ] `u.E4f4.1.0.floor` on `cliff.u_E4f4.1.0~20 + rock:u.E4f4.1.0.floor:7942 +
  rock:u.E4f4.1.0.floor:7943`: 3 joints, 0.4 m, at (164, 80, -100)
- [ ] `u.carp.0.4.floor` on `cliff.u_carp.0.4~10 + cliff.u_carp.0.4~20`: 2 joints, 0.3
  m, at (-186, 66, -43)

**MUST. Hangs from what it should carry** (8)

- [ ] `u.beach.lamp` at (-213, 130, -201), from `u.beach.chain135`, `u.beach.chain225`,
  `u.beach.chain315`
- [ ] `u.laststair.c2.1` at (-192, 175, -124), from `u.laststair.bu2.1`,
  `u.laststair.bv2.0`, `u.laststair.bv2.1`
- [ ] `u.laststair.c4.1` at (-192, 196, -124), from `u.laststair.bu4.1`,
  `u.laststair.bv4.0`, `u.laststair.bv4.1`
- [ ] `u.laststair.c6.1` at (-192, 217, -124), from `u.laststair.bu6.1`,
  `u.laststair.bv6.0`, `u.laststair.bv6.1`
- [ ] `u.laststair.c8.1` at (-192, 235, -124), from `u.laststair.bu8.1`,
  `u.laststair.bv8.0`, `u.laststair.bv8.1`
- [ ] `u.watertank.leg00` at (236, 208, -99), from `u.watertank.bearer0`
- [ ] `u.watertank.leg01` at (239, 208, -99), from `u.watertank.bearer0`
- [ ] `u.watertank.leg02` at (242, 208, -100), from `u.watertank.bearer0`

**MUST. Feet drawn into other feet or buildings** (51)

- [ ] With another owner: u.carphall.0 in rise.Wbowl3.1.0.st_fin2: 1.5 m deep over 5.7
  m2, carrying 161.0 and 23.4 MN, at (-182, 75, -44)
- [ ] With another owner: u.E4f4.3.0.wall1 in rise.Egorge4.0.0.st_fin0: 1.04 m deep over
  5.1 m2, carrying 3.2 and 24.3 MN, at (166, 80, -101)
- [ ] With another owner: rise.Wgorge4.1.3.st_heel2 in u.clW45h17, and 2 like it: 1.42 m
  deep over 3.4 m2, carrying 2.5 and 1.1 MN, at (-180, 140, -174)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_fin0, and 2 like it:
  3.6 m deep over 1.1 m2, carrying 8.1 and 24.3 MN, at (166, 80, -101)
- [ ] With another owner: u.rink in rise.Ebowl4.0.0.street, and 1 like it: 0.3 m deep
  over 13.2 m2, carrying 8.3 and 0.6 MN, at (204, 80, -40)
- [ ] With another owner: rise.Egorge4.0.2.st_heel0 in u.E4f4.3.top: 0.8 m deep over 3.2
  m2, carrying 1.9 and 1.4 MN, at (169, 128, -100)
- [ ] With another owner: u.E4f4.1.0.wall in rise.Egorge4.0.0.st_f0, and 3 like it: 1.13
  m deep over 2.2 m2, carrying 7.6 and 0.1 MN, at (166, 82, -102)
- [ ] With another owner: rise.Egorge4.0.0.st_heel0 in u.E4f4.3.1.wall1, and 5 like it:
  1.02 m deep over 1.2 m2, carrying 0.6 and 3.7 MN, at (168, 88, -101)
- [ ] With another owner: rise.Egorge4.0.2.st_heel0 in u.E4f4.3.4.floor, and 3 like it:
  0.8 m deep over 2.7 m2, carrying 1.9 and 4.5 MN, at (170, 118, -101)
- [ ] With another owner: u.engine row5 in rise.Wgorge5.0.2.st_sill, and 1 like it: 0.5
  m deep over 4.3 m2, carrying 0.8 and 0.1 MN, at (-226, 200, -186)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.0.0.st_foot2: 0.7 m deep over
  3.0 m2, carrying 56.5 and 31.9 MN, at (-171, 73, -172)
- [ ] With another owner: u.kite row24 in rise.Egorge4.1.3.st_sill, and 1 like it: 0.5 m
  deep over 3.9 m2, carrying 1.1 and 0.1 MN, at (174, 144, -113)
- [ ] With another owner: u.E4f4.2.0.wall in rise.Egorge4.0.0.side010, and 2 like it:
  0.55 m deep over 3.3 m2, carrying 7.0 and 0.1 MN, at (166, 86, -100)
- [ ] With another owner: u.E4f4.2.0.floor in rise.Egorge4.0.0.st_fin0, and 3 like it:
  0.5 m deep over 3.3 m2, carrying 3.8 and 24.3 MN, at (165, 80, -100)
- [ ] With another owner: rise.Wgorge4.1.3.st_heel2 in u.clW45h17.floor, and 1 like it:
  0.4 m deep over 3.9 m2, carrying 2.5 and 1.7 MN, at (-180, 140, -174)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.st_fin2: 0.5 m deep over 2.9
  m2, carrying 56.5 and 31.6 MN, at (-171, 74, -172)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_foot0, and 3 like it:
  0.3 m deep over 4.8 m2, carrying 4.4 and 24.6 MN, at (165, 79, -100)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_floor, and 2 like it:
  0.5 m deep over 2.4 m2, carrying 4.4 and 0.7 MN, at (165, 80, -102)
- [ ] With another owner: u.ledgeN9 in rise.Wbowl3.0.2.st_heel0: 0.45 m deep over 2.5
  m2, carrying 0.1 and 2.2 MN, at (-169, 56, -60)
- [ ] With another owner: u.E4f4.3.0.wall1 in rise.Egorge4.0.0.side010: 0.55 m deep over
  1.8 m2, carrying 3.2 and 0.1 MN, at (166, 86, -100)
- [ ] With another owner: u.ledgeN4 in arch.post0.-1: 0.45 m deep over 2.0 m2, carrying
  0.2 and 36.9 MN, at (-156, 56, -71)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_l1, and 2 like it: 0.45
  m deep over 2.0 m2, carrying 8.1 and 0.3 MN, at (167, 82, -103)
- [ ] With another owner: u.clW45h17.cut in rise.Wgorge4.1.3.st_heel2, and 1 like it:
  0.91 m deep over 0.9 m2, carrying 2.2 and 2.5 MN, at (-181, 139, -174)
- [ ] With another owner: u.E4f4.3.0.wall1 in rise.Egorge4.0.0.st_heel0: 0.88 m deep
  over 0.8 m2, carrying 3.2 and 0.6 MN, at (168, 80, -101)
- [ ] With another owner: u.kite row22 in rise.Egorge4.0.3.st_heel0, and 1 like it: 0.65
  m deep over 0.6 m2, carrying 1.2 and 2.3 MN, at (175, 144, -102)
- [ ] With another owner: rise.Egorge4.0.2.st_heel0 in u.E4f4.3.4.homes, and 5 like it:
  0.41 m deep over 0.9 m2, carrying 1.9 and 1.6 MN, at (171, 119, -101)
- [ ] With another owner: u.clW45h17.pad-1 in rise.Wgorge4.1.3.st_heel2, and 1 like it:
  0.52 m deep over 0.6 m2, carrying 0.1 and 2.5 MN, at (-180, 136, -175)
- [ ] With another owner: u.E4f4.1.0.floor in rise.Egorge4.0.0.st_f0, and 1 like it:
  0.31 m deep over 1.0 m2, carrying 4.1 and 0.1 MN, at (164, 80, -101)
- [ ] With another owner: rise.Egorge4.0.1.st_heel0 in u.E4f4.3.3.shops, and 1 like it:
  0.33 m deep over 0.6 m2, carrying 1.5 and 2.0 MN, at (170, 110, -101)
- [ ] With another owner: rise.Wgorge4.1.3.st_heel2 in u.clW45h17.prop-1: 0.43 m deep
  over 0.4 m2, carrying 2.5 and 0.0 MN, at (-179, 138, -175)
- [ ] With another owner: u.Ws4o3.base in rise.Wbowl4.1.3.st_sill: 0.48 m deep over 0.2
  m2, carrying 22.7 and 0.3 MN, at (-219, 150, -67)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.street: 0.21 m deep over 0.3
  m2, carrying 56.5 and 0.5 MN, at (-168, 74, -173)
- [ ] With another owner: u.engine row6 in rise.Wgorge5.1.2.st_heel1, and 1 like it:
  0.25 m deep over 0.2 m2, carrying 0.7 and 1.9 MN, at (-225, 199, -182)
- [ ] With another owner: u.bridgehead.pier in arch.landing: 0.32 m deep over 0.1 m2,
  carrying 1.0 and 2.2 MN, at (175, 85, -74)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_f1l0.rail: 0.33 m deep
  over 0.0 m2, carrying 8.1 and 0.0 MN, at (166, 83, -103)
- [ ] u.richC.raft in u.gap1a.base: 2.2 m deep over 73.7 m2, carrying 426.8 and 25.7 MN,
  at (146, 78, -178)
- [ ] u.richC.raft in u.gap1b.base: 2.2 m deep over 64.7 m2, carrying 426.8 and 29.5 MN,
  at (152, 78, -178)
- [ ] u.W5j1.foot3 in u.W5j3.foot5, and 3 like it: 4.1 m deep over 15.5 m2, carrying
  22.6 and 4.4 MN, at (-240, 146, -73)
- [ ] u.shed5.base in u.shed6.base: 1.7 m deep over 34.4 m2, carrying 2.5 and 2.5 MN, at
  (-233, 198, -104)
- [ ] u.gold1.base in u.gold2.base, and 9 like it: 2.2 m deep over 26.4 m2, carrying
  21.7 and 17.8 MN, at (-160, 73, -211)
- [ ] u.richC.raft in u.gap1a: 0.6 m deep over 73.7 m2, carrying 426.8 and 18.8 MN, at
  (146, 80, -178)
- [ ] u.richC.raft in u.gap1b: 0.6 m deep over 64.7 m2, carrying 426.8 and 23.7 MN, at
  (152, 80, -178)
- [ ] u.richD.raft in u.gap2b.base: 1.68 m deep over 13.7 m2, carrying 382.8 and 36.7
  MN, at (153, 78, -213)
- [ ] u.anchor3.foot in u.Ws4o2.base: 2.2 m deep over 10.2 m2, carrying 0.9 and 33.6 MN,
  at (-208, 148, -81)
- [ ] u.richC.leg-1-1 in u.gap1a.base: 1.4 m deep over 11.6 m2, carrying 12.5 and 25.7
  MN, at (140, 78, -173)
- [ ] u.beachwall.0 in u.beach.ledge2, and 3 like it: 1.2 m deep over 11.5 m2, carrying
  51.3 and 0.8 MN, at (-182, 111, -204)
- [ ] u.fan row27 in u.fan row33, and 29 like it: 0.75 m deep over 16.3 m2, carrying 1.1
  and 0.7 MN, at (-227, 149, -62)
- [ ] u.richC.leg-11 in u.gap1b.base, and 1 like it: 1.4 m deep over 7.9 m2, carrying
  5.7 and 29.5 MN, at (157, 78, -173)
- [ ] u.richD.raft in u.gap2b: 0.6 m deep over 13.7 m2, carrying 382.8 and 30.7 MN, at
  (153, 80, -213)
- [ ] u.richC.leg-10 in u.gap1a.base: 1.4 m deep over 5.8 m2, carrying 12.5 and 25.7 MN,
  at (146, 78, -173)
- [ ] 219 more pairs inside this lane; feet.py names them

**Pieces inside each other** (8)

- [ ] `rise.Egorge4` and `u.E4f4` at (166, 104, -101): 1512 m3, 3.6 m deep
- [ ] `rise.Wgorge4` and `u.W4f0l0` at (-172, 103, -175): 588 m3, 2.8 m deep
- [ ] `d.line2` and `u.carp` at (-186, 9, -16): 82 m3, 1.4 m deep
- [ ] `rise.Wgorge4` and `u.clW45h17` at (-180, 143, -175): 24 m3, 1.4 m deep
- [ ] `rise.Wbowl3` and `u.carphall` at (-172, 76, -48): 9 m3, 1.5 m deep
- [ ] `rise.Ebowl4` and `u.rink` at (206, 80, -38): 7 m3, 0.3 m deep
- [ ] `rise.Wgorge4` and `u.clW45h15` at (-180, 129, -175): 5 m3, 0.4 m deep
- [ ] Less than 3 m3 each, 6 pairs: `rise.Wgorge5` with `u.engine row5`, `rise.Egorge4`
  with `u.kite row24`, `rise.Wgorge5` with `u.engine row6`, `rise.Wbowl3` with
  `u.ledgeN9`, `rise.Egorge4` with `u.kite row23`, `arch` with `u.ledgeN4`

**Not reached on foot from the start square** (55)

- [ ] `u.laststair`: 84 floors cut off, on 7 separate pieces of ground, and 23 with no
  room to stand, y 160 to 240
- [ ] `u.vplank`: 94 floors cut off, on 67 separate pieces of ground, and 12 with no
  room to stand, y 83 to 146
- [ ] `u.E3a`: 54 floors cut off, on 28 separate pieces of ground, and 21 with no room
  to stand, y 6 to 80
- [ ] `u.v`: 0 floors cut off, on 0 separate pieces of ground, and 68 with no room to
  stand, y 83 to 146
- [ ] `u.E3c`: 50 floors cut off, on 21 separate pieces of ground, and 18 with no room
  to stand, y 6 to 80
- [ ] `u.mover`: 38 floors cut off, on 31 separate pieces of ground, and 20 with no room
  to stand, y 2 to 76
- [ ] `u.carp`: 43 floors cut off, on 6 separate pieces of ground, and 2 with no room to
  stand, y 19 to 75
- [ ] `u.W3d`: 32 floors cut off, on 24 separate pieces of ground, and 5 with no room to
  stand, y 7 to 75
- [ ] `u.roofwalk`: 36 floors cut off, on 34 separate pieces of ground, y 13 to 175
- [ ] `u.new`: 32 floors cut off, on 8 separate pieces of ground, y 169 to 215
- [ ] `u.W5j`: 26 floors cut off, on 18 separate pieces of ground, and 5 with no room to
  stand, y 155 to 191
- [ ] `u.W3b`: 15 floors cut off, on 8 separate pieces of ground, and 12 with no room to
  stand, y 8 to 75
- [ ] `u.E4f`: 23 floors cut off, on 7 separate pieces of ground, and 1 with no room to
  stand, y 88 to 119
- [ ] `u.clW42s`: 22 floors cut off, on 22 separate pieces of ground, y 78 to 145
- [ ] `u.goldlip`: 20 floors cut off, on 5 separate pieces of ground, y 82 to 82
- [ ] `u.clE417s`: 19 floors cut off, on 17 separate pieces of ground, y 83 to 141
- [ ] `u.lastlawn`: 16 floors cut off, on 3 separate pieces of ground, and 2 with no
  room to stand, y 154 to 172
- [ ] `u.richA`: 17 floors cut off, on 2 separate pieces of ground, y 162 to 197
- [ ] `u.climb`: 16 floors cut off, on 9 separate pieces of ground, y 5 to 75
- [ ] `u.W3a`: 15 floors cut off, on 3 separate pieces of ground, y 8 to 22
- [ ] `u.clW51s`: 14 floors cut off, on 14 separate pieces of ground, y 153 to 195
- [ ] `u.studio`: 3 floors cut off, on 3 separate pieces of ground, and 10 with no room
  to stand, y 95 to 107
- [ ] `u.W5k`: 10 floors cut off, on 10 separate pieces of ground, and 3 with no room to
  stand, y 158 to 194
- [ ] `u.clW54s`: 12 floors cut off, on 11 separate pieces of ground, y 153 to 195
- [ ] `u.ledgeN`: 10 floors cut off, on 1 separate pieces of ground, y 56 to 56
- [ ] `u.gardenA`: 9 floors cut off, on 2 separate pieces of ground, and 1 with no room
  to stand, y 153 to 162
- [ ] `u.goldS`: 0 floors cut off, on 0 separate pieces of ground, and 9 with no room to
  stand, y 75 to 75
- [ ] `u.ledge`: 9 floors cut off, on 1 separate pieces of ground, y 56 to 56
- [ ] `u.kite`: 7 floors cut off, on 1 separate pieces of ground, y 173 to 173
- [ ] `u.seven`: 6 floors cut off, on 6 separate pieces of ground, and 1 with no room to
  stand, y 16 to 16
- [ ] `u.clW319h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 10 to 66
- [ ] `u.clW322h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 8 to 67
- [ ] `u.clW41h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 81 to 137
- [ ] `u.clE37h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 65
- [ ] `u.clE324h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 68
- [ ] `u.clE331h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 8 to 71
- [ ] `u.clE332h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 64
- [ ] `u.clW318h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 6 to 58
- [ ] `u.clW47h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 81 to 141
- [ ] `u.clW48h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 83 to 136
- [ ] `u.clE32h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 24 to 64
- [ ] `u.clE418h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 136
- [ ] `u.clE419h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 133
- [ ] `u.beach`: 5 floors cut off, on 2 separate pieces of ground, y 112 to 112
- [ ] `u.clW31h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 11 to 63
- [ ] `u.clW33h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 27 to 67
- [ ] `u.clW34h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 26 to 65
- [ ] `u.clW35h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 27 to 65
- [ ] `u.clW36h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 26 to 68
- [ ] `u.clW37h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 26 to 68
- [ ] `u.clW38h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 21 to 60
- [ ] `u.clW45h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 101 to 140
- [ ] `u.clE34h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 30 to 65
- [ ] `u.clE35h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 29 to 64
- [ ] `u.clE323h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 26 to 65

**Streets with less than 1.2 m left** (2)

- [ ] `rise.Egorge4.0.0.st_l1` and 5 more at (167, 83, -104): 0.0 of 2 m left beside
  `u.E4f4.2.0.homes`
- [ ] `u.ledgeN4` at (-156, 56, -72): 0.7 of 3 m left beside `arch.post0.-1`

**In space the skeleton keeps** (3)

- [ ] `u.carp.0.0.pier` at (-177, 9, -40): 4.0 m into W gate
- [ ] `u.seven6` at (199, 18, -5): 1.7 m into the station and its forecourt
- [ ] `u.footbridge.foot` at (234, 144, -89): 0.7 m into cable top

**Tested kinder than drawn: deeper, bigger, stronger or lighter** (6)

- [ ] `u.new`, `N`: 494 pieces, lighter, weight set by hand 0.84 times. Such as
  `u.new.5.9`
- [ ] `u.vpath`, `vpath`: 26 pieces, stronger: looks like timber, tested as rc 1.34
  times. Such as `u.vpath20`
- [ ] `u.carp`, `arch`: 25 pieces, lighter 0.44 times. Such as `u.carp.3.4.arch`
- [ ] `u.E4f`, `arch`: 17 pieces, lighter 0.85 times. Such as `u.E4f4.0.2.arch`
- [ ] `u.studio`, `stage`: 1 pieces, lighter, weight set by hand 0.42 times. Such as
  `u.studio.stage`
- [ ] `u.richA`, `core`: 1 pieces, stronger: looks like timber, tested as rc 1.34 times.
  Such as `u.richA.core1`

**Gaps on foot, the ones that bring most first** (20)

- [ ] `u.clW54s.13` at (-222, 198, -142): 1.5 m along and +0.4 m up to `u.clW54s.15`;
  joins 98 floors
- [ ] `u.clW54s.12` at (-222, 193, -144): 1.5 m along and +2.2 m up to `u.clW54s.13`;
  joins 97 floors
- [ ] `u.clW54s.11` at (-222, 190, -146): 0.7 m along and +1.1 m up to `u.clW54s.12`;
  joins 96 floors
- [ ] `u.laststair.f3.0` at (-218, 190, -145): 2.5 m along and +0.1 m up to
  `u.clW54s.11`; joins 94 floors
- [ ] `u.vplank145.1120.0` at (-180, 146, -111): 5.5 m along and +1.4 m up to `u.fan
  row15`; joins 65 floors
- [ ] `u.vplank145.1128.0` at (-178, 146, -105): 5.6 m along and -0.1 m up to
  `u.vplank145.1120.0`; joins 64 floors
- [ ] `u.vplank139.1123.0` at (-178, 140, -105): 0.5 m along and +6.2 m up to
  `u.vplank145.1128.0`; joins 63 floors
- [ ] `u.vplank139.1138.0` at (-181, 140, -94): 7.0 m along and +0.1 m up to
  `u.vplank139.1130.0`; joins 61 floors
- [ ] `u.vplank133.1141.0` at (-182, 134, -92): 1.1 m along and +5.8 m up to
  `u.vplank139.1138.2`; joins 54 floors
- [ ] `u.laststair.flight5` at (-207, 204, -132): 0.0 m along and -3.1 m up to
  `u.laststair.flight4`; joins 49 floors
- [ ] `u.vplank127.1140.0` at (-182, 128, -92): 0.5 m along and +5.7 m up to
  `u.vplank133.1141.0`; joins 44 floors
- [ ] `u.vplank127.1131.1` at (-180, 127, -98): 5.0 m along and +0.0 m up to
  `u.vplank127.1140.0`; joins 42 floors
- [ ] `u.vplank120.1136.0` at (-178, 121, -98): 2.0 m along and +5.7 m up to
  `u.vplank127.1131.0`; joins 39 floors
- [ ] `u.laststair.f5.2` at (-195, 212, -128): 0.0 m along and -3.1 m up to
  `u.laststair.flight5`; joins 39 floors
- [ ] `u.laststair.flight3` at (-194, 188, -128): 0.0 m along and +3.1 m up to
  `u.laststair.f3.2`; joins 32 floors
- [ ] `u.gardenA.f1.body` at (235, 162, -122): 12.0 m along and -13.9 m up to `u.kite
  row12`; joins 31 floors
- [ ] `u.vplank120.1128.0` at (-178, 121, -103): 1.1 m along and +0.1 m up to
  `u.vplank120.1136.0`; joins 30 floors
- [ ] `u.vplank83.1118.0` at (-176, 83, -113): 1.0 m along and -2.5 m up to `u.vpath24`;
  joins 29 floors
- [ ] `u.vplank120.1121.0` at (-179, 121, -110): 6.5 m along and +0.0 m up to
  `u.vplank120.1128.0`; joins 29 floors
- [ ] `u.vplank114.1116.0` at (-178, 116, -114): 4.0 m along and +5.3 m up to
  `u.vplank120.1121.0`; joins 28 floors

<!-- end of lists -->

## How the whole city will be tested

The city is made of structures that share nothing but rock. By far the largest is made of
the four towers, the great arch, the railway, the bridges and the roads: 15,460 pieces that
hold on to each other. `parts.py` puts everything into 9 tests. No structure is split: it
goes by the joints that the tester itself finds. Each piece is counted once, with all that
carries it and all that rests on it, and every joint between two owners is inside a test.

- `test.py` checks itself on every run. A structure must give the same answer alone as in
  its test, or the difference gets a cause with a name.
- **Big blocks for now.** With small blocks sound concrete breaks too early in the tester. A
  mended rule is being proved; until then small blocks are no verdict, either way. They did
  find one real fault: a foundation of the main tower was drawn up into another. `feet.py`
  looks for such places.
- At the lock the whole city runs in one piece.
- Then twenty supports are taken away, one at a time. What they held must come down, and
  nothing may stay in the air.
- Not covered: two structures on the same rock are judged apart. `hand.py` sums the
  pressure in the rock under both. The tester has no wind that lifts, so `hand.py` lists
  what weighs less than the wind pulls.

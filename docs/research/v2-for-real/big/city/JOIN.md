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
| `grounds.py`  | the largest pieces of ground he can't reach, and the gap   |
| `homeways.py` | homes with a way on foot from their own floor to the start |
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
| `d.coffin`     | z          |    14543 |  23% |
| `line.rakers`  | x          |      772 |  19% |
| `u.carp`       | z          |     5314 |  18% |
| `d.slot1`      | z          |      853 |  17% |
| `u.white`      | x          |      940 |  17% |
| `d.bars`       | z          |      709 |  16% |
| `d.fosu1`      | z          |     2583 |  13% |
| `d.slot10`     | z          |      476 |  13% |
| `u.E4f4`       | x          |     1848 |  12% |

City `c0908e8c`.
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

Joined 08:23, city `c0908e8c`: 24247 skeleton, 74 band, 13591 under, 8570 upper pieces.

Built from commit `82d3bfbe`. The last change of each lane in it:

- skeleton: `7ea3e5cc` of 07:57, Hold up huts, bridges, landing W -150 and street holes;
  all but the Gauge stands (plan)
- stairs: `c544f17c` of 07:51, Set the ring stairs on thicker posts, cut rails in short
  lengths, open joints to neighbours (plan)
- bridges: `693556a3` of 07:24, Set the great arch on heavier feet that the storm cannot
  slide, and span the spurs in steel (plan)
- shared: `7ea3e5cc` of 07:57, Hold up huts, bridges, landing W -150 and street holes;
  all but the Gauge stands (plan)
- under: `e54047a7` of 08:00, Raise the lowest Black Street to a quay, stand the Lid,
  and draw the burial wall and stair (plan)
- upper: `f72a8a5d` of 07:47, Set the upper city on the newest skeleton: ways on foot,
  556 cliff homes, a tank on rock (plan)

**First line:** city c0908e8c of commit 82d3bfbe: 40863 of 46482 pieces (87%) tested as
drawn or on the safe side; at least 15 pins hold like clamps; 5 pieces hang from what
they should carry; 1 feet stand over an edge; 63 feet would slide, 49 more have no
result there; 6 of 8 ways open on foot; NOT IN IT: the Red Door's inner stair (switched
off) and three repairs of the under city; stronger feet for the arch; the Gauge's cure.
In it for the first time: the quay, the Lid, the burial wall and stair.

The numbers of this join:

- pairs of buildings inside each other: **28**
- pieces that no test sees: **124** of 46482
- pieces tested as drawn or on the safe side: **87%** (40863 of 46482); tested kinder
  than drawn: **5616**
- streets, galleries, bridges and stairs reached on foot: **1672** of 4886
- places of the missions reached on foot: **13** of 40
- house blocks with a reached street at the wall: **1418** of 7747
- pieces in the air, by what is drawn: **0**; held at one side only: **7**; on too small
  a seat: **0**; decks too thin if they were concrete: **29**

The whole way on foot:

- **no**: from the lowest street (d.nave.walk0, -243 m) to the start; he gets down to
  -239 m
- yes: from the floor of the gorge, beside the open river, to the start; 62852 of 69440
  m2 of it reached
- yes: from every ring inside the main tower to the start; 7 of 7 rings
- **no**: from the start to the highest roof (+240); he gets up to 146 m
- yes: from the start to the west edge of the city
- yes: from the start to the east edge of the city
- yes: from the start to the north edge of the city
- yes: from the start to the south edge of the city

Homes with a way on foot from their own floor to the start: **1,333** of 18,264.
"Inside": only
at another storey of the same house, so it needs a stair in it. "Cut off": a floor at
its wall
that is not joined to the start. "Nothing": no floor at its wall at all.

| Homes            |    All | Own floor | Inside | Cut off | Nothing |
|------------------|-------:|----------:|-------:|--------:|--------:|
| Below the start  |  8,199 |       927 |  1,942 |   3,364 |   1,966 |
| Above the start  | 10,065 |       406 |  1,321 |   1,891 |   6,447 |
| Under            |  5,215 |       250 |  1,450 |   2,878 |     637 |
| Upper            |  9,033 |       180 |  1,078 |   1,800 |   5,975 |
| Skeleton         |  4,014 |       902 |    734 |     577 |   1,801 |

Of those cut off, 1,547 lie on the largest grounds listed below, 3,708 on small ones.
The 20 buildings with most homes without a way:

| Building       |    All | Own floor | Inside | Cut off | Nothing |
|----------------|-------:|----------:|-------:|--------:|--------:|
| `u.new`        |  4,327 |         0 |      0 |      66 |   4,261 |
| `drum`         |    900 |         0 |      0 |     418 |     482 |
| `lantern`      |    680 |       116 |    308 |      15 |     241 |
| `gauge`        |    644 |        94 |    242 |      21 |     287 |
| `d.coffin`     |    450 |         0 |      0 |     338 |     112 |
| `u.richC`      |    418 |         0 |      0 |     225 |     193 |
| `u.richD`      |    375 |         6 |     11 |       0 |     358 |
| `u.richB`      |    353 |         5 |     11 |     106 |     231 |
| `u.laststair`  |    327 |         0 |      0 |     327 |       0 |
| `well`         |    353 |        61 |    146 |      19 |     127 |
| `u.richA`      |    282 |         6 |     11 |     108 |     157 |
| `d.line0`      |    269 |         0 |      0 |       0 |     269 |
| `d.spam0`      |    140 |         0 |      0 |     140 |       0 |
| `d.fosm0`      |    128 |         0 |      0 |     128 |       0 |
| `d.fos0`       |    118 |         0 |      0 |     104 |      14 |
| `d.fosu0`      |    113 |         0 |      0 |     113 |       0 |
| `d.spa0`       |    118 |         6 |     17 |      95 |       0 |
| `d.spau0`      |    111 |         0 |      0 |     111 |       0 |
| `d.line1`      |    106 |         2 |     46 |       0 |      58 |
| `d.sprm0`      |     86 |         0 |      0 |      86 |       0 |

The largest pieces of ground he can't reach, city `c0908e8c`. Walker: rock up to 52
degrees, single steps up to 0.5 m.
He reaches 203,631 m2. From and to: the nearest pair a street could join.

| Area m2 |  Heights m | From            | To              | Along | Whose    |
|--------:|-----------:|-----------------|-----------------|------:|----------|
|  21,005 |   73,  241 | -172, 75, -50   | -177, 75, -54   |   6.1 | upper    |
|  10,663 | -186,  -28 | 166, -186, 142  | 144, -186, 141  |  22.5 | skeleton |
|   7,632 | -185, -185 | -98, -186, 77   | -98, -185, 76   |   0.5 | under    |
|   2,126 | -173, -173 | 61, -173, -99   | 53, -173, -97   |   8.7 | under    |
|   1,859 |  -90,  -90 | 3, -90, 51      | 2, -90, 83      |  32.0 | skeleton |
|   1,814 |  162,  163 | 244, 146, -90   | 228, 162, -117  |  31.6 | upper    |
|   1,698 | -110, -110 | 3, -110, 51     | 3, -110, 83     |  32.5 | skeleton |
|   1,696 |  112,  114 | 21, 105, -140   | -192, 112, -183 | 217.8 | upper    |
|   1,671 | -186, -185 | -47, -186, 139  | -53, -186, 154  |  15.7 | under    |
|   1,600 |  -54,  -54 | -2, -54, 42     | -2, -54, 83     |  41.0 | skeleton |
|   1,596 | -150, -150 | 3, -150, 51     | 3, -150, 82     |  31.5 | skeleton |
|   1,557 |  215,  215 | 249, 146, -1    | 144, 215, 103   | 147.4 | upper    |
|   1,533 | -168, -168 | -101, -168, 119 | -30, -168, 119  |  71.5 | skeleton |
|   1,338 |  -36,  -36 | 17, -36, 86     | 12, -36, 54     |  32.9 | skeleton |
|     977 | -186, -186 | 129, -186, 114  | 129, -186, 122  |   7.5 | skeleton |

1439 smaller pieces have floors on them too: 907 with homes, 216 with a place of the
missions, 397 with neither.

Mission places still owed, by owner:

- [x] skeleton: the company lift (M7), drawn in city/companylift.py, from the next city on
- [ ] skeleton: the station (M2, 19), no floor to stand on
- [ ] skeleton: the storm doors (M9, 19, 20), not in the model
- [ ] skeleton: the terminus in the rock (M2, 19), not in the model
- [ ] upper: the New Tower, floor 40 (M18), no floor to stand on
- [ ] upper: the cells (M17), no floor to stand on
- [ ] upper: the water main (M19), not in the model

Mission places, cut off: Red Door block, its rooms (M6), Red Door block, its roof (M5),
Black Streets (M3, 11), the flooded hall (M4), Hum Street, cable galleries (M5), the
changing room (M7), the pump pit (M11), First Station, the walkway (M12, 13), Goodnight
Bridge, the studio (M13, 19), the Hanging Village (M15), the Carp (M15), the cold ledge
(M15), the beach (M16), the ballroom (M17), the footbridge (M17), the last lawn (M17),
the last street of all (M20), the stairs with two landings (M20), the highest roof
(M20), Engine Row (M20).

### Skeleton

**MUST. In no collapse run** (4)

- [ ] `spur bridge 39.seat`: 2 pieces, such as `spur bridge 39.seat0`
- [ ] `spur bridge `: 36 pieces, such as `spur bridge 39`
- [ ] `spur bridge 72.seat`: 2 pieces, such as `spur bridge 72.seat0`
- [ ] `spur bridge 130.seat`: 2 pieces, such as `spur bridge 130.seat0`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (5)

- [ ] `lantern.market`: 16, the first at (25, -150, 9)
- [ ] `lantern.rim.0`: 32, the first at (50, -36, 9)
- [ ] `gauge.rim.0`: 24, the first at (29, 106, -136)
- [ ] `well.rim.0`: 24, the first at (-94, -62, 126)
- [ ] `drum.rim.0`: 32, the first at (163, -5, 144)

**MUST. Pins that hold like clamps** (2)

- [ ] Stairs: `rise.Egorge4.1.0.st_floor` on `cliff.u_E4f4.0.0~11`: 2 joints, 0.3 m, at
  (165, 80, -110)
- [ ] Stairs: `rise.Egorge4.1.0.st_floor` on `cliff.u_E4f4.0.0~11 + cliff.u_E4f4.0.0~21
  + rise.Egorge4.0.0.st_foot1 + rock:rise.Egorge4.1.0.st_floor:20373`: 7 joints, 0.3 m,
  at (165, 80, -110)

**MUST. Feet drawn into other feet or buildings** (63)

- [ ] With another owner: d.stack0.pad in well.raft16, and 3 like it: 2.7 m deep over
  26.6 m2, carrying 50.8 and 168.8 MN, at (-138, -189, 90)
- [ ] With another owner: u.carphall.0 in rise.Wbowl3.1.0.st_fin2: 1.5 m deep over 5.7
  m2, carrying 161.0 and 23.5 MN, at (-182, 75, -44)
- [ ] With another owner: rise.Wgorge4.1.2.st_heel2 in u.clW45h13, and 6 like it: 1.37 m
  deep over 4.5 m2, carrying 2.3 and 0.9 MN, at (-179, 112, -174)
- [ ] With another owner: u.E4f4.2.0.wall1 in rise.Egorge4.0.0.st_fin0: 2.04 m deep over
  2.3 m2, carrying 3.2 and 23.2 MN, at (166, 80, -101)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_fin0, and 2 like it:
  3.53 m deep over 1.1 m2, carrying 8.5 and 23.2 MN, at (166, 80, -101)
- [ ] With another owner: d.duck0 in drum.floor, and 11 like it: 0.2 m deep over 21.6
  m2, carrying 0.9 and 27.4 MN, at (126, -186, 144)
- [ ] With another owner: u.rink in rise.Ebowl4.0.0.street, and 1 like it: 0.3 m deep
  over 13.2 m2, carrying 8.3 and 0.6 MN, at (204, 80, -40)
- [ ] With another owner: u.engine row5 in rise.Wgorge5.0.2.st_sill, and 1 like it: 0.5
  m deep over 4.3 m2, carrying 0.8 and 0.1 MN, at (-226, 200, -186)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.0.0.st_foot2: 0.7 m deep over
  3.0 m2, carrying 56.5 and 29.7 MN, at (-171, 73, -172)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_f0, and 2 like it: 1.08
  m deep over 1.9 m2, carrying 8.5 and 0.1 MN, at (166, 82, -102)
- [ ] With another owner: u.E4f4.2.0.floor in rise.Egorge4.0.0.st_fin0, and 2 like it:
  0.5 m deep over 4.1 m2, carrying 6.8 and 23.2 MN, at (166, 80, -100)
- [ ] With another owner: u.kite row24 in rise.Egorge4.1.3.st_sill, and 1 like it: 0.5 m
  deep over 3.9 m2, carrying 1.1 and 0.1 MN, at (174, 144, -113)
- [ ] With another owner: u.clW45h12.cut in rise.Wgorge4.1.1.st_heel2, and 4 like it:
  1.05 m deep over 1.7 m2, carrying 2.3 and 1.7 MN, at (-179, 99, -173)
- [ ] With another owner: land.well S-86.0 in d.lid.deck13.0: 0.93 m deep over 1.9 m2,
  carrying 75.5 and 3.0 MN, at (-54, -186, 153)
- [ ] With another owner: u.E4f4.2.0.floor in rise.Egorge4.0.0.st_foot0, and 2 like it:
  0.3 m deep over 5.5 m2, carrying 6.8 and 23.6 MN, at (166, 79, -101)
- [ ] With another owner: u.E4f4.2.0.wall1 in rise.Egorge4.0.0.st_f0, and 1 like it:
  1.13 m deep over 1.4 m2, carrying 3.2 and 0.1 MN, at (166, 82, -102)
- [ ] With another owner: rise.Wgorge4.1.1.st_heel2 in u.clW45h12.floor, and 4 like it:
  0.4 m deep over 3.8 m2, carrying 1.7 and 1.8 MN, at (-178, 100, -173)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.st_fin2: 0.5 m deep over 2.9
  m2, carrying 56.5 and 29.3 MN, at (-171, 74, -172)
- [ ] With another owner: u.clE324h0.cut in arch.post13.-1, and 2 like it: 0.96 m deep
  over 1.5 m2, carrying 2.2 and 33.3 MN, at (161, 5, -73)
- [ ] With another owner: d.sump.1 in drum.floor, and 11 like it: 0.2 m deep over 6.8
  m2, carrying 4.3 and 27.4 MN, at (126, -186, 146)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_floor, and 2 like it:
  0.5 m deep over 2.4 m2, carrying 4.6 and 0.7 MN, at (165, 80, -102)
- [ ] With another owner: u.ledgeN9 in rise.Wbowl3.0.2.st_heel0: 0.45 m deep over 2.5
  m2, carrying 0.1 and 2.2 MN, at (-169, 56, -60)
- [ ] With another owner: u.E4f4.1.0.wall in rise.Egorge4.0.0.st_l1, and 1 like it: 0.45
  m deep over 2.4 m2, carrying 7.8 and 0.3 MN, at (166, 82, -102)
- [ ] With another owner: u.E4f4.2.0.wall1 in rise.Egorge4.0.0.st_l1: 0.45 m deep over
  2.3 m2, carrying 3.2 and 0.3 MN, at (166, 82, -103)
- [ ] With another owner: u.clW45h12.pad-1 in rise.Wgorge4.1.1.st_heel2, and 4 like it:
  0.89 m deep over 1.1 m2, carrying 0.0 and 1.7 MN, at (-179, 98, -175)
- [ ] With another owner: rise.Egorge4.0.0.st_heel0 in u.E4f4.2.1.wall, and 5 like it:
  0.97 m deep over 0.8 m2, carrying 0.6 and 8.1 MN, at (168, 88, -101)
- [ ] With another owner: u.ledgeN4 in arch.post0.-1: 0.45 m deep over 2.0 m2, carrying
  0.2 and 37.5 MN, at (-156, 56, -71)
- [ ] With another owner: d.stack0.pad in well.0.16, and 2 like it: 0.1 m deep over 8.2
  m2, carrying 50.8 and 92.4 MN, at (-139, -186, 89)
- [ ] With another owner: line.W1.foot1 in d.hearth.f2: 0.74 m deep over 0.7 m2,
  carrying 188.7 and 7.0 MN, at (-93, -186, -6)
- [ ] With another owner: rise.Ebowl1.0.3.st_sill in d.nextlow.homes: 0.34 m deep over
  1.3 m2, carrying 0.2 and 36.7 MN, at (154, -58, 18)
- [ ] With another owner: u.kite row22 in rise.Egorge4.0.3.st_heel0, and 1 like it: 0.65
  m deep over 0.6 m2, carrying 1.2 and 2.3 MN, at (175, 144, -102)
- [ ] With another owner: u.E4f4.2.0.wall in rise.Egorge4.0.0.st_heel0: 0.76 m deep over
  0.5 m2, carrying 9.6 and 0.6 MN, at (168, 80, -100)
- [ ] With another owner: u.clE324h3.pad-1 in arch.post13.-1, and 2 like it: 0.75 m deep
  over 0.5 m2, carrying 0.0 and 33.3 MN, at (161, 22, -72)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_f0, and 1 like it:
  0.31 m deep over 1.2 m2, carrying 4.6 and 0.1 MN, at (164, 80, -101)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.3.homesa: 0.66 m deep over 0.5
  m2, carrying 67.9 and 0.7 MN, at (-142, -73, 10)
- [ ] With another owner: rise.Wgorge4.1.1.st_heel2 in u.clW45h12.prop-1, and 3 like it:
  0.71 m deep over 0.4 m2, carrying 1.7 and 0.0 MN, at (-178, 98, -175)
- [ ] With another owner: land.road SW.0 in d.lid.deck11.0: 0.48 m deep over 0.4 m2,
  carrying 376.2 and 3.0 MN, at (-46, -186, 141)
- [ ] With another owner: zero.W35 in d.line2.half1, and 1 like it: 0.1 m deep over 1.2
  m2, carrying 2.3 and 30.6 MN, at (-187, 0, 14)
- [ ] With another owner: u.Ws4o3.base in rise.Wbowl4.1.3.st_sill: 0.48 m deep over 0.2
  m2, carrying 22.7 and 0.3 MN, at (-219, 150, -67)
- [ ] With another owner: zero.W33 in d.line0.pod1: 0.1 m deep over 0.9 m2, carrying 1.1
  and 159.1 MN, at (-169, -1, 6)
- [ ] With another owner: zero.W33.2 in d.line1.half1, and 1 like it: 0.1 m deep over
  0.9 m2, carrying 0.0 and 36.9 MN, at (-171, 0, 8)
- [ ] With another owner: zero.W33.2 in d.line0.pod1, and 1 like it: 0.1 m deep over 0.7
  m2, carrying 0.0 and 159.1 MN, at (-168, -1, 8)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.street: 0.21 m deep over 0.3
  m2, carrying 56.5 and 0.5 MN, at (-168, 74, -173)
- [ ] With another owner: u.engine row6 in rise.Wgorge5.1.2.st_heel1, and 1 like it:
  0.25 m deep over 0.2 m2, carrying 0.7 and 1.9 MN, at (-225, 199, -182)
- [ ] With another owner: line.W1.foot1 in d.hearth.b1, and 1 like it: 0.2 m deep over
  0.1 m2, carrying 188.7 and 14.2 MN, at (-96, -186, -11)
- [ ] With another owner: rise.Wgorge4.0.2.st_heel0 in u.way.beach: 0.13 m deep over 0.1
  m2, carrying 1.8 and 0.1 MN, at (-179, 114, -187)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_f1l0.rail: 0.25 m deep
  over 0.0 m2, carrying 8.5 and 0.0 MN, at (166, 83, -103)
- [ ] zero.W22 in zero.W23, and 53 like it: 0.9 m deep over 11.5 m2, carrying 1.9 and
  1.2 MN, at (-146, -1, -41)
- [ ] zero.E46 in zero.E47, and 55 like it: 0.9 m deep over 10.2 m2, carrying 2.2 and
  2.0 MN, at (92, -1, -94)
- [ ] zero.W22 in zero.W21.1, and 6 like it: 0.9 m deep over 9.6 m2, carrying 1.9 and
  0.6 MN, at (-145, -1, -46)
- [ ] zero.E15 in zero.E14.1, and 2 like it: 0.9 m deep over 9.6 m2, carrying 2.2 and
  0.8 MN, at (213, -1, 123)
- [ ] zero.W20.1 in zero.W21.2, and 1 like it: 0.9 m deep over 7.2 m2, carrying 0.5 and
  0.3 MN, at (-141, -1, -55)
- [ ] zero.E38.1 in zero.E39.1, and 1 like it: 0.9 m deep over 3.8 m2, carrying 0.1 and
  0.2 MN, at (142, -1, -52)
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
- [ ] well.floor in well.st0.3.f0: 0.51 m deep over 2.6 m2, carrying 18.0 and 0.1 MN, at
  (-120, -186, 129)
- [ ] land.gauge W-136.0 in gauge W-136.seat1: 0.77 m deep over 1.6 m2, carrying 57.2
  and 11.8 MN, at (-76, -142, -150)
- [ ] land.drum E-54.0 in drum E-54.seat1: 0.76 m deep over 1.6 m2, carrying 123.9 and
  6.7 MN, at (197, -59, 132)
- [ ] land.cross E.0 in cross E.1.seat1: 0.7 m deep over 1.6 m2, carrying 43.9 and 23.4
  MN, at (142, -45, -23)
- [ ] 33 more pairs inside this lane; feet.py names them

**Pieces inside each other** (18)

- [ ] `rise.Egorge4` and `u.E4f4` at (167, 104, -101): 936 m3, 3.5 m deep
- [ ] `rise.Wgorge4` and `u.W4f0l0` at (-172, 103, -175): 164 m3, 0.7 m deep
- [ ] `d.stack0` and `well` at (-138, -187, 89): 83 m3, 2.7 m deep
- [ ] `arch` and `u.clE324h0` at (160, 9, -72): 37 m3, 2.1 m deep
- [ ] `d.stack2` and `well` at (-115, -187, 87): 31 m3, 2.4 m deep
- [ ] `rise.Wgorge4` and `u.clW45h13` at (-179, 114, -175): 27 m3, 1.4 m deep
- [ ] `rise.Wgorge4` and `u.clW45h12` at (-178, 104, -175): 26 m3, 1.3 m deep
- [ ] `rise.Wgorge4` and `u.clW45h16` at (-180, 142, -175): 23 m3, 1.2 m deep
- [ ] `rise.Wgorge4` and `u.clW45h14` at (-180, 123, -175): 20 m3, 0.9 m deep
- [ ] `arch` and `u.clE324h1` at (160, 17, -72): 18 m3, 1.7 m deep
- [ ] `arch` and `u.clE324h4` at (160, 33, -71): 15 m3, 1.7 m deep
- [ ] `arch` and `u.clE324h3` at (160, 27, -72): 14 m3, 1.9 m deep
- [ ] `rise.Wgorge4` and `u.clW45h15` at (-180, 133, -175): 11 m3, 0.7 m deep
- [ ] `rise.Wbowl3` and `u.carphall` at (-172, 76, -48): 9 m3, 1.5 m deep
- [ ] `rise.Ebowl4` and `u.rink` at (206, 80, -38): 7 m3, 0.3 m deep
- [ ] `rise.Wbowl3` and `u.way.carp2` at (-171, 66, -49): 6 m3, 0.6 m deep
- [ ] `d.hearth` and `line.W1` at (-97, -165, -6): 5 m3, 0.9 m deep
- [ ] Less than 3 m3 each, 10 pairs: `rise.Wgorge4` with `u.way.beach`, `d.lid` with
  `land.well S-86`, `rise.Wgorge5` with `u.engine row5`, `rise.Egorge4` with `u.kite
  row24`, `rise.Wgorge5` with `u.engine row6`, `d.court` with `line.W2`, `rise.Wbowl3`
  with `u.ledgeN9`, `rise.Egorge4` with `u.kite row23`, `arch` with `u.ledgeN4`,
  `d.nextlow` with `rise.Ebowl1`

**Not reached on foot from the start square** (10)

- [ ] `drum`: 374 floors cut off, on 14 separate pieces of ground, and 32 with no room
  to stand, y -186 to -5
- [ ] `prow`: 117 floors cut off, on 6 separate pieces of ground, and 11 with no room to
  stand, y -168 to -54
- [ ] `rise.Wgorge`: 53 floors cut off, on 1 separate pieces of ground, y 75 to 200
- [ ] `lantern`: 50 floors cut off, on 11 separate pieces of ground, y -150 to -36
- [ ] `gauge`: 47 floors cut off, on 47 separate pieces of ground, y -171 to 128
- [ ] `well`: 46 floors cut off, on 9 separate pieces of ground, y -150 to -62
- [ ] `rise.Wbowl`: 30 floors cut off, on 1 separate pieces of ground, y 75 to 150
- [ ] `rise.Egorge`: 19 floors cut off, on 16 separate pieces of ground, y 83 to 126
- [ ] `rail`: 11 floors cut off, on 5 separate pieces of ground, y 28 to 28
- [ ] `land`: 8 floors cut off, on 3 separate pieces of ground, y -147 to -28

**Streets with less than 1.2 m left** (5)

- [ ] `rise.Egorge4.0.2.st_l3` and 8 more at (169, 121, -105): 0.0 of 5 m left beside
  `u.E4f4.2.4.homes`
- [ ] `u.way.carp2` at (-173, 66, -46): 0.0 of 2 m left beside `rise.Wbowl3.1.3.homes`
- [ ] `zero.W33.2` and 1 more at (-173, 0, 6): 0.3 of 1 m left beside `d.line1.half1`
- [ ] `u.ledgeN4` at (-156, 56, -72): 0.7 of 3 m left beside `arch.post0.-1`
- [ ] `u.clW45h12.floor` and 1 more at (-178, 101, -172): 0.7 of 5 m left beside
  `rise.Wgorge4.1.1.st_heel2`

**Floors inside the rock, with no room cut** (1)

- [ ] `prow.1.floor1.4` and 25 like it at (-14, -150, 130): up to 7.0 m in

**Tested kinder than drawn: deeper, bigger, stronger or lighter** (30)

- [ ] `rise`, `rail`: 1746 pieces, lighter, weight set by hand 0.12 times. Such as
  `rise.Egorge4.0.3.st_edge2.rail`
- [ ] `drum`, `rail`: 470 pieces, lighter, weight set by hand 0.12 times. Such as
  `drum.st3.15.f1l0.rail`
- [ ] `lantern`, `rail`: 438 pieces, lighter, weight set by hand 0.12 times. Such as
  `lantern.st2.9.f5l1.rail`
- [ ] `prow`, `rail`: 102 pieces, lighter, weight set by hand 0.12 times. Such as
  `prow.stair.land0.r10.rail`
- [ ] `well`, `rail`: 94 pieces, lighter, weight set by hand 0.12 times. Such as
  `well.st2.23.e8.1.rail`
- [ ] `lantern E-`, `l`: 22 pieces, lighter 0.24 times. Such as `lantern E-150.hall.l9`
- [ ] `lantern E-`, `r`: 22 pieces, lighter 0.24 times. Such as `lantern E-150.hall.r9`
- [ ] `lantern E-`, `roof`: 22 pieces, lighter 0.24 times. Such as `lantern
  E-150.hall.roof9`
- [ ] `gauge`, `rail`: 21 pieces, lighter, weight set by hand 0.12 times. Such as
  `gauge.st0.16.i5.0.rail`
- [ ] `arch`, `deck`: 15 pieces, lighter, weight set by hand 0.50 times. Such as
  `arch.deck4`
- [ ] `drum E-`, `l`: 14 pieces, lighter 0.24 times. Such as `drum E-54.hall.l2`
- [ ] `drum E-`, `r`: 14 pieces, lighter 0.24 times. Such as `drum E-54.hall.r2`
- [ ] `drum E-`, `roof`: 14 pieces, lighter 0.24 times. Such as `drum E-54.hall.roof2`
- [ ] `arch to gauge`, `l`: 14 pieces, lighter 0.24 times. Such as `arch to
  gauge.hall.l3`
- [ ] `arch to gauge`, `r`: 14 pieces, lighter 0.24 times. Such as `arch to
  gauge.hall.r3`
- [ ] `arch to gauge`, `roof`: 14 pieces, lighter 0.24 times. Such as `arch to
  gauge.hall.roof3`
- [ ] `gauge E-`, `l`: 11 pieces, lighter 0.24 times. Such as `gauge E-102.hall.l4`
- [ ] `gauge E-`, `r`: 11 pieces, lighter 0.24 times. Such as `gauge E-102.hall.r4`
- [ ] `gauge E-`, `roof`: 11 pieces, lighter 0.24 times. Such as `gauge
  E-102.hall.roof4`
- [ ] `spur bridge `, `l`: 11 pieces, lighter 0.24 times. Such as `spur bridge
  72.hall.l4`
- [ ] `spur bridge `, `r`: 11 pieces, lighter 0.24 times. Such as `spur bridge
  72.hall.r4`
- [ ] `spur bridge `, `roof`: 11 pieces, lighter 0.24 times. Such as `spur bridge
  72.hall.roof4`
- [ ] `well W-`, `l`: 7 pieces, lighter 0.24 times. Such as `well W-108.hall.l3`
- [ ] `well W-`, `r`: 7 pieces, lighter 0.24 times. Such as `well W-108.hall.r3`
- [ ] `well W-`, `roof`: 7 pieces, lighter 0.24 times. Such as `well W-108.hall.roof3`
- [ ] `drum S-`, `l`: 7 pieces, lighter 0.24 times. Such as `drum S-80.hall.l3`
- [ ] `drum S-`, `r`: 7 pieces, lighter 0.24 times. Such as `drum S-80.hall.r3`
- [ ] `drum S-`, `roof`: 7 pieces, lighter 0.24 times. Such as `drum S-80.hall.roof3`
- [ ] `gauge`, `gate`: 2 pieces, lighter 0.95 times. Such as `gauge.0.13.gate`
- [ ] `arch`, `landing`: 1 pieces, lighter, weight set by hand 0.50 times. Such as
  `arch.landing`

**Only painted, but over 3 m: make it a measured piece, or take it away. 2085 in all,
the largest** (12)

- [ ] 53 x 0.5 x 8 m at (-74, 0, 141), surface 2
- [ ] 51 x 0.5 x 8 m at (-120, 28, -1), surface 2
- [ ] 51 x 0.5 x 8 m at (120, 28, -1), surface 2
- [ ] 51 x 0.5 x 8 m at (-126, 0, 142), surface 2
- [ ] 67 x 0.5 x 6 m at (-63, 70, -148), surface 2
- [ ] 49 x 0.5 x 8 m at (-71, 28, -1), surface 2
- [ ] 48 x 0.5 x 8 m at (-117, -39, -11), surface 2
- [ ] 48 x 0.5 x 8 m at (117, -39, -11), surface 2
- [ ] 47 x 0.5 x 8 m at (-72, -39, -1), surface 2
- [ ] 45 x 0.5 x 8 m at (73, 28, -1), surface 2
- [ ] 44 x 0.5 x 8 m at (-174, 0, 142), surface 2
- [ ] 58 x 0.5 x 6 m at (58, 81, -148), surface 2

**Hangs or spans over 20 m, and has no street name** (1)

- [ ] `drum.deckN` (32), `arch.deckN` (15), `rail.N` (9), `lantern E-N` (3), `gauge W-N`
  (3), `gauge E-N` (3), `spur bridge N` (3), `west road.N` (3), `cross W.N` (2), `cross
  E.N` (2), `low W.N` (2), `lantern W-N` (2), `well S-N` (2), `drum E-N` (2)

**Gaps on foot, the ones that bring most first** (20)

- [ ] `land.drum E-54.top` at (203, -54, 126): 0.0 m along and -4.0 m up to
  `d.spam3.0.7.deck`; joins 560 floors
- [ ] `drum.out2.15.14.gallery` at (71, -124, 149): 2.1 m along and +0.5 m up to `drum
  S-124`; joins 87 floors
- [ ] `low W.0` at (-50, -90, 0): 1.0 m along and +0.0 m up to `lantern.4.16.street`;
  joins 29 floors
- [ ] `rise.Egorge4.0.0.st_l1` at (166, 83, -106): 0.0 m along and -2.7 m up to
  `rise.Egorge4.0.0.street`; joins 28 floors
- [ ] `gauge.rim.0` at (27, 106, -140): 0.5 m along and -1.2 m up to
  `gauge.12.23.street`; joins 24 floors
- [ ] `rise.Egorge4.0.0.st_l4` at (162, 91, -101): 2.0 m along and -3.3 m up to
  `u.E4f4.2.1.street`; joins 23 floors
- [ ] `gauge.rim.1` at (26, 107, -134): 0.5 m along and -1.0 m up to `gauge.rim.0`;
  joins 23 floors
- [ ] `gauge.rim.2` at (24, 108, -126): 0.5 m along and -1.0 m up to `gauge.rim.1`;
  joins 22 floors
- [ ] `rise.Egorge4.0.0.st_l5` at (166, 94, -106): 3.9 m along and -2.0 m up to
  `rise.Egorge4.0.0.st_l4`; joins 21 floors
- [ ] `gauge.rim.3` at (20, 109, -121): 0.5 m along and -1.0 m up to `gauge.rim.2`;
  joins 21 floors
- [ ] `rise.Egorge4.1.1.street` at (164, 95, -106): 1.5 m along and -1.0 m up to
  `rise.Egorge4.0.0.st_l5`; joins 20 floors
- [ ] `gauge.rim.4` at (14, 110, -114): 0.7 m along and -1.0 m up to `gauge.rim.3`;
  joins 20 floors
- [ ] `gauge.rim.5` at (8, 111, -110): 0.5 m along and -1.0 m up to `gauge.rim.4`; joins
  19 floors
- [ ] `gauge.rim.6` at (0, 112, -110): 0.5 m along and -1.0 m up to `gauge.rim.5`; joins
  18 floors
- [ ] `gauge.rim.7` at (-8, 113, -110): 0.5 m along and -1.0 m up to `gauge.rim.6`;
  joins 17 floors
- [ ] `gauge.rim.8` at (-16, 114, -114): 0.7 m along and -1.0 m up to `gauge.rim.7`;
  joins 16 floors
- [ ] `well.out2.12.13.gallery` at (-160, -150, 113): 1.6 m along and +0.0 m up to `well
  W-150`; joins 15 floors
- [ ] `rise.Egorge4.0.1.st_l2` at (162, 102, -100): 1.1 m along and -3.9 m up to
  `u.E4f4.2.2.street`; joins 15 floors
- [ ] `gauge.rim.9` at (-22, 115, -119): 0.7 m along and -1.0 m up to `gauge.rim.8`;
  joins 15 floors
- [ ] `gauge.rim.10` at (-27, 116, -125): 0.7 m along and -1.0 m up to `gauge.rim.9`;
  joins 14 floors

### The band at 0 m (skeleton)

**In space the skeleton keeps** (1)

- [ ] `station.house1` at (194, 18, 12): 6.9 m into the station and its forecourt

**Tested kinder than drawn: deeper, bigger, stronger or lighter** (3)

- [ ] `fooktak`, `N`: 6 pieces, lighter 0.24 times. Such as `fooktak.post0.1`
- [ ] `fooktak`, `eave`: 2 pieces, lighter 0.24 times. Such as `fooktak.0.eave`
- [ ] `ferry house`, `eave`: 2 pieces, lighter 0.24 times. Such as `ferry house.1.eave`

**Only painted, but over 3 m: make it a measured piece, or take it away. 341 in all, the
largest** (12)

- [ ] 11 x 0.4 x 10 m at (-111, 10, -198), surface 3
- [ ] 10 x 0.4 x 10 m at (26, 7, 99), surface 3
- [ ] 10 x 0.4 x 10 m at (-24, 19, 109), surface 3
- [ ] 10 x 0.4 x 10 m at (-24, 16, 119), surface 3
- [ ] 10 x 0.4 x 10 m at (-24, 22, 129), surface 3
- [ ] 10 x 0.4 x 10 m at (26, 13, 129), surface 3
- [ ] 10 x 0.4 x 10 m at (-24, 13, 139), surface 3
- [ ] 10 x 0.4 x 10 m at (-11, 10, 185), surface 3
- [ ] 10 x 0.4 x 10 m at (13, 10, 185), surface 3
- [ ] 10 x 0.4 x 10 m at (-11, 10, 194), surface 3
- [ ] 10 x 0.4 x 10 m at (-11, 34, 204), surface 3
- [ ] 10 x 0.4 x 10 m at (-11, 19, 223), surface 3

### Under city

**MUST. Pins that hold like clamps** (3)

- [ ] `d.redm0.0.0.street` on `cliff.d.red1.1.5.prop`: 2 joints, 1.0 m, at (127, -127,
  12)
- [ ] `d.lid.deck13.0` on `land.well S-86.0 + rock.lid13.-1.bank`: 3 joints, 0.6 m, at
  (-59, -186, 153)
- [ ] `d.lid.deck11.0` on `land.road SW.0 + rock.lid11.-1.bank`: 3 joints, 0.6 m, at
  (-52, -186, 136)

**MUST. Feet drawn into other feet or buildings** (30)

- [ ] With another owner: d.stack0.pad in well.raft16, and 3 like it: 2.7 m deep over
  26.6 m2, carrying 50.8 and 168.8 MN, at (-138, -189, 90)
- [ ] With another owner: d.duck0 in drum.floor, and 11 like it: 0.2 m deep over 21.6
  m2, carrying 0.9 and 27.4 MN, at (126, -186, 144)
- [ ] With another owner: land.well S-86.0 in d.lid.deck13.0: 0.93 m deep over 1.9 m2,
  carrying 75.5 and 3.0 MN, at (-54, -186, 153)
- [ ] With another owner: d.sump.1 in drum.floor, and 11 like it: 0.2 m deep over 6.8
  m2, carrying 4.3 and 27.4 MN, at (126, -186, 146)
- [ ] With another owner: d.stack0.pad in well.0.16, and 2 like it: 0.1 m deep over 8.2
  m2, carrying 50.8 and 92.4 MN, at (-139, -186, 89)
- [ ] With another owner: line.W1.foot1 in d.hearth.f2: 0.74 m deep over 0.7 m2,
  carrying 188.7 and 7.0 MN, at (-93, -186, -6)
- [ ] With another owner: rise.Ebowl1.0.3.st_sill in d.nextlow.homes: 0.34 m deep over
  1.3 m2, carrying 0.2 and 36.7 MN, at (154, -58, 18)
- [ ] With another owner: line.W2.foot-1 in d.courtup0.2.3.homesa: 0.66 m deep over 0.5
  m2, carrying 67.9 and 0.7 MN, at (-142, -73, 10)
- [ ] With another owner: land.road SW.0 in d.lid.deck11.0: 0.48 m deep over 0.4 m2,
  carrying 376.2 and 3.0 MN, at (-46, -186, 141)
- [ ] With another owner: zero.W35 in d.line2.half1, and 1 like it: 0.1 m deep over 1.2
  m2, carrying 2.3 and 30.6 MN, at (-187, 0, 14)
- [ ] With another owner: zero.W33 in d.line0.pod1: 0.1 m deep over 0.9 m2, carrying 1.1
  and 159.1 MN, at (-169, -1, 6)
- [ ] With another owner: zero.W33.2 in d.line1.half1, and 1 like it: 0.1 m deep over
  0.9 m2, carrying 0.0 and 36.9 MN, at (-171, 0, 8)
- [ ] With another owner: zero.W33.2 in d.line0.pod1, and 1 like it: 0.1 m deep over 0.7
  m2, carrying 0.0 and 159.1 MN, at (-168, -1, 8)
- [ ] With another owner: line.W1.foot1 in d.hearth.b1, and 1 like it: 0.2 m deep over
  0.1 m2, carrying 188.7 and 14.2 MN, at (-96, -186, -11)
- [ ] d.court.b5 in d.temple4, and 3 like it: 2.06 m deep over 4.4 m2, carrying 12.8 and
  1.5 MN, at (-147, -140, 30)
- [ ] d.block.raft in d.terrace.top4: 0.79 m deep over 6.0 m2, carrying 138.3 and 2.6
  MN, at (166, -59, 39)
- [ ] d.pit.w in d.arc1.arch: 1.4 m deep over 3.1 m2, carrying 7.2 and 9.2 MN, at (-39,
  -185, -106)
- [ ] d.pit.w in d.arc1.foot1: 0.7 m deep over 6.2 m2, carrying 7.2 and 5.6 MN, at (-38,
  -187, -106)
- [ ] d.shut.Wgorge00.footb in d.shut.Wgorge01.foota: 0.96 m deep over 3.4 m2, carrying
  0.4 and 0.4 MN, at (-68, -188, -186)
- [ ] d.shut.Wbowl00.footb in d.shut.Wbowl01.foota: 0.96 m deep over 3.4 m2, carrying
  0.4 and 0.4 MN, at (-81, -188, -29)
- [ ] d.shut.Ebowl00.footb in d.shut.Ebowl01.foota: 0.97 m deep over 3.3 m2, carrying
  0.4 and 0.4 MN, at (120, -188, 41)
- [ ] d.nave.p13.1 in d.nave.wooda, and 1 like it: 1.0 m deep over 3.2 m2, carrying 29.1
  and 8.0 MN, at (-60, -246, -60)
- [ ] d.nave.p13.2 in d.nave.woodb, and 1 like it: 1.0 m deep over 3.2 m2, carrying 29.1
  and 5.7 MN, at (-45, -246, -60)
- [ ] d.shut.Egorge00.footb in d.shut.Egorge01.foota: 0.96 m deep over 3.3 m2, carrying
  0.4 and 0.4 MN, at (55, -188, -103)
- [ ] d.pit.w in d.arc1: 0.6 m deep over 4.6 m2, carrying 7.2 and 2.7 MN, at (-43, -183,
  -106)
- [ ] d.stack2.pad in d.flood3.foot, and 1 like it: 0.7 m deep over 3.9 m2, carrying
  45.9 and 2.1 MN, at (-116, -187, 81)
- [ ] d.pit.n in d.arc1.foot1: 0.7 m deep over 1.7 m2, carrying 4.5 and 5.6 MN, at (-34,
  -187, -112)
- [ ] d.flood5.foot in d.lid.deck3.3: 0.3 m deep over 2.9 m2, carrying 2.1 and 3.5 MN,
  at (-96, -186, 77)
- [ ] d.lip.c4.4 in d.stack2: 0.95 m deep over 0.8 m2, carrying 0.8 and 40.4 MN, at
  (-114, -186, 83)
- [ ] 22 more pairs inside this lane; feet.py names them

**Pieces inside each other** (5)

- [ ] `d.stack0` and `well` at (-138, -187, 89): 83 m3, 2.7 m deep
- [ ] `d.line2` and `u.carp` at (-186, 9, -16): 82 m3, 1.4 m deep
- [ ] `d.stack2` and `well` at (-115, -187, 87): 31 m3, 2.4 m deep
- [ ] `d.hearth` and `line.W1` at (-97, -165, -6): 5 m3, 0.9 m deep
- [ ] Less than 3 m3 each, 3 pairs: `d.lid` with `land.well S-86`, `d.court` with
  `line.W2`, `d.nextlow` with `rise.Ebowl1`

**Not reached on foot from the start square** (37)

- [ ] `d.black`: 684 floors cut off, on 63 separate pieces of ground, y -238 to -199
- [ ] `d.coffin`: 203 floors cut off, on 90 separate pieces of ground, y -169 to -9
- [ ] `d.lid`: 108 floors cut off, on 1 separate pieces of ground, y -185 to -185
- [ ] `d.block`: 106 floors cut off, on 41 separate pieces of ground, y -55 to -8
- [ ] `d.tie`: 78 floors cut off, on 76 separate pieces of ground, y -171 to -137
- [ ] `d.slot`: 75 floors cut off, on 44 separate pieces of ground, y -176 to -9
- [ ] `d.spam`: 74 floors cut off, on 49 separate pieces of ground, y -119 to -56
- [ ] `d.fos`: 68 floors cut off, on 21 separate pieces of ground, y -186 to -120
- [ ] `d.spau`: 65 floors cut off, on 47 separate pieces of ground, y -49 to -10
- [ ] `d.fosm`: 63 floors cut off, on 34 separate pieces of ground, y -110 to -60
- [ ] `d.spa`: 60 floors cut off, on 10 separate pieces of ground, y -174 to -126
- [ ] `d.foum`: 60 floors cut off, on 35 separate pieces of ground, y -133 to -69
- [ ] `d.spr`: 54 floors cut off, on 12 separate pieces of ground, y -173 to -120
- [ ] `d.fosu`: 53 floors cut off, on 36 separate pieces of ground, y -49 to -11
- [ ] `d.humm`: 48 floors cut off, on 42 separate pieces of ground, y -121 to -56
- [ ] `d.sprm`: 48 floors cut off, on 28 separate pieces of ground, y -114 to -58
- [ ] `d.fouu`: 43 floors cut off, on 35 separate pieces of ground, y -65 to -11
- [ ] `d.kit`: 35 floors cut off, on 10 separate pieces of ground, y -59 to -15
- [ ] `d.temn`: 34 floors cut off, on 18 separate pieces of ground, y -131 to -70
- [ ] `d.humu`: 32 floors cut off, on 26 separate pieces of ground, y -46 to -11
- [ ] `d.spru`: 31 floors cut off, on 20 separate pieces of ground, y -51 to -12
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

**Streets with less than 1.2 m left** (1)

- [ ] `zero.W33.2` and 1 more at (-173, 0, 6): 0.3 of 1 m left beside `d.line1.half1`

**In air that must stay clear** (1)

- [ ] `d.lid.deck0.2` at (-86, -186, 49), 1.0 m into the fall and its mouth

**No touching way to the rock** (6)

- [ ] `d.arc0.arch` at (-46, -185, -160), said to stand on `d.arc0.foot0`,
  `d.arc0.foot1`
- [ ] `d.arc0` at (-46, -182, -160), said to stand on `d.arc0.arch`
- [ ] `d.arc2.arch` at (-50, -185, -82), said to stand on `d.arc2.foot0`, `d.arc2.foot1`
- [ ] `d.arc2` at (-50, -182, -82), said to stand on `d.arc2.arch`
- [ ] `d.arc3.arch` at (-66, -185, -36), said to stand on `d.arc3.foot0`, `d.arc3.foot1`
- [ ] `d.arc3` at (-66, -182, -36), said to stand on `d.arc3.arch`

**In space the skeleton keeps** (19)

- [ ] `d.lid.post0.11` at (-98, -189, 51): 5.7 m into the gate and its stair
- [ ] `d.hearth.rib2.0` at (-97, -164, -5): 5.0 m into line legs -95
- [ ] `d.nextlow.raft2` at (148, -62, 4): 4.4 m into line legs 146
- [ ] `d.block.posta3` at (182, -56, 41): 3.5 m into Red Door block and its gap
- [ ] `d.nextlow.homes3` at (153, -44, 2): 2.8 m into cross street
- [ ] `d.lid.foot0.-1` at (-66, -218, 46): 2.3 m into the open mouth of the buried river
- [ ] `d.bars.seat0` at (-95, -189, 17): 2.2 m into the gate and its stair
- [ ] `d.bars.5` at (-79, -187, 37): 1.5 m into the open mouth of the buried river
- [ ] `d.courtup0.2.3.prop` at (-142, -79, 9): 1.2 m into line legs -146
- [ ] `d.legs.pier2.foot` at (49, -186, -142): 1.1 m into landing gauge E-149
- [ ] `d.humm0.0.7.needlea` at (84, -66, -66): 0.8 m into the great arch, east leg -1
- [ ] `d.rest0.ledge` at (-66, -222, 16): 0.7 m into the open mouth of the buried river
- [ ] `d.rest1.ledge` at (-66, -204, 18): 0.7 m into the open mouth of the buried river
- [ ] `d.lid.deck13.0` at (-59, -186, 153): 0.7 m into landing well S-86
- [ ] `d.lid.deck11.0` at (-52, -186, 136): 0.7 m into landing road SW
- [ ] `d.line1.foot-1` at (-173, -2, -15): 0.7 m into line legs -179
- [ ] `d.gate.head` at (-105, -164, 8): 0.6 m into line legs -95
- [ ] `d.burial.f9` at (-149, -155, -2): 0.6 m into line legs -146
- [ ] `d.switch.b0` at (74, -175, -61): 0.6 m into landing lantern E-72

**Tested kinder than drawn: deeper, bigger, stronger or lighter** (30)

- [ ] `d.coffin`, `pega`: 203 pieces, held by a block that is not drawn. Such as
  `d.coffin.2.25.pega`
- [ ] `d.coffin`, `pegb`: 203 pieces, held by a block that is not drawn. Such as
  `d.coffin.2.25.pegb`
- [ ] `d.spam`, `needlea`: 75 pieces, held by a block that is not drawn. Such as
  `d.spam0.5.3.needlea`
- [ ] `d.spam`, `needleb`: 75 pieces, held by a block that is not drawn. Such as
  `d.spam0.5.3.needleb`
- [ ] `d.slot`, `pega`: 75 pieces, held by a block that is not drawn. Such as
  `d.slot4.3.0.pega`
- [ ] `d.slot`, `pegb`: 75 pieces, held by a block that is not drawn. Such as
  `d.slot4.3.0.pegb`
- [ ] `d.spa`, `prop`: 70 pieces, lighter 0.86 times; held by a block that is not drawn.
  Such as `d.spa0.6.3.prop`
- [ ] `d.block`, `floor`: 70 pieces, lighter 0.79 times. Such as `d.block.15.floor0`
- [ ] `d.spr`, `prop`: 66 pieces, lighter 0.87 times; held by a block that is not drawn.
  Such as `d.spr0.4.4.prop`
- [ ] `d.spau`, `needlea`: 65 pieces, held by a block that is not drawn. Such as
  `d.spau0.6.1.needlea`
- [ ] `d.spau`, `needleb`: 65 pieces, held by a block that is not drawn. Such as
  `d.spau0.6.1.needleb`
- [ ] `d.fosm`, `needlea`: 63 pieces, held by a block that is not drawn. Such as
  `d.fosm0.5.2.needlea`
- [ ] `d.fosm`, `needleb`: 63 pieces, held by a block that is not drawn. Such as
  `d.fosm0.5.2.needleb`
- [ ] `d.foum`, `needlea`: 60 pieces, held by a block that is not drawn. Such as
  `d.foum2.0.7.needlea`
- [ ] `d.foum`, `needleb`: 60 pieces, held by a block that is not drawn. Such as
  `d.foum2.0.7.needleb`
- [ ] `d.fosu`, `needlea`: 53 pieces, held by a block that is not drawn. Such as
  `d.fosu0.4.5.needlea`
- [ ] `d.fosu`, `needleb`: 53 pieces, held by a block that is not drawn. Such as
  `d.fosu0.4.5.needleb`
- [ ] `d.humm`, `needlea`: 48 pieces, held by a block that is not drawn. Such as
  `d.humm3.0.2.needlea`
- [ ] `d.humm`, `needleb`: 48 pieces, held by a block that is not drawn. Such as
  `d.humm3.0.2.needleb`
- [ ] `d.sprm`, `needlea`: 48 pieces, held by a block that is not drawn. Such as
  `d.sprm0.3.5.needlea`
- [ ] `d.sprm`, `needleb`: 48 pieces, held by a block that is not drawn. Such as
  `d.sprm0.3.5.needleb`
- [ ] `d.fos`, `prop`: 48 pieces, lighter 0.87 times; held by a block that is not drawn.
  Such as `d.fos0.0.4.prop`
- [ ] `d.kit`, `prop`: 45 pieces, lighter 0.84 times; held by a block that is not drawn.
  Such as `d.kit0.3.3.prop`
- [ ] `d.fouu`, `needlea`: 43 pieces, held by a block that is not drawn. Such as
  `d.fouu2.0.3.needlea`
- [ ] `d.fouu`, `needleb`: 43 pieces, held by a block that is not drawn. Such as
  `d.fouu2.0.3.needleb`
- [ ] `d.block`, `floor`: 36 pieces, deeper 1.17 times; lighter 0.79 times. Such as
  `d.block.13.floor4`
- [ ] `d.red`, `prop`: 35 pieces, lighter 0.85 times; held by a block that is not drawn.
  Such as `d.red1.1.3.prop`
- [ ] `d.humu`, `needlea`: 32 pieces, held by a block that is not drawn. Such as
  `d.humu2.0.2.needlea`
- [ ] `d.humu`, `needleb`: 32 pieces, held by a block that is not drawn. Such as
  `d.humu2.0.2.needleb`
- [ ] `d.spru`, `needlea`: 31 pieces, held by a block that is not drawn. Such as
  `d.spru0.3.3.needlea`

**Only painted, but over 3 m: make it a measured piece, or take it away. 1679 in all,
the largest** (12)

- [ ] 27 x 0.9 x 14 m at (154, -26, 10), surface 3
- [ ] 10 x 0.4 x 35 m at (-169, 59, -1), surface 3
- [ ] 10 x 0.4 x 35 m at (-190, 51, -1), surface 3
- [ ] 9 x 0.9 x 34 m at (-157, 46, -1), surface 3
- [ ] 14 x 0.1 x 18 m at (-30, -186, -101), surface 0
- [ ] 17 x 0.4 x 14 m at (1, -31, 154), surface 0
- [ ] 17 x 0.3 x 14 m at (1, -39, 154), surface 2
- [ ] 16 x 0.1 x 12 m at (185, -2, 60), surface 2
- [ ] 13 x 0.4 x 13 m at (-148, -136, 3), surface 0
- [ ] 10 x 0.4 x 15 m at (-108, -145, -15), surface 0
- [ ] 10 x 0.3 x 15 m at (-108, -150, -15), surface 2
- [ ] 14 x 0.4 x 9 m at (-96, -40, -159), surface 0

**Hangs or spans over 20 m, and has no street name** (1)

- [ ] `d.legs.spanN` (12), `d.arcN` (1)

**Gaps on foot, the ones that bring most first** (20)

- [ ] `d.black.4.1.0.lane` at (-84, -237, 80): 9.2 m along and -1.1 m up to
  `d.temb0.0.0.street`; joins 684 floors
- [ ] `d.black.4.1.1.lane` at (-83, -232, 80): 0.0 m along and -5.3 m up to
  `d.black.4.1.0.lane`; joins 634 floors
- [ ] `d.black.6.-1.1` at (-57, -232, 97): 17.2 m along and +0.0 m up to
  `d.black.7.1.1.lane`; joins 370 floors
- [ ] `d.black.0.-1.2.lane` at (-69, -224, 44): 0.0 m along and -8.0 m up to
  `d.black.0.-1.1.lane`; joins 260 floors
- [ ] `d.black.4.1.2.lane` at (-83, -224, 80): 0.0 m along and -8.0 m up to
  `d.black.4.1.1.lane`; joins 220 floors
- [ ] `d.black.0.-1.3.lane` at (-69, -218, 44): 0.0 m along and -6.0 m up to
  `d.black.0.-1.2.lane`; joins 208 floors
- [ ] `d.black.4.1.3.lane` at (-83, -218, 80): 0.0 m along and -6.0 m up to
  `d.black.4.1.2.lane`; joins 176 floors
- [ ] `d.black.0.-1.4.lane` at (-69, -211, 44): 0.0 m along and -7.0 m up to
  `d.black.0.-1.3.lane`; joins 156 floors
- [ ] `d.black.4.1.4.lane` at (-83, -211, 80): 0.0 m along and -7.0 m up to
  `d.black.4.1.3.lane`; joins 132 floors
- [ ] `d.block.0.floor4` at (170, -55, 44): 1.5 m along and -2.7 m up to
  `d.terrace.top3`; joins 106 floors
- [ ] `d.block.0.floor3` at (167, -55, 38): 1.1 m along and +0.0 m up to
  `d.block.0.floor4`; joins 105 floors
- [ ] `d.black.0.-1.5.lane` at (-69, -205, 44): 0.0 m along and -6.0 m up to
  `d.black.0.-1.4.lane`; joins 104 floors
- [ ] `d.block.0.floor2` at (168, -55, 32): 0.7 m along and +0.0 m up to
  `d.block.0.floor3`; joins 103 floors
- [ ] `d.block.1.floor2` at (168, -52, 27): 0.0 m along and -2.7 m up to
  `d.block.0.floor2`; joins 102 floors
- [ ] `d.block.2.floor2` at (169, -49, 27): 0.0 m along and -2.7 m up to
  `d.block.1.floor2`; joins 96 floors
- [ ] `d.block.3.floor2` at (168, -46, 28): 0.0 m along and -2.7 m up to
  `d.block.2.floor2`; joins 90 floors
- [ ] `d.black.4.1.5.lane` at (-83, -205, 80): 0.0 m along and -6.0 m up to
  `d.black.4.1.4.lane`; joins 88 floors
- [ ] `d.spr0.0.5.street` at (69, -130, 166): 6.7 m along and +5.7 m up to
  `drum.out2.15.13.gallery`; joins 85 floors
- [ ] `d.block.4.floor2` at (168, -44, 28): 0.0 m along and -2.7 m up to
  `d.block.3.floor2`; joins 84 floors
- [ ] `d.block.4.floor3` at (168, -44, 33): 0.7 m along and +0.0 m up to
  `d.block.4.floor2`; joins 83 floors

### Upper city

**MUST. In no collapse run** (1)

- [ ] `u.roofwalk`: 82 pieces, such as `u.roofwalk0`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (11)

- [ ] `u.gold21`: 1, the first at (-161, 75, -80)
- [ ] `u.goldS4`: 9, the first at (-191, 75, -50)
- [ ] `u.tower road1`: 8, the first at (216, 80, 20)
- [ ] `u.fan row10`: 4, the first at (-185, 150, -155)
- [ ] `u.kite row0`: 1, the first at (231, 145, -18)
- [ ] `u.engine row1`: 1, the first at (-229, 200, -207)
- [ ] `u.beach.sand`: 1, the first at (-215, 112, -200)
- [ ] `u.kite0.ridge`: 7, the first at (186, 173, -221)
- [ ] `u.mover.flight0`: 16, the first at (127, 2, -79)
- [ ] `u.new.top0`: 32, the first at (154, 181, 143)
- [ ] `u.watertank.foot`: 1, the first at (230, 145, -22)

**MUST. Pins that hold like clamps** (10)

- [ ] `u.gardenA.f1.1.0` on `u.cloudbridge`: 3 joints, 4.2 m, at (210, 162, -126)
- [ ] `u.cloudbridge` on `u.gardenA.body1 + u.gardenA.f1.1.0 + u.gardenA.f1.body`: 5
  joints, 2.2 m, at (191, 160, -126)
- [ ] `u.footbridge.b` on `u.lastlawn.body2 + u.lastlawn.f2.body`: 2 joints, 1.1 m, at
  (237, 170, -76)
- [ ] `u.clE514h14.prop1` on `u.clE514h14.pad1 + u.clE515h5`: 2 joints, 1.1 m, at (234,
  196, -227)
- [ ] `u.roofwalk54` on `u.E4f2.1.6.a + u.E4f2.1.6.shops + u.E4f2.1.6.street`: 3 joints,
  0.7 m, at (200, 93, -71)
- [ ] `u.E4f4.1.0.floor` on `cliff.u_E4f4.0.0~20 + rock:u.E4f4.1.0.floor:7489 +
  rock:u.E4f4.1.0.floor:7490 + rock:u.E4f4.1.0.floor:7491`: 4 joints, 0.4 m, at (164,
  80, -100)
- [ ] `u.clE321h13.prop1` on `u.clE321h13.floor + u.clE322h12`: 2 joints, 0.4 m, at
  (176, 50, -62)
- [ ] `u.clE321h14.prop1` on `u.clE321h14.pad1 + u.clE322h14`: 2 joints, 0.4 m, at (176,
  60, -62)
- [ ] `u.clE322h19.prop-1` on `u.clE321h15.floor + u.clE322h19.pad-1`: 2 joints, 0.4 m,
  at (177, 71, -60)
- [ ] `u.carp.0.4.floor` on `cliff.u_carp.0.4~10 + cliff.u_carp.0.4~20`: 2 joints, 0.3
  m, at (-186, 66, -43)

**MUST. Hangs from what it should carry** (5)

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

**MUST. Feet drawn into other feet or buildings** (49)

- [ ] With another owner: u.carphall.0 in rise.Wbowl3.1.0.st_fin2: 1.5 m deep over 5.7
  m2, carrying 161.0 and 23.5 MN, at (-182, 75, -44)
- [ ] With another owner: rise.Wgorge4.1.2.st_heel2 in u.clW45h13, and 6 like it: 1.37 m
  deep over 4.5 m2, carrying 2.3 and 0.9 MN, at (-179, 112, -174)
- [ ] With another owner: u.E4f4.2.0.wall1 in rise.Egorge4.0.0.st_fin0: 2.04 m deep over
  2.3 m2, carrying 3.2 and 23.2 MN, at (166, 80, -101)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_fin0, and 2 like it:
  3.53 m deep over 1.1 m2, carrying 8.5 and 23.2 MN, at (166, 80, -101)
- [ ] With another owner: u.rink in rise.Ebowl4.0.0.street, and 1 like it: 0.3 m deep
  over 13.2 m2, carrying 8.3 and 0.6 MN, at (204, 80, -40)
- [ ] With another owner: u.engine row5 in rise.Wgorge5.0.2.st_sill, and 1 like it: 0.5
  m deep over 4.3 m2, carrying 0.8 and 0.1 MN, at (-226, 200, -186)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.0.0.st_foot2: 0.7 m deep over
  3.0 m2, carrying 56.5 and 29.7 MN, at (-171, 73, -172)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_f0, and 2 like it: 1.08
  m deep over 1.9 m2, carrying 8.5 and 0.1 MN, at (166, 82, -102)
- [ ] With another owner: u.E4f4.2.0.floor in rise.Egorge4.0.0.st_fin0, and 2 like it:
  0.5 m deep over 4.1 m2, carrying 6.8 and 23.2 MN, at (166, 80, -100)
- [ ] With another owner: u.kite row24 in rise.Egorge4.1.3.st_sill, and 1 like it: 0.5 m
  deep over 3.9 m2, carrying 1.1 and 0.1 MN, at (174, 144, -113)
- [ ] With another owner: u.clW45h12.cut in rise.Wgorge4.1.1.st_heel2, and 4 like it:
  1.05 m deep over 1.7 m2, carrying 2.3 and 1.7 MN, at (-179, 99, -173)
- [ ] With another owner: u.E4f4.2.0.floor in rise.Egorge4.0.0.st_foot0, and 2 like it:
  0.3 m deep over 5.5 m2, carrying 6.8 and 23.6 MN, at (166, 79, -101)
- [ ] With another owner: u.E4f4.2.0.wall1 in rise.Egorge4.0.0.st_f0, and 1 like it:
  1.13 m deep over 1.4 m2, carrying 3.2 and 0.1 MN, at (166, 82, -102)
- [ ] With another owner: rise.Wgorge4.1.1.st_heel2 in u.clW45h12.floor, and 4 like it:
  0.4 m deep over 3.8 m2, carrying 1.7 and 1.8 MN, at (-178, 100, -173)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.st_fin2: 0.5 m deep over 2.9
  m2, carrying 56.5 and 29.3 MN, at (-171, 74, -172)
- [ ] With another owner: u.clE324h0.cut in arch.post13.-1, and 2 like it: 0.96 m deep
  over 1.5 m2, carrying 2.2 and 33.3 MN, at (161, 5, -73)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_floor, and 2 like it:
  0.5 m deep over 2.4 m2, carrying 4.6 and 0.7 MN, at (165, 80, -102)
- [ ] With another owner: u.ledgeN9 in rise.Wbowl3.0.2.st_heel0: 0.45 m deep over 2.5
  m2, carrying 0.1 and 2.2 MN, at (-169, 56, -60)
- [ ] With another owner: u.E4f4.1.0.wall in rise.Egorge4.0.0.st_l1, and 1 like it: 0.45
  m deep over 2.4 m2, carrying 7.8 and 0.3 MN, at (166, 82, -102)
- [ ] With another owner: u.E4f4.2.0.wall1 in rise.Egorge4.0.0.st_l1: 0.45 m deep over
  2.3 m2, carrying 3.2 and 0.3 MN, at (166, 82, -103)
- [ ] With another owner: u.clW45h12.pad-1 in rise.Wgorge4.1.1.st_heel2, and 4 like it:
  0.89 m deep over 1.1 m2, carrying 0.0 and 1.7 MN, at (-179, 98, -175)
- [ ] With another owner: rise.Egorge4.0.0.st_heel0 in u.E4f4.2.1.wall, and 5 like it:
  0.97 m deep over 0.8 m2, carrying 0.6 and 8.1 MN, at (168, 88, -101)
- [ ] With another owner: u.ledgeN4 in arch.post0.-1: 0.45 m deep over 2.0 m2, carrying
  0.2 and 37.5 MN, at (-156, 56, -71)
- [ ] With another owner: u.kite row22 in rise.Egorge4.0.3.st_heel0, and 1 like it: 0.65
  m deep over 0.6 m2, carrying 1.2 and 2.3 MN, at (175, 144, -102)
- [ ] With another owner: u.E4f4.2.0.wall in rise.Egorge4.0.0.st_heel0: 0.76 m deep over
  0.5 m2, carrying 9.6 and 0.6 MN, at (168, 80, -100)
- [ ] With another owner: u.clE324h3.pad-1 in arch.post13.-1, and 2 like it: 0.75 m deep
  over 0.5 m2, carrying 0.0 and 33.3 MN, at (161, 22, -72)
- [ ] With another owner: u.E4f4.0.0.floor in rise.Egorge4.0.0.st_f0, and 1 like it:
  0.31 m deep over 1.2 m2, carrying 4.6 and 0.1 MN, at (164, 80, -101)
- [ ] With another owner: rise.Wgorge4.1.1.st_heel2 in u.clW45h12.prop-1, and 3 like it:
  0.71 m deep over 0.4 m2, carrying 1.7 and 0.0 MN, at (-178, 98, -175)
- [ ] With another owner: u.Ws4o3.base in rise.Wbowl4.1.3.st_sill: 0.48 m deep over 0.2
  m2, carrying 22.7 and 0.3 MN, at (-219, 150, -67)
- [ ] With another owner: u.W4f0l0.base in rise.Wgorge4.1.0.street: 0.21 m deep over 0.3
  m2, carrying 56.5 and 0.5 MN, at (-168, 74, -173)
- [ ] With another owner: u.engine row6 in rise.Wgorge5.1.2.st_heel1, and 1 like it:
  0.25 m deep over 0.2 m2, carrying 0.7 and 1.9 MN, at (-225, 199, -182)
- [ ] With another owner: rise.Wgorge4.0.2.st_heel0 in u.way.beach: 0.13 m deep over 0.1
  m2, carrying 1.8 and 0.1 MN, at (-179, 114, -187)
- [ ] With another owner: u.E4f4.0.0.wall in rise.Egorge4.0.0.st_f1l0.rail: 0.25 m deep
  over 0.0 m2, carrying 8.5 and 0.0 MN, at (166, 83, -103)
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
- [ ] u.goldlip22.foot in u.clW310h25, and 3 like it: 2.61 m deep over 11.1 m2, carrying
  18.1 and 0.4 MN, at (-148, 66, -85)
- [ ] u.richD.raft in u.gap2b.base: 1.68 m deep over 13.7 m2, carrying 382.8 and 36.7
  MN, at (153, 78, -213)
- [ ] u.anchor3.foot in u.Ws4o2.base: 2.2 m deep over 10.2 m2, carrying 0.9 and 33.4 MN,
  at (-208, 148, -81)
- [ ] u.richC.leg-1-1 in u.gap1a.base: 1.4 m deep over 11.6 m2, carrying 12.5 and 25.7
  MN, at (140, 78, -173)
- [ ] u.beachwall.0 in u.beach.ledge2, and 3 like it: 1.2 m deep over 11.5 m2, carrying
  51.3 and 0.8 MN, at (-182, 111, -204)
- [ ] u.fan row27 in u.fan row33, and 29 like it: 0.75 m deep over 16.3 m2, carrying 1.1
  and 0.7 MN, at (-227, 149, -62)
- [ ] u.goldlip22.foot in u.clW310h25.cut, and 6 like it: 1.05 m deep over 11.4 m2,
  carrying 18.1 and 1.4 MN, at (-149, 64, -85)
- [ ] u.richC.leg-11 in u.gap1b.base, and 1 like it: 1.4 m deep over 7.9 m2, carrying
  5.7 and 29.5 MN, at (157, 78, -173)
- [ ] 256 more pairs inside this lane; feet.py names them

**Pieces inside each other** (16)

- [ ] `rise.Egorge4` and `u.E4f4` at (167, 104, -101): 936 m3, 3.5 m deep
- [ ] `rise.Wgorge4` and `u.W4f0l0` at (-172, 103, -175): 164 m3, 0.7 m deep
- [ ] `d.line2` and `u.carp` at (-186, 9, -16): 82 m3, 1.4 m deep
- [ ] `arch` and `u.clE324h0` at (160, 9, -72): 37 m3, 2.1 m deep
- [ ] `rise.Wgorge4` and `u.clW45h13` at (-179, 114, -175): 27 m3, 1.4 m deep
- [ ] `rise.Wgorge4` and `u.clW45h12` at (-178, 104, -175): 26 m3, 1.3 m deep
- [ ] `rise.Wgorge4` and `u.clW45h16` at (-180, 142, -175): 23 m3, 1.2 m deep
- [ ] `rise.Wgorge4` and `u.clW45h14` at (-180, 123, -175): 20 m3, 0.9 m deep
- [ ] `arch` and `u.clE324h1` at (160, 17, -72): 18 m3, 1.7 m deep
- [ ] `arch` and `u.clE324h4` at (160, 33, -71): 15 m3, 1.7 m deep
- [ ] `arch` and `u.clE324h3` at (160, 27, -72): 14 m3, 1.9 m deep
- [ ] `rise.Wgorge4` and `u.clW45h15` at (-180, 133, -175): 11 m3, 0.7 m deep
- [ ] `rise.Wbowl3` and `u.carphall` at (-172, 76, -48): 9 m3, 1.5 m deep
- [ ] `rise.Ebowl4` and `u.rink` at (206, 80, -38): 7 m3, 0.3 m deep
- [ ] `rise.Wbowl3` and `u.way.carp2` at (-171, 66, -49): 6 m3, 0.6 m deep
- [ ] Less than 3 m3 each, 7 pairs: `rise.Wgorge4` with `u.way.beach`, `rise.Wgorge5`
  with `u.engine row5`, `rise.Egorge4` with `u.kite row24`, `rise.Wgorge5` with
  `u.engine row6`, `rise.Wbowl3` with `u.ledgeN9`, `rise.Egorge4` with `u.kite row23`,
  `arch` with `u.ledgeN4`

**Not reached on foot from the start square** (119)

- [ ] `u.laststair`: 116 floors cut off, on 1 separate pieces of ground, and 8 with no
  room to stand, y 150 to 240
- [ ] `u.vplank`: 120 floors cut off, on 24 separate pieces of ground, y 83 to 146
- [ ] `u.roofwalk`: 68 floors cut off, on 65 separate pieces of ground, and 14 with no
  room to stand, y 10 to 191
- [ ] `u.E3a`: 54 floors cut off, on 29 separate pieces of ground, and 21 with no room
  to stand, y 6 to 80
- [ ] `u.E3c`: 50 floors cut off, on 21 separate pieces of ground, and 18 with no room
  to stand, y 6 to 80
- [ ] `u.v`: 67 floors cut off, on 35 separate pieces of ground, y 83 to 146
- [ ] `u.mover`: 38 floors cut off, on 31 separate pieces of ground, and 20 with no room
  to stand, y 2 to 76
- [ ] `u.carp`: 43 floors cut off, on 6 separate pieces of ground, and 2 with no room to
  stand, y 19 to 75
- [ ] `u.W3d`: 32 floors cut off, on 24 separate pieces of ground, and 5 with no room to
  stand, y 7 to 75
- [ ] `u.fan row`: 33 floors cut off, on 1 separate pieces of ground, y 150 to 150
- [ ] `u.new`: 32 floors cut off, on 8 separate pieces of ground, y 169 to 215
- [ ] `u.W5j`: 26 floors cut off, on 17 separate pieces of ground, and 5 with no room to
  stand, y 155 to 191
- [ ] `u.W3b`: 15 floors cut off, on 8 separate pieces of ground, and 12 with no room to
  stand, y 8 to 75
- [ ] `u.gold`: 24 floors cut off, on 1 separate pieces of ground, y 75 to 75
- [ ] `u.clW325s`: 24 floors cut off, on 23 separate pieces of ground, y 3 to 75
- [ ] `u.clW331s`: 24 floors cut off, on 23 separate pieces of ground, y 3 to 75
- [ ] `u.clW41s`: 24 floors cut off, on 23 separate pieces of ground, y 78 to 150
- [ ] `u.clW48s`: 24 floors cut off, on 23 separate pieces of ground, y 78 to 150
- [ ] `u.clE35s`: 24 floors cut off, on 23 separate pieces of ground, y 3 to 77
- [ ] `u.clE313s`: 23 floors cut off, on 23 separate pieces of ground, y 3 to 74
- [ ] `u.vstair`: 22 floors cut off, on 20 separate pieces of ground, y 87 to 150
- [ ] `u.goldlip`: 20 floors cut off, on 5 separate pieces of ground, y 82 to 82
- [ ] `u.E4f`: 19 floors cut off, on 7 separate pieces of ground, and 1 with no room to
  stand, y 88 to 119
- [ ] `u.engine row`: 19 floors cut off, on 1 separate pieces of ground, y 200 to 200
- [ ] `u.clE425s`: 19 floors cut off, on 17 separate pieces of ground, y 83 to 141
- [ ] `u.clE432s`: 19 floors cut off, on 19 separate pieces of ground, y 83 to 141
- [ ] `u.lastlawn`: 16 floors cut off, on 3 separate pieces of ground, and 2 with no
  room to stand, y 154 to 172
- [ ] `u.clE424s`: 18 floors cut off, on 16 separate pieces of ground, y 86 to 141
- [ ] `u.richA`: 17 floors cut off, on 2 separate pieces of ground, y 162 to 197
- [ ] `u.climb`: 16 floors cut off, on 9 separate pieces of ground, y 5 to 75
- [ ] `u.goldS`: 6 floors cut off, on 1 separate pieces of ground, and 9 with no room to
  stand, y 75 to 75
- [ ] `u.W3a`: 15 floors cut off, on 3 separate pieces of ground, y 8 to 22
- [ ] `u.W5k`: 11 floors cut off, on 11 separate pieces of ground, and 3 with no room to
  stand, y 158 to 200
- [ ] `u.studio`: 3 floors cut off, on 3 separate pieces of ground, and 10 with no room
  to stand, y 95 to 107
- [ ] `u.ledgeN`: 10 floors cut off, on 2 separate pieces of ground, y 56 to 56
- [ ] `u.gardenA`: 9 floors cut off, on 2 separate pieces of ground, and 1 with no room
  to stand, y 153 to 162
- [ ] `u.ledge`: 9 floors cut off, on 1 separate pieces of ground, y 56 to 56
- [ ] `u.vpath`: 6 floors cut off, on 3 separate pieces of ground, and 3 with no room to
  stand, y 76 to 83
- [ ] `u.clE310h`: 0 floors cut off, on 0 separate pieces of ground, and 9 with no room
  to stand, y 6 to 73
- [ ] `u.clE315h`: 0 floors cut off, on 0 separate pieces of ground, and 9 with no room
  to stand, y 6 to 69
- [ ] `u.clE328h`: 0 floors cut off, on 0 separate pieces of ground, and 9 with no room
  to stand, y 6 to 70
- [ ] `u.clW31h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 66
- [ ] `u.clW322h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 63
- [ ] `u.clW323h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 65
- [ ] `u.clW324h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 64
- [ ] `u.clW329h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 61
- [ ] `u.clW330h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 66
- [ ] `u.clW410h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 81 to 139
- [ ] `u.clW418h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 81 to 140
- [ ] `u.clW419h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 81 to 139
- [ ] `u.clW423h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 81 to 139
- [ ] `u.clE37h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 67
- [ ] `u.clE38h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 69
- [ ] `u.clE312h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 67
- [ ] `u.clE317h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 13 to 67
- [ ] `u.clE327h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 67
- [ ] `u.clE337h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 6 to 69
- [ ] `u.kite`: 7 floors cut off, on 1 separate pieces of ground, y 173 to 173
- [ ] `u.seven`: 7 floors cut off, on 1 separate pieces of ground, y 52 to 52
- [ ] `u.clW36h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 21 to 68
- [ ] `u.clW320h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 63
- [ ] `u.clW335h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 63
- [ ] `u.clW42h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 86 to 140
- [ ] `u.clW46h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 102 to 143
- [ ] `u.clW49h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 83 to 139
- [ ] `u.clW422h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 81 to 139
- [ ] `u.clE31h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 22 to 70
- [ ] `u.clE32h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 22 to 67
- [ ] `u.clE33h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 29 to 73
- [ ] `u.clE314h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 16 to 70
- [ ] `u.clE321h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 16 to 71
- [ ] `u.clE324h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 6 to 66
- [ ] `u.clE42h`: 1 floors cut off, on 1 separate pieces of ground, and 6 with no room
  to stand, y 86 to 137
- [ ] `u.clE419h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 86 to 137
- [ ] `u.clE427h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 86 to 136
- [ ] `u.clE428h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 86 to 134
- [ ] `u.clE431h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 86 to 137
- [ ] `u.sevenstair`: 6 floors cut off, on 6 separate pieces of ground, y 24 to 40
- [ ] `u.clW32h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 26 to 66
- [ ] `u.clW35h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 26 to 67
- [ ] `u.clW37h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 27 to 68
- [ ] `u.clW319h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 6 to 64
- [ ] `u.clW328h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 26 to 67
- [ ] `u.clW333h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 29 to 67
- [ ] `u.clW421h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 85 to 137
- [ ] `u.clW426h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 93 to 138
- [ ] `u.clW51h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 156 to 191
- [ ] `u.clE34h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 30 to 71
- [ ] `u.clE311h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 27 to 71
- [ ] `u.clE322h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 16 to 72
- [ ] `u.clE323h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 11 to 65
- [ ] `u.clE325h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 8 to 68
- [ ] `u.clE334h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 29 to 64
- [ ] `u.clE338h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 6 to 67
- [ ] `u.clE44h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 132
- [ ] `u.clE46h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 131
- [ ] `u.clE48h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 138
- [ ] `u.clE49h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 86 to 130
- [ ] `u.clE415h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 93 to 131
- [ ] `u.clE515h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 151 to 192
- [ ] `u.clE516h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 151 to 193
- [ ] `u.beach`: 5 floors cut off, on 2 separate pieces of ground, y 112 to 112
- [ ] `u.clW33h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 26 to 60
- [ ] `u.clW38h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 35 to 65
- [ ] `u.clW39h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 24 to 63
- [ ] `u.clW318h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 6 to 62
- [ ] `u.clW321h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 30 to 66
- [ ] `u.clW332h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 26 to 59
- [ ] `u.clW334h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 29 to 62
- [ ] `u.clW45h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 101 to 139
- [ ] `u.clW52h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 156 to 190
- [ ] `u.clW56h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 156 to 190
- [ ] `u.clW59h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 156 to 193
- [ ] `u.clE319h`: 2 floors cut off, on 2 separate pieces of ground, and 3 with no room
  to stand, y 6 to 68
- [ ] `u.clE331h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 40 to 70
- [ ] `u.clE332h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 40 to 73
- [ ] `u.clE414h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 93 to 134
- [ ] `u.clE417h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 101 to 138
- [ ] `u.clE514h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 167 to 198

**Streets with less than 1.2 m left** (4)

- [ ] `rise.Egorge4.0.2.st_l3` and 8 more at (169, 121, -105): 0.0 of 5 m left beside
  `u.E4f4.2.4.homes`
- [ ] `u.way.carp2` at (-173, 66, -46): 0.0 of 2 m left beside `rise.Wbowl3.1.3.homes`
- [ ] `u.ledgeN4` at (-156, 56, -72): 0.7 of 3 m left beside `arch.post0.-1`
- [ ] `u.clW45h12.floor` and 1 more at (-178, 101, -172): 0.7 of 5 m left beside
  `rise.Wgorge4.1.1.st_heel2`

**Floors inside the rock, with no room cut** (6)

- [ ] `u.clW422h2.floor` at (-236, 90, 30): up to 3.0 m in
- [ ] `u.clW422h0.floor` at (-235, 81, 30): up to 3.0 m in
- [ ] `u.clE46h0.floor` at (233, 86, 28): up to 3.0 m in
- [ ] `u.clE46h1.floor` at (233, 96, 28): up to 3.0 m in
- [ ] `u.clW322h5.floor` at (-218, 43, 44): up to 3.0 m in
- [ ] `u.clW322h0.floor` at (-216, 6, 46): up to 2.8 m in

**In space the skeleton keeps** (1)

- [ ] `u.carp.0.0.pier` at (-177, 9, -40): 4.0 m into W gate

**Tested kinder than drawn: deeper, bigger, stronger or lighter** (7)

- [ ] `u.E4f`, `arch`: 13 pieces, lighter 0.83 times. Such as `u.E4f4.1.4.arch`
- [ ] `u.way`, `carp`: 2 pieces, lighter, weight set by hand 0.90 times. Such as
  `u.way.carp2`
- [ ] `u.studio`, `stage`: 1 pieces, lighter, weight set by hand 0.42 times. Such as
  `u.studio.stage`
- [ ] `u.carp`, `arch`: 1 pieces, lighter 0.96 times. Such as `u.carp.2.1.arch`
- [ ] `u.richA`, `core`: 1 pieces, stronger: looks like timber, tested as rc 1.34 times.
  Such as `u.richA.core1`
- [ ] `u.way`, `w`: 1 pieces, lighter, weight set by hand 0.90 times. Such as `u.way.w5`
- [ ] `u.way`, `beach`: 1 pieces, lighter, weight set by hand 0.90 times. Such as
  `u.way.beach`

**Only painted, but over 3 m: make it a measured piece, or take it away. 3364 in all,
the largest** (12)

- [ ] 43 x 0.3 x 33 m at (-193, 84, -40), surface 3
- [ ] 42 x 0.3 x 32 m at (-193, 79, -40), surface 3
- [ ] 42 x 0.3 x 32 m at (-193, 85, -40), surface 3
- [ ] 41 x 0.3 x 31 m at (-193, 80, -40), surface 3
- [ ] 40 x 0.3 x 31 m at (-193, 85, -40), surface 3
- [ ] 39 x 0.3 x 30 m at (-193, 85, -40), surface 3
- [ ] 37 x 0.4 x 29 m at (-205, 112, -201), surface 13
- [ ] 37 x 0.3 x 28 m at (-193, 92, -40), surface 3
- [ ] 36 x 0.3 x 27 m at (-193, 88, -40), surface 3
- [ ] 36 x 0.3 x 27 m at (-193, 93, -40), surface 3
- [ ] 35 x 0.3 x 26 m at (-193, 88, -40), surface 3
- [ ] 34 x 0.3 x 26 m at (-193, 93, -40), surface 3

**Hangs or spans over 20 m, and has no street name** (1)

- [ ] `u.richC.deck` (1), `u.cloudbridge` (1), `u.footbridge.a` (1), `u.footbridge.b`
  (1)

**Gaps on foot, the ones that bring most first** (20)

- [ ] `u.gold7` at (-138, 73, -181): 0.5 m along and -1.0 m up to
  `rise.Wgorge3.1.3.st_l5`; joins 610 floors
- [ ] `u.v65.floor` at (-203, 133, -70): 6.4 m along and +0.9 m up to
  `rise.Wbowl4.0.3.st_l1`; joins 58 floors
- [ ] `u.vplank133.1173.0` at (-200, 133, -76): 3.2 m along and +0.1 m up to
  `u.v65.floor`; joins 57 floors
- [ ] `u.vplank133.1166.0` at (-192, 133, -78): 3.5 m along and +0.0 m up to
  `u.v57.floor`; joins 55 floors
- [ ] `u.vplank133.1152.3` at (-190, 133, -81): 1.8 m along and +0.1 m up to
  `u.v60.floor`; joins 53 floors
- [ ] `u.v46.floor` at (-202, 108, -70): 6.4 m along and +0.9 m up to
  `rise.Wbowl4.0.1.st_l5`; joins 44 floors
- [ ] `u.vplank108.1170.1` at (-198, 108, -76): 3.2 m along and +0.1 m up to
  `u.v46.floor`; joins 43 floors
- [ ] `u.vplank108.1151.5` at (-191, 108, -80): 2.5 m along and +0.0 m up to
  `u.vplank108.1170.0`; joins 40 floors
- [ ] `u.vstair.13` at (-178, 129, -126): 1.5 m along and +4.4 m up to `u.vstair.15`;
  joins 35 floors
- [ ] `u.v45.floor` at (-202, 90, -68): 5.7 m along and +0.9 m up to
  `rise.Wbowl4.0.0.st_l5`; joins 33 floors
- [ ] `u.vplank89.1172.1` at (-200, 90, -72): 1.8 m along and +0.0 m up to
  `u.v45.floor`; joins 32 floors
- [ ] `u.gardenA.f1.body` at (235, 162, -144): 0.5 m along and -16.2 m up to `u.kite
  row27`; joins 31 floors
- [ ] `u.v31.floor` at (-194, 90, -76): 0.7 m along and -0.1 m up to
  `u.vplank89.1172.0`; joins 30 floors
- [ ] `u.vpath3` at (-174, 76, -143): 0.5 m along and -0.8 m up to `u.gold12`; joins 29
  floors
- [ ] `u.vplank145.1108.1` at (-180, 146, -118): 0.5 m along and +2.1 m up to `u.fan
  row15`; joins 29 floors
- [ ] `u.vplank89.1156.3` at (-191, 90, -78): 2.2 m along and +0.1 m up to
  `u.v31.floor`; joins 29 floors
- [ ] `u.clW331s.0` at (-238, 4, 140): 1.0 m along and -1.5 m up to `zero.W49`; joins 28
  floors
- [ ] `u.clW331s.1` at (-238, 6, 144): 1.1 m along and -0.9 m up to `u.clW331s.0`; joins
  27 floors
- [ ] `u.vpath6` at (-175, 77, -144): 1.0 m along and -0.2 m up to `u.vpath3`; joins 27
  floors
- [ ] `u.E4f4.2.1.street` at (162, 88, -99): 1.1 m along and -2.1 m up to
  `rise.Egorge4.0.0.st_l2`; joins 26 floors

<!-- end of lists -->

## What counts as standing

By the owner's decision of 22 December, 11:14 (DECISIONS.md, "The city goes faster"):

- **One storm is enough.** A part counts as standing for its District once nothing falls in
  one full storm: normal load, the city's own wind, with every neighbour that carries it or
  leans on it in the test. The decision names no size for the tester's blocks. Where a part
  has only been tested in big ones, the list says so.
- **The strict test stays for the Red Door and its neighbours** (`redblock` and `redwalls`
  in `freeze.txt`): five times with shaken weights, and nothing over 85% of its strength.
- Everywhere else shaken weights and the 85% hold nothing up. What they find goes on the
  list below, for the owner.
- A part that hasn't had that storm in its newest shape isn't standing. It is "not tested".
- **Every result names its rule for feet over a hollow.** Until 22 December, 15:47, the tester
  let a raft or footing that lay partly over nothing pass too easily: 1% where 25% is right.
  Results of core.py 30b28315 and older are "old rule". They stay true for feet wholly on
  rock and are open for all others. "New rule" is 61005ddb (core.py b3f39206), also with the
  rubble that lies on a raft. Everything on this page is old rule unless it says new.

### Weak, but allowed

| Part | What is weak | Found by |
|---|---|---|
| gauge E-102 | 84% in its span, 89% in its landing, | bridges |
| | 82% in the bracket on the Gauge | |
| the great arch | falls at just over 1.5 times all loads | bridges, d6a7da11 |
| high bridge W | 97% on its shoe high.W.shoe1.-1, small | bridges, 796301fd |
| | blocks, the Gauge as one solid block | |
| arch to gauge, | halls on a bending span: nothing falls | bridges; the new |
| gauge E-102 | when it is cut every 3 m or finer, 96% and | arch to gauge is |
| | 94% used. In blocks of 5.6 to 6 m they fell | b9d712b2: 0 of |
| | in 6 of 8 and 1 of 4 cuts, because one foot | 10,614 with the |
| | then takes all the bending. If the whole | Gauge |
| | city's storm cuts coarser than 3 m and they | |
| | fall, that is a fall until a finer run of | |
| | the same storm shows otherwise | |
| the railway | 82% whole, without its streets, with the | bridges, 3dd0dba1: |
| | main tower; 81% with its streets and low | 0 of 5,740 and |
| | bridges on, big blocks. In small blocks | 0 of 6,078 |
| | only the halves are tested, main tower as | |
| | a solid block: nothing fell, 87% west, | |
| | 85% east | |
| cross W, cross | mended: 0 of 11,081 fell at 3 m cuts and 0 | bridges, the |
| E, low E, low | of 11,283 with the cuts moved, real main | air check's run, |
| W: streets on | tower, borrowed wind (347 and 531 before). | its cuts |
| the railway's | 81% on the hinge line.shoeE1.cross E.1.-1. | |
| legs | In small blocks, halves only, the outer | |
| | spans cross E.1, low E.1 and low W.1 still | |
| | fall: a strip of the hinge under the | |
| | askew end takes 309% | |
| land.low W.2 | 142% in small blocks (94% before the | bridges, halves |
| | streets got shoes), 90% or less otherwise | |
| rail.4, rail.6 | mended, shoes on the rim: 0 of 11,089 fell | bridges, the |
| on the main | at 3 m cuts, no joint gave (4 of 5 | same run |
| tower's rim | before). Hinges on W3 and E3 at 92% | |
| the great | with the anchors the rock must hold | bridges, 3dd0dba1, |
| arch's east | together at 0.29 MPa (0.46 without; limit | a hand sum |
| foot, at the | 0.5). If a crack already runs right | |
| cliff's edge | through, friction and anchors reach only | |
| | about 0.7 of what's needed. Full cover | |
| | would be some 200 anchors of 2 MN, or a | |
| | foot further back. Not decided | |
| railway, feet | line.W2.foot-1: the rock has to hold | bridges, 2614828a, |
| by a drop | together at 0.44 MPa. d.line1.foot stays | hand sums |
| | as it was. W1's new raft: 0 of 222 and 0 | |
| | of 892 fell, not tested with the hearth | |
| **Joints that** | **gave, though nothing fell** (tower or | bridges, each in |
| | Gauge as a solid block): | one storm |
| | high.W.shoe1.-1: 104%, all of it | big blocks |
| the Red Door | passes the strict test: 0 of 2,734, five | under, 639264f0 |
| block, both | times shaken, 81% at most, big blocks | |
| neighbours | | |
| Foundry deck, | 87% in the feet of two beams under it | stairs, af1bf42e |
| new link 9 | with the link, 82% without; 0 of 985 fell | |
| wall stairs, | rock round the bars at 85%, the bars 64% | stairs, 0ee8b627, |
| their heels | | a hand sum |
| the pump pit | 82% in the arch d.arc1.arch | stairs |
| Sparrow Town | 94% and 95%: the beam d.spam2.0.7.needleb, | under, e41b4b3c |
| | the wall d.spr0.0.4.homesb | |
| the river bars | 96%, 92% and 84% on d.bars.post5, 2 and 3 | under, e41b4b3c |
| the Court | 92% and 90% on the piers d.courtup0.5.2 | under, e41b4b3c |
| | and 0.4.2; rock at its edge asked 0.53 to | |
| | 0.77 MPa, 0.5 assumed | |
| the hearth | 91% and 87% on its roof beams, tested | under, e41b4b3c |
| | without the railway's leg | |
| the Lid | 88% | under, e41b4b3c |
| Hum Street | 86%, the switch hall 83% | under, e41b4b3c |
| the Foundry | 84% on the gate's foot, 82% in the south | under, e41b4b3c |
| Coffin Row | 82% | under, e41b4b3c |
| hung streets | hold only if the rock takes 35 kPa round | under, a hand sum |
| | each beam; nobody has measured that | |
| Kitchen Line, | 98% at the end: d.temb0.3.0.arch with | under, 5604e013: |
| Temple Street | d.temb0.4.0.pier, d.kit1.1.4.bracket0. | 0 of 3,841, one |
| | Four corbels of d.kit1 torn at one edge, | storm, mended |
| | 104 to 116%, held by their walls at 28% | strips |
| Foundry, and | strips under the lowest walls of d.fos0, | under, 5604e013 |
| Sparrow Town | d.fou0 and d.spa1 mended after their | |
| | storm: not tested since, tonight is the | |
| | first. Older figures don't hold | |
| hung streets | their beams go 3.8 m into the rock now, | under, 5604e013 |
| | the pads hold by bolts alone: only Temple | |
| | Street's have had a storm like that | |
| **Skeleton** | one storm each, whole parts, big blocks, | skeleton, |
| | not shaken with other weights. None of | c421baa1 |
| | these has small blocks or double load for | |
| | the Gauge, the Drum and the main tower | |
| main tower | 93%. 0 of 12,820 fell. top.b1.head1 on | skeleton, |
| with village, | b1.p1.1 93%; top.b4.head2 89%; top.b3.f1.0 | c421baa1 |
| railway, cross | 88%; top.b3.head3 84% | |
| streets | | |
| joints that | lantern E-150.arch on its .fill0 200% and | skeleton, |
| gave there | .fill10 134%, all of it; cross E.1.seat1 | c421baa1 |
| | 114% and cross W.1.seat1 107%, 1 of 2 pins | |
| | each. Nothing fell | |
| the Gauge with | 99% on gauge.12.1.tie. 0 of 10,614 fell. | skeleton, |
| great arch and | gauge.0.1 on its fins 95%; | 36bdca09 |
| both high | gauge.1.0.street.room 94%; | |
| bridges | gauge.12.23.end0 to end2 and | |
| | out4.11.13.gallery 91%; gauge.0.13.low0 | |
| | 87% | |
| the Drum with | 82%, drum S-80 with its hall. 0 of 6,439 | skeleton, |
| its roads | fell | c421baa1 |
| the Drum | 85% used, New Tower on it, an older run | skeleton, |
| | | 8af15939 |
| the west tower | 91%. 0 of 2,924 fell, an older run | skeleton |
| the west gate | 82% used, an older run | skeleton, |
| | | 70436653 |
| start hall, | 85%. 0 of 4,047 fell | skeleton, |
| square, storm | | c421baa1 |
| doors | | |
| supper hall | 78%. 0 of 1,017 fell | skeleton, |
| and landings | | c421baa1 |
| single parts | land.road SW.2 91%; spur bridge 72.seat0 | skeleton, |
| | and lantern.4.8 88%; shops of prow.5 to | c421baa1 |
| | prow.9 81 to 85%; terminus.way0.roof and | |
| | way1.roof 82%; lantern W-110.seat1 81% | |
| old city, | well.st2.23.arm6 fell; well.1.14.street on | the air helper, |
| blocks of 3 m | well.1.14.lip 424%, didn't fall. Not run | 910b377b |
| | on today's drawing | |
| concrete that | prow.2.bz0.5 on prow.2.0.6 217% in the | skeleton, |
| would crack | storm; prow.stair.land6.beam on prow.9.5.0 | c421baa1 |
| | 120%; rise.*.st_l3 on their fins 88 to | |
| | 105%. No fall in the tester | |
| rock at the | dam.23.3 and dam.2.4 ask 1.4 MPa, dam.2.3 | skeleton, a hand |
| dam | and dam.23.2 0.9; allowed 0.5. Without the | sum |
| | lake | |
| main tower's | safe 1.6 to 2.1 times; not proved on the | skeleton, a hand |
| rafts by the | west side | sum |
| shaft | | |
| the station's | 80%, station.house1 on station.ceiling. | skeleton, |
| upper storey | Mended: 0 of 93 fall with the slab cut | 03e26036 |
| | finer, 59 fell before | |
| **Upper half** | one storm, big blocks, on drawings near | upper, a list of |
| | 9e81a72a that were never committed as such | 22 December |
| u.carphall.0 | 97% with its eave, sheared | upper |
| u.carp.4.2 | wall1 99% without wind, wall 91%; | upper |
| and 2.0 | u.carp.2.0.wall 90% without wind | |
| village planks | u.vplank133.1172 96%, slides; 139.1123 | upper |
| | 87%; 89.1145 82% | |
| u.ledge5, | 93%, slides; 82% | upper |
| u.ledge2 | | |
| u.vpath24 to | 90 to 91%, tips: the plank path into the | upper |
| 31 | village | |
| u.cloudbridge | 86%, tips, with its foot and pier | upper |
| over the limit | u.engine4.raft 164%, u.tall6 160%, | upper; didn't |
| | u.E4f1l2 91%: a roof walk pulled on all | fall in the |
| | three. The walks are drawn anew with the | storm |
| | next commit; not tested since | |
| no figure in | Gold Street, crown, rich towers, Kite | upper; older |
| this tester | Roofs, beach, lanes, Goodnight Bridge, | testers only |
| | upper walls, cliff homes in the east | |
| whole city | diagonal wind isn't tested, only wind along | the tester |
| | x and along z, both ways | |
| whole city | the tester lets what topples pass through | the tester, seen at |
| | walls. (a) It can break floors behind a | the Red Door; |
| | wall that still stands: too strict. (b) | collapse-next/ |
| | The blow on that wall is missing: TOO | README.md |
| | KIND. So a 0 doesn't show that a house | |
| | stands when its neighbour topples on it | |
| whole city | 14 pins hold like clamps, too kind there: | pins.py, 8f597dc4 |
| | 7 on d.stair.cof0's landings and lane, 5 where | |
| | d.coffin.* lies on d.terwca.*, land.drum | |
| | E-54.top on way.848b98.end1, u.goldS15 | |
| whole city | 7 feet stood over an edge | edges.py, 910b377b |

### Not standing yet

| Part | What fails | Found by |
|---|---|---|
| the porters' | way.porters.f4 on .l5 shears at 114%, 1 of | skeleton; the |
| stair | 2,161 blocks fell, finer blocks, wind of | stairs role mends |
| | the old city; f0 and f3 110%, f5 106%. In | it |
| | big blocks 0 of 1,443, 82% | |
| u.watermain, | 63 of 400 fell in its group, 50 of them | upper |
| stair landings | here; props since, not tested since | |
| u.roofwalk2, | 11 of 5,575 fell, with the cliff house | upper |
| 32, 43, 49, 80 | u.clW31h7; the houses are drawn anew, not | |
| | tested since | |
| u.way.*, rails | 34 of 3,082 fell, without wind; not | upper |
| of u.laststair | tested since | |
| u.beach.rib8 | seats sheared in round 8 of a whole-city | upper |
| to 11 | storm, cause not known; alone 88% in an | |
| | older tester | |
| d.tie*, thin | 35 of 1,019 fell; mended, runs tonight | under, e41b4b3c |
| towers' bridges | | |
| Foundry, west | 227 of 8,130 fell under the old railway; | under, e41b4b3c |
| | not run with the new one yet | |
| the Red Door's | 88% in the wall d.red1.1.0.homesb2, 85% | under, 639264f0 |
| walls, terrace | allowed there. 0 of 1,083 fell | |
| the Red Door's | NOT FIRM. Its 0 fallen in five storms | the tester, 22 |
| terrace, | hangs on the drawing: with three stair | December |
| d.terrace.top4 | flights 10 cm wider, 4 of its blocks fall, | |
| | at 1 and at 1.5 times the loads. On this | |
| | list until the variations are through and | |
| | it is mended | |
| Red Door | holds the planned collapse with the four | the Red Door |
| block, | charges 2.1 s apart, breaks if all four go | role, 511235be |
| d.block.raft | at once. The landings of storeys 3 and 4 | |
| .east | were cased in steel and are off this list | |
| u.gap1a, b | 51 homes stand 5.5 m deep in u.richC's | upper, 22 |
| and u.gap2b | raft and lobby, u.gap2b 1.2 m in u.richD. | December |
| | Never tested by themselves; in the storm | |
| | of the first mend 40 of 76 fell | |
| the wall by | 0 of 1,127 fell, one storm; 93% in | under, 4aa56712 |
| the Red Door, | d.redm0.1.2.bracket0, 89% and 87% in the | |
| mended strips | props d.red1.1.3 and 1.2.5. In the first | |
| | round d.redm0.1.7.prop shears at 524%, | |
| | 1.6.prop at 315%, two brackets punch at | |
| | 105%, eight props of d.red1 bend at 87 to | |
| | 150%. Three mends are being tested | |

The seven feet belong to the old gate stair, which has been replaced. The next join shows
whether they are gone. Each part was tested
by its owner apart from the whole city. The list isn't complete: parts whose owners sent
no figure are missing.

## What keeps homes from the start

**Newest walk: city 54ab8281 (22 December, 17:16, main at b8c36b79): 14,264 of 18,982 homes,
75%, and 42 of 44 mission places.** The city before it, 8f597dc4 of 14:05, had 8,797, 47%,
and 37. This is the city the open zone stands on. The tables further down are of a47db13b.

| District | Homes | Reached | In 8f597dc4 |
|---|---|---|---|
| The New Tower | 4,300 | 4,300 | 0 |
| Sparrow Town | 2,023 | 966 | 895 |
| The Four Towers | 1,945 | 1,195 | 803 |
| The Foundry | 1,830 | 746 | 722 |
| Riverside | 1,432 | 1,409 | 1,409 |
| Station Road | 919 | 693 | 550 |
| Drowned Market | 898 | 898 | 900 |
| West Market | 740 | 506 | 411 |
| The Well | 715 | 715 | 680 |
| Hanging Village | 694 | 559 | 415 |
| Engine Row | 616 | 543 | 498 |
| Hum Street | 600 | 190 | 190 |
| Coffin Row | 587 | 551 | 393 |
| Kitchen Line | 414 | 166 | 166 |
| Red Door | 346 | 149 | 149 |
| Temple Street | 291 | 144 | 121 |
| White Wards | 239 | 232 | 232 |
| Kite Roofs | 174 | 137 | 137 |
| Goodnight Bridge | 90 | 90 | 83 |
| Cloud Gardens | 87 | 75 | 44 |
| Dragon Gate Square | 41 | 0 | 0 |

- **The two mission places not reached** are no faults of the drawing: First Station's
  walkway lies behind mission 12's story door, and with the door open the walk gets
  through. The company lift isn't drawn.
- **Shut since c421baa1: ring 4 inside the main tower**, height -90, 45 floors. The cause is
  proved: footings of the tower's top stood in front of its stair mouths. Five of them are
  moved on main (fd725fe1), away from the mouths of rings 4, 5 and 6. Low Road West can only
  be reached from ring 4, and from there the Upper Court and the temple rows: two short
  bridges are on main for that (51fdcc64, 67c4c300). None of it is in this city yet.
- Shut: stair u.clW33s, 91 floors, at (-139.5, 75.1, -134.5): its street end lies under the
  shop u.goldlip15.
- The walk goes over what is drawn. The 61 lattice masts under the main tower's top
  (top.b*.p*) are not drawn there, though the game's file has them: nobody has walked past
  them yet.
- Hanging Village: 112 of 171 floors, before 25. Gold Street is open to its north end.
- Railway: no floor of the city has less than 2.5 m under any piece of it.
- On main since, not in this city: nine short bridges (ff60ebe9 to 1fbc5b11, 51fdcc64,
  67c4c300) and the moved feet. In a trial walk with all of them, 7 of 7 rings of the main
  tower are reached instead of 6, and 14,433 homes, 76%, 169 more than now. Most of them are
  in Temple Street: 283 instead of 144. In storms of their groups nothing fell in these
  tests: 0 of 2,385, 0 of 3,535, 0 of 8,631 and 0 of 1,607 blocks (core.py 61005ddb, new
  rule for hollows, big blocks). That was group by group, not the whole city.
- **Mission 7's lift is drawn** (`city/companylift.py`), not in this city: an open iron mast
  with four legs in the gorge before the Red Door, from the landing at -62 to the staff room
  at 145, held to the cliff by four footbridges and four level ties. Trial walk with it:
  14,433 homes, no floor lost, all its bridges and decks reached. In storms of the mast with
  the house its bridge lies on nothing falls in these tests: 0 of 1,700 blocks (core.py
  61005ddb, new rule for hollows, big blocks, normal load and wind). The hardest joint is
  used to 83%, over the working limit of 60%. That is the mast alone, not the whole city.
  First versions fell for three reasons: rails in one piece acted as a fifth leg, leaning
  props pulled a leg out of the ground, and bridges hung on one pin in soft lattice.
- **From this city on the floors, stairs and walls of six districts are frozen**, because
  they are being dressed: Dragon Gate Square, West Market, Kitchen Line, Red Door, Night
  Market, Station Road. Ask the district's builder before you change one.

City a47db13b, both halves, 22 December. The first line is walked. The others are the most it
can become: gaps and narrow places are opened in the sums, not by drawn pieces.

| Homes | How many | Of all |
|---|---|---|
| reached on foot today | 8,104 | 43% |
| with all 1,135 known gaps opened at once | 10,292 | 55% |
| with every place under 0.9 m behind them widened too | 12,888 | 68% |
| with the New Tower's core, a lift and a stair | 17,215 | 91% |
| in all | 18,863 | |

- 90% are needed, 16,977 homes. So the lock can't be reached without the New Tower's core,
  and there's little to spare without lifts in the houses that are too high for a stair.
- 36 of the 1,135 gaps end where nobody can stand. They are left shut in these sums.
- **Mends one after the other**, from the start outward, always the one that brings most
  homes for its work: the first 50 bring 1,498 homes, 100 bring 1,880, 300 bring 2,633, all
  490 bring 2,942. A mend brings 30 homes on average in the first 50, 8 in the next 50, then
  5, 3 and in the end under 2. So after the first 50, mend by rule and not singly.
- The other 1,842 homes behind narrow places lie on ground that is nowhere 0.9 m wide, or
  more than eight mends away. No list names them yet.

| One mend alone | Homes |
|---|---|
| u.richC, lift tower to its two cut-off floors | 331 |
| d.line0.door1, 0.54 m wide, mended 0d96589e | 105 |
| rise.Earm0.0.2.street to d.spa0.6.3.street | 86 |
| d.lid.deck18.0 up to d.fos0.6.1.street | 73 |
| land.low W.top to d.courtup0.0.2.street | 72 |
| drum.out2.15.13.gallery to d.spr0.0.5.street | 72 |
| d.red0.0.4.street to d.spa1.4.4.street | 61 |
| rise.Egorge0.0.2.st_l2 to d.switchup.4.2.street | 50 |
| well.out2.12.14.gallery to d.temb0.5.3.street | 47 |
| drum.out1.0.2.gallery to d.tie22.23.137 | 42 |

| What is missing | Mends | Homes |
|---|---|---|
| hung decks beside or above each other | 99 | 401 |
| a wall stair passes a row of streets | 7 | 211 |
| a wall stair passes hung decks | 37 | 183 |
| row of streets to the next row | 22 | 182 |
| boxes and posts narrow a hung deck | 29 | 153 |
| stair shafts, landing to passage (mended since) | 25 | 131 |
| roof walks, end to end | 12 | 102 |
| a big bridge's end to a row | 3 | 101 |
| slot roads, end to end | 15 | 87 |
| hung decks to a terrace | 9 | 70 |

- **Open: doors.** A home counts as reached when there's ground he can walk to at its
  house's wall. Nobody has counted yet how many of those houses have a door there. For a
  player a house without a door isn't reached, so these numbers may still fall.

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

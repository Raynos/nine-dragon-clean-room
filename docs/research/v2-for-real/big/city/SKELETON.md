# The skeleton: what is fixed, and how to build on it

The ground, river, towers, great bridges, railway, main streets and start of the
one city. Metres: x east, y up, z south. 0, 0, 0 is the middle of the cube, and
the cube runs from -250 to 250 each way. The start stands at 0 m.

**Fixed:** every place, height, width and edge below. **Not fixed:** how thick a
wall is. If the collapse test asks for more concrete, it is added inside the
same outline. Any other change goes through the skeleton's owner.

## The shape in five lines

- A river gorge comes in from the north, and a lake stands behind its dam.
- It opens into a bowl. One high wall of city curves round both sides of it.
- A spur comes in from the south, and the start sits on its tip, at the drop.
- Straight ahead is the main tower. You look **down** into its open mouth, and
  the train crosses over it on tall legs.
- The river falls beside that tower into a black mouth and is gone.

## The ground

`ground(x, z)` in `ground.py` gives the height of the rock anywhere.

| Piece                  | Height       | Size                                |
|------------------------|--------------|-------------------------------------|
| Valley floor           | -186         | gorge 152 wide, arms 145, bowl 230  |
| Open river             | bed -190     | 16 wide, down the west of the gorge |
| The fall               | -190 to -240 | 28 wide, at x -80, z 12             |
| Its mouth              | open to sky  | z 12 to 46                          |
| Buried river, the slot | bed -240     | 28 wide, sheer, runs out south      |
| Shaft under main tower | -246         | radius 32                           |
| West wall, streets at  |              | -140, -70, 0, 75, 150, 200          |
| East wall, streets at  |              | -126, -58, 0, 80, 145, 205          |
| Spur, streets at       |              | -120, -60, 0                        |

**The street over the slot is at -185, and it works at that height.** The slot is
28 m wide, under the 36 m limit, so stone arches can carry the street and still
leave 43 to 51 m of air below. The south half loses no depth that anyone can
see: the whole valley floor is at one height, level with the upper river.

## The towers

| Tower     | Middle x, z | Radius | From, to     | Streets inside       |
|-----------|-------------|-------:|--------------|----------------------|
| Main      | 2, 4        |     50 | -186 to -36  | 7, from -150 to -39  |
| Gauge     | 0, -140     |     30 | -186 to +129 | one spiral, climbing |
|           |             |        |              | 23 m each turn       |
| West      | -126, 122   |     34 | -186 to -62  | 5, from -168 to -86  |
| Drum      | 120, 140    |     45 | -186 to 0    | 6, from -147 to -28  |
| New Tower | 120, 140    |     45 | 0 to +215    | the upper city's     |

How thick the walls are, in metres. "Outer" is the wall round the outside, at the foot and at
the top, in so many flat pieces. "Inside" are the walls that run inwards from its corners:
thickness at the foot, at the top, and how far in they reach.

| Tower     | Pieces | Outer, foot, top | Inside, foot, top | Reach |
|-----------|-------:|------------------|-------------------|------:|
| Main      |     32 | 4.30, 3.41       | 1.53, 1.20        |   8.5 |
| West      |     24 | 3.64, 2.89       | 1.57, 1.24        |   6.6 |
| Drum      |     32 | 4.51, 3.48       | 2.34, 2.02        |  11.7 |
| Gauge     |     24 | 4.25, 2.80       | 1.78, 1.18        |   6.5 |
| New Tower |     32 | ring, 21.0 deep  | none              |       |

- **The main tower's middle** is crossed by five footbridges between -72 and -28, see "The
  village over the main tower's mouth", and by the train, 64 m above the rim. Below -90 it
  stays clear for 14 m each way from its axis, down to -246.
- **The New Tower stands on the Drum.** The Drum ends in a ring of concrete
  5.5 m deep, from radius 24 to 46. Its top is 0 m. The road to the east gate
  runs through the New Tower's ground floor, so keep that open to +5.
- **The New Tower must be light:** a steel frame of 3 kN per cubic metre, on
  short walls up to +5 and a solid ring beam from +5 to +9.5. A concrete New
  Tower fails at twice its load.
- **Homes in the towers** hang between the inside walls. They must not press on
  the street slab or touch the ring beams above them.
- **The Gauge and the main tower** have feet down to -246 on the side by the
  station hall.

## Bridges, railway and roads

The railway and the cross street share one line of tall legs, along z -0.7.

| What               | Height | From, to                                  |
|--------------------|-------:|-------------------------------------------|
| Railway            |    +28 | tunnel at x -203 to tunnel at x 201,      |
|                    |        | dead straight                             |
| Cross street       |    -39 | west wall, main tower's rim, east wall    |
| Low street, west   |    -90 | main tower to the west wall               |
| Low street, east   |   -110 | main tower to the east wall               |
| Great arch         |  +87.8 | wall to wall at z -61, 20 wide, on two    |
|                    |        | trussed steel ribs                        |
| Arch to Gauge      |  +87.8 | roofed, 39 m                              |
| High bridge, west  |  +70.5 | Gauge to the west wall's houses           |
| High bridge, east  |    +81 | Gauge to the east shelf at 80             |
| Three spur bridges |        | main tower to the spur: -39, -72, -130    |
| West road          |      0 | start, over the west tower's mouth, wall  |
| East road          |      0 | start, through the New Tower's foot, wall |
| Street at 0        |      0 | along both walls and over the dam         |
| South ridge        |      0 | start to the south gate, 12 wide          |

Legs stand at x -179, -146, -95, 95, 146 and 186. Four more legs lean in from the
main tower's rim to hold the train over its mouth.

**Where the other bridges land.** Each lands on a concrete fin bolted to the
rock, with a square of street on top. Bring your street to it at that height.

| Bridge          | Lands at x, z | Height | District      |
|-----------------|---------------|-------:|---------------|
| Cross street, W | -139, -21     |    -39 | Kitchen Line  |
| Cross street, E | 138, -22      |    -39 | Red Door      |
| Low street, W   | -115, -8      |    -90 | Temple Street |
| Low street, E   | 113, -7       |   -110 | Red Door      |
| Main tower, W   | -75, -59      |   -150 | Coffin Row    |
| Main tower, W   | -81, -64      |   -110 | Coffin Row    |
| Main tower, E   | 75, -35       |   -150 | Red Door      |
| Main tower, E   | 81, -20       |   -130 | Red Door      |
| Main tower, E   | 76, -57       |    -72 | Hum Street    |
| Gauge, W        | -72, -150     |   -136 | Coffin Row    |
| Gauge, W        | -72, -131     |    -91 | Coffin Row    |
| Gauge, W        | -78, -173     |    -44 | Coffin Row    |
| Gauge, E        | 56, -147      |   -149 | Hum Street    |
| Gauge, E        | 59, -132      |   -102 | Hum Street    |
| Gauge, E        | 66, -167      |    -35 | Hum Street    |
| West tower, W   | -175, 116     |   -150 | The Foundry   |
| West tower, W   | -175, 102     |   -108 | The Foundry   |
| West tower, E   | -42, 133      |   -130 | Night Market  |
| West tower, E   | -54, 152      |    -86 | The Foundry   |
| Drum, E         | 184, 146      |   -147 | Sparrow Town  |
| Drum, E         | 179, 109      |   -100 | Sparrow Town  |
| Drum, E         | 194, 133      |    -54 | Sparrow Town  |
| Drum, W         | 63, 145       |   -124 | Sparrow Town  |
| Drum, W         | 50, 133       |    -80 | Sparrow Town  |
| Drum, W         | 55, 160       |    -28 | Sparrow Town  |
| High bridge, W  | -121, -156    |    +70 | Hanging Vill. |

## The start

The start is a stone tongue off the spur's tip, from z 83 to 74. It steps down
0.2 m five times and narrows from 5.5 m to 2.1 m. There is no rail on its west
side, only a slack rope at shin height across the point. The player stands at
-9.1, 0, 75.6, two metres back, and looks 22 degrees down. From there they see
the fall, four rings of the main tower, the train over its mouth, the arch, the
four towers and the New Tower to floor 40 and above.

## Where the two halves meet

The band from -12 to +12 belongs to the skeleton's owner. Both halves join it at
the places in this table.

| Place              | At x, z   | Goes down to     | Goes up to       |
|--------------------|-----------|------------------|------------------|
| Stairs, W gorge    | -82, -186 | -186             | +200             |
| Stairs, W bowl     | -91, -30  | -186             | +200             |
| Stairs, W arm      | -203, 186 | -186             | +150             |
| Stairs, E gorge    | 70, -104  | -186             | +205             |
| Stairs, E bowl     | 128, 34   | -186             | +145             |
| Stairs, E arm      | 202, 176  | -186             | +145             |
| The spur's hall    | 1, 114    | ten floors, -186 | the start square |
| Gauge spiral       | 0, -140   | -186             | +129             |
| Drum and New Tower | 120, 140  | -186             | +215             |
| Main tower's lift  | 2, 4      | -150             | -39              |
| Cable car          | -26, 163  | none             | 225, -80 at +152 |

Each stair is a strip of wall 15 m wide. Its x and z are where it meets the
valley floor. It steps back with the cliffs as it climbs.

**Four ways out, all at 0 m:** north over the dam to the ferry, south along the
ridge, and road tunnels in the west wall (x -179, z -55) and east wall (x 177,
z -55).

## Twenty-four districts

All 24 fit. The sum: cliff face divided by 18 m a street, plus flat ground
divided by 25 m a street, plus the streets in towers and on bridges. That leaves
room for about 1,800 doors at one every 10 m, so 1,000 is comfortable. Kite Roofs
is the tightest, with 290 m of street front on one level.

`where(x, y, z)` in `districts.py` is the one truth for the edges. In the table,
"gorge" is north of z -40, "bowl" is z -40 to 72, and "arm" is south of 72.

| No. | District           | Where                                | Drawn by |
|----:|--------------------|--------------------------------------|----------|
|   1 | Dragon Gate Square | spur top, above -14                  | skeleton |
|   2 | West Market        | west, 0 m; bowl and arm above it     | skeleton |
|   3 | Station Road       | east, 0 m; bowl and arm above it     | skeleton |
|   4 | Night Market       | the spur's hall, -186 to -14         | under    |
|   5 | The Well           | main tower, above -152               | under    |
|   6 | First Station      | below -187, except the slot          | under    |
|   7 | Kitchen Line       | west bowl, -70 to 12; to 60 by rails | under    |
|   8 | Coffin Row         | west gorge, below -12                | under    |
|   9 | Hum Street         | east gorge, below -12                | under    |
|  10 | Riverside          | floor north of z 66; dam; Gauge foot | under    |
|  11 | The Foundry        | the lip; west arm; west tower        | under    |
|  12 | Sparrow Town       | east arm, below -12                  | under    |
|  14 | Temple Street      | west bowl, -168 to -70               | under    |
|  15 | Red Door           | east bowl, -168 to -12               | under    |
|  16 | Drowned Market     | the Drum, below 0                    | under    |
|  26 | Black Streets      | the slot, below -187                 | under    |
|  17 | Goodnight Bridge   | the great arch, above 62             | upper    |
|  18 | Hanging Village    | west gorge, 12 to 148                | upper    |
|  19 | Engine Row         | west, above 148                      | upper    |
|  20 | The Four Towers    | east gorge, 12 to 137, and the four  | upper    |
|     |                    | towers to their roofs                |          |
|  21 | Kite Roofs         | east, above 137, x 166 to 205        | upper    |
|  23 | White Wards        | the Gauge, above 0                   | upper    |
|  24 | The New Tower      | on the Drum, above 0                 | upper    |
|  25 | Cloud Gardens      | east, above 137, x over 205          | upper    |

West Market and Station Road above 12 m are drawn by the upper city, as its plan
asks. Number 13 is spare, and 22 means outside the cube.

**The under city's names, checked.** All eleven have a home. Four are not quite
where its plan put them:

- **Night Market** is the top floors of the spur's hall, at -24 and -39, right
  under the start and open to the drop. It has rows of arches in place of three
  curved terraces.
- **Drowned Market** is the foot of the Drum, not of the west tower. There it is
  next to Red Door, and the hall is 39 m high.
- **Kitchen Line** is in the west bowl, but its train is at +28 and not -28. The
  blocks stand on the shelves at -70 and 0, so the train goes through the
  thirtieth floor of some and the ninth of others.
- **The Foundry** has the lip, as asked, and the whole west arm as well.

**Coffin Row and Sparrow Town have no plan yet.** Both have room for one.

## Kept for special things

| What                         | Where                                      |
|------------------------------|--------------------------------------------|
| Red Door block, level 6      | x 173, z 39, 24 by 14, from -58 to -8.     |
|                              | Homes may stand 4 m from its two ends.     |
|                              | Front and back stay clear for 12 m         |
| Legs of the great arch       | x -128 to -98 and 88 to 116, z -78 to -44, |
|                              | from the shelf up to 0 m                   |
| Station hall                 | x -70 to -36, z -175 to -45, below -203    |
| Round hall                   | under the main tower, radius 30, below -198|
| Six storeys at most          | valley floor above the station hall        |
| Gate, and stair to the slot  | x -108 to -94, z 12 to 70                  |
| Bare cliff facing the start  | west wall, z -122 to -42, 75 to 150        |
| Highest roof, the Last Stair | x -194, z -140, on rock at 150             |

**Views to keep open.** Nothing taller than -180 may stand between the main tower
and the spur, x -94 to 50, z 50 to 83. Nothing at all may stand above the mouth
the river falls into. Bridges leave the main tower on its other sides only, so
the start sees past its south-west side to the fall.

## How to plug in

All files sit in the shared work folder of the city.

| File           | Whose    | What it holds                             |
|----------------|----------|-------------------------------------------|
| `ground.py`    | skeleton | the rock                                  |
| `districts.py` | skeleton | names, numbers and edges                  |
| `kit.py`       | skeleton | the building helpers and the shared lists |
| `skeleton.py`  | skeleton | everything above                          |
| `band.py`      | skeleton | the band round 0 m                        |
| `under.py`     | under    | **you write this**                        |
| `upper.py`     | upper    | **you write this**                        |
| `city.py`      | skeleton | joins them all                            |

`fill_under.py` and `fill_upper.py` are stand-ins, so that early pictures read as
a city. The moment your file exists, `city.py` uses it instead. Copy from them
freely.

Start your file with these lines:

```python
from kit import *
import skeleton as K
begin('under')          # or 'upper': your own dice, your own name on each piece
```

**Rules**

1. Add pieces with `add(...)`, and seen-only things with `dress(...)`, `lamp(...)`
   and `person(...)`. Never change a piece that is not yours.
2. Every piece names what it stands on, in `on`. `'rock'` is the only thing that
   stands on nothing.
3. Start every name with `d.` (under) or `u.` (upper). Give each building its own
   group `g`. Pieces in one group are cast together. Groups that only touch side
   by side do not hold each other up.
4. **Under:** you build what stands on ground below -12. Your roofs may reach 0 at
   the walls. Only Kitchen Line rises past it.
5. **Upper:** you build what stands on ground above 12, and also the houses
   against the cliff behind the street at 0, ground floor included. Their front
   line is `front(k, s, 1)`. Everything in front of it is the band's.
6. Every lamp and sign gets its district by itself, from `where()`, so a district
   can go dark with one number.
7. Keep out of the spaces in `KEEP`, and stay under the heights in `CAPS`. Leave
   the lengths of wall in `STRIP` free of homes. `cliff_streets()` does it for
   you.

**Helpers worth knowing**

| Helper                              | What it gives                      |
|-------------------------------------|------------------------------------|
| `at_z('W', z)`                      | distance along a wall at that z    |
| `B['W'].at(s, d)`                   | x, z at that distance, d behind    |
|                                     | the wall's foot                    |
| `front`, `edge`, `back`             | house front, lip of a street, foot |
|                                     | of the next cliff                  |
| `cliff_streets(name, k, j, s0, s1)` | streets stacked up one cliff       |
| `ledge_houses(...)`, `tower(...)`   | houses on a shelf, or alone        |
| `free(x, z, r, y0, y1)`             | is this spot clear?                |
| `truss`, `arcbridge`, `landing`     | bridges, and where they meet rock  |

**To see and check it**

| Command                              | What it does                     |
|--------------------------------------|----------------------------------|
| `gentle ./job.sh "start up" "u.new"` | builds if needed, draws those    |
|                                      | views, tests those groups        |
| `python3 check.py under`             | finds pieces with no support, in |
|                                      | kept space, or past your half    |

Copy the folder before you draw or test, so that two builds never write over each
other. Send back only your own file.

## Where this stands

Written on 22 December 2026, for whoever takes the skeleton over.

### The wind rule

**There is one wind for everyone: `tools/city/wind.py`.** Each surface gets its own
pressure. It replaced the old rule on 22 December 2026.

**Why the old one was wrong.** The testers blow on every face that nothing touches,
also inside rooms, and take one number for a whole run. That number was set so that a
tower's total came out right, 0.13 to 0.20. Everything small in the same run, such as
a bridge or a leg, then met only that share of the storm.

**How it works now.** Lines go through the pieces from side to side:

- The pressure q is 3.7 kPa at the top of the cube and a little less lower down.
- The first surface a line meets takes 0.65 q and the last takes 0.65 q, so 1.3 q in
  all. With rock right behind it, a thing takes 0.8 q on the face that shows.
- Shelter counts only over gaps up to 3 m and inside a hollow tower's ring. The
  building next door shelters nothing.
- An open frame never takes more than a solid box of its size.
- A thin thing that hangs clear of a wall, such as a rail or a sign, takes its own
  full 1.3 q, whatever stands behind it.
- Lattice bridges count as solid. The testers take 35%, but the bars, deck and rail
  that are drawn fill 3.1 of 4.2 m, and the far side adds a fifth to that.

Checked by hand, push in MN:

| What                               | By hand   | `wind.py`   |
|------------------------------------|-----------|-------------|
| Block 20 by 30 by 10 m, two ways   | 1.38 2.76 | 1.38 2.76   |
| Bridge, Gauge W at -91, from the   | 0.72      | 0.66, one   |
| side, 42 by 4.2 m                  |           | end covered |
| High bridge west, 67 by 7 m        | 2.11      | 2.08        |
| Drum, 90 m wide, 186 m high        | 67        | 69 with its |
|                                    |           | galleries   |
| Start hall, as a solid box         | under 58  | 40          |

- Depth is not counted as shelter. A street at -190 still gets 73% of the wind on the
  roofs. A deep canyon can hide a street or drive the wind through it, and nobody has
  worked out which, so nothing is taken off.

**Not covered:**

- **Nothing lifts.** The testers have no wind upwards. In this storm a light roof is
  sucked up at 3 to 5 kPa and a tin roof weighs 0.1. Every tin roof, awning and
  timber canopy must be tied down. A concrete slab 0.4 m thick weighs 9.8 and stays.
- Wind that swings a tower sideways, gusts that catch one end of a bridge, wind
  inside rooms, and wind squeezed through the gorge.

`GUST=group` brings the old rule back, and `raw=1` the testers' own. The fast tester
got one new input for this, `gust`. Without it all 66 of its own cases give the same
answer as before, bit for bit.

### What is proved

Only the repaired tester (`tools/collapse`) decides. The fast one is for a first
look. No block may fall at normal load: own weight, full crowds, full typhoon with its
own wind. It must not fall just above that either. Twice the load is a goal, not a gate.

**The old zeros proved less than they seemed to.** They came from the old testers, with
a wind too weak for small things and with posts of rock where there is only air. They
are kept in the last column to show that, and no part is locked on them.

Blocks that fall at normal load, 22 December, 08:20, repaired tester `core.py` 052d8acc, hill
cut to its real shape, full typhoon, big blocks. This tester blows twice by itself, with full
and with empty streets, and adds up all that leaning brings. Only the decks empty: the people
in the houses stay in, until each house says how many it holds (`live`).

| Part, with all it carries     | Blocks | Falls  | Hardest place |
|-------------------------------|-------:|-------:|--------------:|
| Start hall, square, new stair |  3,639 |      0 |          81%  |
| Main tower, stairs, railway   |  5,517 |  **3** | hall on E -130|
| Main tower, hall, spurs       |  8,156 |      0 |          95%  |
| West tower, west road         |  2,689 |      0 |          91%  |
| Drum, east roads              |  5,818 | **25** | bridge S -80  |
| Drum with the New Tower       | 14,296 |      0 |          99%  |
| Stairs up the walls           |  9,167 |      0 |          91%  |
| Street at 0, ridge, station   |    928 |      0 |          99%  |
| Dam and ferry house, no lake  |    646 |      0 |          85%  |
| Cable car stations            |     32 |      0 |               |
| Gauge, great arch, high       |  7,418 | **69** |     over 500% |
| bridges                       |        |        |               |

**The five round towers are being run again**, so their lines above are old. The tester counted
too much joint where walls meet at a corner (mended in 3168421b), and the drawing gave each piece
of a ring the length of its outer edge, so the ring had 4 to 8% too much area and weight, and the
New Tower, 21 m deep, 31%. The test now gets the length at the middle of the wall. Every number
now also says how many feet lift in a gust, how deep the deepest one goes, and whether the tester
came to an end there. **A zero with lifting feet is open**, not proved. `core.py` 3168421b,
drawing d9af537d, full typhoon, big blocks:

| Tower, with all it carries | Blocks | Falls     | Hardest | Feet that lift |
|----------------------------|-------:|----------:|--------:|---------------:|
| Main tower, railway        |  5,505 |    0, open|     81% |             18 |
| Main tower, hall, spurs    |  8,162 |    **45** |       - |             16 |
| Drum, its roads            |  5,836 |         0 |     98% |              0 |
| Drum with the New Tower    | 10,106 |         0 |     98% |              0 |
| West tower, west road      |  2,689 |         0 |     96% |              0 |
| Gauge, arch, high bridges  |  7,437 | **4,089** |       - |        unknown |

**With level rings and `core.py` 30b28315.** From here on a zero must also stand five times
with every weight a thousandth off (`tools/feet/shake.py`). Big blocks, full storm:

| Part                          | Blocks | Falls | Hardest | Shaken |
|-------------------------------|-------:|------:|--------:|--------|
| Main tower with the village   | 12,820 |     0 |     93% | not yet|
| over its mouth, railway,      |        |       |         |        |
| cross streets, start hall,    |        |       |         |        |
| spurs                         |        |       |         |        |
| Supper hall, front door shut  |  1,017 |     0 |     78% | not yet|
| Drum, its roads, gallery free |  6,439 |     0 |     82% | not yet|
| Start hall, square, stair     |  4,047 |     0 |     80% | 5 of 5 |
| house, storm doors, fooktak   |        |       |         |        |
| Street at 0, ridge, station,  |  1,325 |     0 |     82% | 5 of 5 |
| terminus, both road tunnels   |        |       |         |        |
| Gauge, great arch and its     | 10,533 |     0 |     99% | not yet|
| hall, both high bridges       |        |       |         |        |

- **The station's upper storey fell** as soon as the slab `station.upper` was cut finer than the tester does it
  by itself (59 of 93 blocks): `station.upper.beam0` 129%, `station.upper.e` 121%. The beams are 2.2 m high
  and 1.3 wide now, not 1.6 by 0.9, the wall 0.9 m thick, not 0.5, inwards. In the finer cut
  0 of 93 fall, 80%; the whole street with the porters' stair in the usual cut 0 of 1,443, 82%.
- In the main tower's run (22 December, 13:45) four joints gave although nothing fell: the infill on
  the arch of `lantern E-150` (both ends, 200% and 134%), and one of two pins each at
  `cross E.1.seat1` (114%) and `cross W.1.seat1` (107%). None of the village's did. Its hardest is
  `top.b1.head1` with 93%.
- The hardest places besides are a tower wall (`lantern.4.8`) and the seat of spur bridge 72. The 16
  short sills no longer lift.
- **The start hall was at 99% and is at 80% now, with no more concrete.** Every beam was drawn
  from column middle to column middle, so two beams met inside the column and the tester shared
  one face of it between them. Now a beam goes from face to face, as it is built. The landing
  beams of the stair house are 0.95 m high instead of 1.2.
- **The room of the First Station's nave is cut in this ground.** But the tester takes the rock
  round a foundation as firm. It does not compute the rock between a room and a foundation.
- **The spur bridges are in this run**: 39, 72 with its hall, and 130, with their seats.
- **The cross streets carry about 5 MN sideways into the cliff**, because they hold up the
  railway's trestles. Their landing walls are 4.4 m thick now instead of 2.6, their seats
  2.2 m long and 2.8 m high. Tried and dropped: hinges on the trestle (no gain, and a span
  hinged at both ends rolls over), clamping on it (260%), seats let 1.8 m into the landing
  (61 fell).

- For a building that falls the lifting feet aren't known: only the last look was counted, when
  it was already down.
- No gust ended without an answer. The deepest foot goes 3 mm into the rock.
- The feet that lift are the 16 short sills of the main tower's inner floor, and 2 more.
- With the New Tower at its old length, 31% too heavy, the Drum has the same 98%.
- The Gauge starts at the arch E -102 (117%), then the foot at bay 13 (199%), then the seam.
- With the spurs, `spur bridge 72` comes off its seat on the main tower. It is one of the six
  covered spans that have just got a concrete deck.

The Drum's two zeros at 98% in this table were no real ones either, see "The Drum with the New
Tower". An earlier 0 for the Drum is withdrawn. It was put down to a concrete deck on S -80 that no run
had ever weighed: the test dropped the weight of every steel span. Now a run stops if a weight, a
material or a cut in the drawing changes nothing in the test.

**The Gauge stands** since it is poured in level rings; what that took is under "The Gauge".
Many places in the other parts are over 85%, which is the goal. No pin in the skeleton
holds like a clamp any more (the run refuses that), and the leaning load was counted in every
last round.

What was mended for this:

- **Huts on the balconies** are held to the wall behind them by two short steel links under the
  roof, hinged at both ends. Bolted along their height they were torn by the tower's own
  sinking; standing free they fell.
- **Bridges on the Drum are all flat steel spans.** The New Tower presses the Drum down, and an
  arch between it and the rock is squeezed. Bridge E -130 of the main tower is flat too.
- **Halls on bridges** come in lengths under 3 m. At 4 m they bent with the bridge and sheared.
- **Homes inside the towers** are houses of their own now and stand on their floor. Cast to the
  inside walls they were torn when those sank. The Drum's stand on their floor too, since that
  floor has a third beam under it (see "The Drum with the New Tower").
- **Covered flat bridges have a deck of 45 cm of concrete**, inside the paving as drawn. By hand,
  empty, storm from the side, held ends not counted, bearings 0.25 m in from the edge: in bare
  steel all six would tip (0.56 to 0.77 of what is needed, about the edge); with 40 cm they have
  1.50 (E -54) to 1.97, and 45 cm adds a little to that.
- **What the test cannot judge on them:** the bending of a block sits in the seam to the next, so a
  hall wall across a seam got 2.2 times its share. The walls now end at the seams. By hand, on
  E -54, the longest on the Drum, the bridge's own weight would shear them to 79%. On longer spans
  it is more, over 100% if the hall is fixed before the deck is poured: **pour the deck first**.
- **The temple's posts and eaves are timber in the test too.** The word for it got lost on the way
  from the drawing, and they were tested as concrete. Every build now checks for lost words.
- **Brackets under the ring streets** stand on the inside walls alone, clear of the homes.
- **The landing of W -150** ended 0.4 m inside the one beside it and was caught there (188%).
- **What stands in the street at 0 stands in a hole**: railway feet, arch feet, the dam's ends.
- **The pool at -150 in the main tower is gone**: under its grating there are 95 m of air.

Before 07:05 the test was kinder than the drawing in four ways, and the zeros from then are
void:

- The edge beams of the ring streets weighed 11 kN/m3 and not 24.5.
- The body of an arched bridge was a panel 1 m thick. It is now hollow in the design, with
  a wall of half a metre along each side, and is tested like that.
- A house counted as a closed box. Until its open front has a frame it now counts with
  1/1.8 of its strength in concrete and brick, 1/1.6 in timber. That is what drops the
  huts. The temple has six heavy timber posts under its lowest eaves now, and eaves of
  timber and no longer 1.2 m of solid concrete.
- The beams under the west road ended 0.4 m above their legs and hung from the road.

**When is a zero final?** When a tall thing leans, its weight pushes it over further. The tester
can drop that extra load for every building in a round, as soon as one block anywhere is close
to buckling. Every run now prints whether it was counted, and lists what is slender. Over a
growth figure of 0.6 a thing is too slender for a real building.

All zeros here are big blocks, which prove nothing by themselves; see below. The stairs
belong to the stairs helper; the great arch, the railway, the high bridges and the spur
bridges to the bridges helper.

**How much more wind until something falls.** 1.0 is the full typhoon. These are from before
the four changes above and must be run again.

| Part                 | 1.0 big | 1.0 small    | 1.5 big | 2 x load, big |
|----------------------|--------:|-------------:|--------:|--------------:|
| Start hall           |       0 |   **11,693** |      45 |       not run |
|                      |         |    of 11,737 |         |               |
| Main tower alone     |       0 |  0 of 23,755 |       0 |             0 |
| West tower, its road |       0 |      not run |      69 |       not run |
| Drum, east roads     |       0 |      not run | not run |       not run |
| Dam and ferry house  |       0 | 69 of 23,575 |       0 |       not run |

At 1.2 times the wind, big blocks, the west tower loses nothing and the Drum one hut on a
balcony (4 blocks).

**Big blocks are too kind, small ones too strict.** A big block is stiff and hides what
bends inside it. With small ones a sound wall looks weak: the outermost joint breaks
first and the next follows, where in truth the steel yields and the whole width carries.
Measured on a plain tall wall by the lead: it falls at 100% of its hand sum in 6 m
blocks, at 60% in 3 m and at 43% in 1 m. So, until the mended rule is in the tester:

- A 0 in big blocks alone is **not proved**. The run says so.
- Falls in small blocks show **where to look**. Add up the forces over a whole line
  through that piece, level or upright, and compare with what the line can bear.
- A 0 in small blocks counts for a lot, because it passed the harder test.

A small run (`fine=1`) uses 3 m on everything that carries and 4 m in whole buildings. A
block can only shrink. The run prints both counts and stops if a piece became coarser.
Small runs before 22 December, 05:50 set 6 m everywhere and count for nothing.

**A pin turns only if it touches one block on each side.** Over four blocks it is four
pins with a lever between them, 70 to 80% of a clamp, so a frame that must fall stays up.

- The run counts the joints of every pin, in big blocks too, and stops if one lies on
  several blocks and not along its axis. None of the skeleton's own parts has one left;
  the seats of the small arch bridge at the Drum were the last. The main tower has 960
  pins and none of them is false, in big blocks and in small ones.
- A pad stays one block if it reaches out no more than its own depth past the leg. A
  wider pad is cut up and needs a stout plinth of one block under the pin.
- By hand for every pinned pad: the pressure under it, bearing and bursting under the pin.
- A wall held to the rock behind it at several heights has ties and not a hinge. The run
  lists those: 29 landings of bridges and roads. They are held against turning.
- The end of a deck or beam in rock is no such wall. Several blocks deep, it is refused
  like any other. `pincase.py` has 22 small cases with a known answer.

**Slivers.** Where two pieces are cut on lines that do not meet, the joint between them
can be a few centimetres wide and read as the worst spot of all. The run lists joints
under a quarter as wide as their blocks, and names those among the hardest pieces.

A run that is cut off at its round limit now stops without a count.

### One runner for all

`tools/city/teststand.py` turns drawn pieces into what the tester gets, for every lane.
The lanes' own versions are merged into it. A piece asks for its support by a key:

| Key           | What the tester gets                                         |
|---------------|--------------------------------------------------------------|
| `bolts`       | blocks of rock of its own, bolted                            |
| `anchor`      | the whole foot bolted to the rock under it                   |
| `peg`         | a beam let into the cliff, held at the rock face             |
| `pend`        | a steel prop to the cliff, pinned at both ends               |
| `tie`         | a fin pinned to the cliff behind it                          |
| `raw`, `rawj` | other pieces, and their joints, in place of the drawn one    |
| `sail`        | wind on signs and awnings that are only drawn, in kN         |
| `tm`, `cut`   | its material; the size of its blocks                         |

Every rock asked for this way is cut to the real hill like any other. Every run says how
many pieces are **bolted to the rock**, by kind, and how many are **not tested as
drawn**. A 0 for the second sort proves nothing about the drawn thing. Red Door is the
largest: 287 drawn walls, floors and posts are tested as 18 boxes.

The same pieces through each lane's own runner and through this one give the same input,
piece for piece, so also the same count:

| Pieces                               | Own runner | This one   |
|--------------------------------------|-----------:|-----------:|
| Under: `d.terrace*`                  |    0 of 74 |    0 of 74 |
| Under: `d.spam0*,d.spau0*`           | 0 of 1,840 | 0 of 1,840 |
| Under: `d.fos0*,d.fosm0*,d.fosu0*`   | 0 of 2,659 | 0 of 2,659 |
| Under: `d.block*`                    |   0 of 222 |   0 of 222 |
| Upper: `u.E3a2*,u.E3a0*`             |   0 of 628 |   0 of 628 |
| Upper: `u.new*`, without its base,   |  all 8,478 |  all 8,478 |
| so it has to fall                    |            |            |

`why.py` still uses the old wind.

### The start hall and ledge

**What was wrong.** Edge and corner columns were as thick as the middle ones but
carry half the load, so they sank half as far and tore the beams between. The
back columns stood on the hill and did not sink at all. The two struts of the
tongue only grazed the column they stand on.

**What changed, all inside the old outline:**

- **Eight walls carry the storm**, two in each corner of the middle, each cast in one
  piece from the top floor to the rock at -186, 1.2 m thick or more. They stand in
  place of columns, not between them. Every bay keeps a doorway 3.4 m wide and 4.6 m
  high.
- Every column and wall is as thick as its share of the load asks: 3.6 MPa in each. All
  sink alike, about 50 mm. Floors are cast to the sides of what carries them.
- All stand on -186. The back ones are in sleeved shafts in the hill, tied to each
  other by a strut at every floor. Nothing leans on the hill.
- Each has its own concrete pad, 3 m deep.
- The struts of the tongue stand on a corbel on the front wall.
- Beams are 1.8 m wide, 3.0 m under the houses on top and where a beam ties one wall
  to the next.
- Round the columns halfway between two walls the floor has a gap and lies on the beams.

**What failed first, so nobody tries it again.** Before the walls the hall lost 3,540 of
3,543 blocks. Walls fitted between the columns tore along the seam from plain weight,
three times. One version passed in big blocks and fell completely in small ones.

**Sound by hand, not proved by the test.** In big blocks nothing falls. In small ones it
starts in the first row above the doorways of the walls on floors 4 and 5, and the whole
hall follows. That is a peak and not a weak wall: the hardest spot of `prow.4.core0`
climbs from 79 to 99 to 109% as its blocks shrink from 6 to 3 to 1.5 m. Added up over
whole lines, worst of the tester's 13 cases:

| Line                                  | Carries         |  Share of strength |
|---------------------------------------|-----------------|-------------------:|
| `prow.4.core0`, level, through the    | 10.5 MN aside,  |    shear 19%, edge |
| doorways, 26.9 m2                     | 145 MN down     |       pressure 22% |
| `prow.5.core1`, the same, 21.6 m2     | 9.1 and 114 MN  |        21% and 21% |
| each piece between two doorways, bent | 2.5 to 5.0 MN   |     22%, edge 24%, |
| over its own height (hand)            | aside           |       never pulled |
| `prow.4.core0`, upright, over the     | 11.2 MN         | shear 20%, bent 7% |
| doorway, 27.4 m2                      |                 |                    |
| the same by hand, all the weight over | 11.2 + 13.2 MN  |          shear 45% |
| the door on its two edges             |                 |                    |
| `prow.5.core1`, upright, 19.3 m2      | 8.4 MN          | shear 22%, bent 8% |

**No foot can lift.** The storm turns the hall with 6,934 MNm (64.5 MN, 108 m up); its 3,725
MN hold back with 111,579 MNm, 16 times as much. The windward cores keep at least 81% of
their load, the worst column 76%.

No upright line in any of the hall's walls is over 22%. Each doorway needs 6.5 MN of steel
across its top, 4.7 for the weight and 1.8 for the wind: some 19 bars of 32 mm. They lie
inside the wall, which stays one casting. A beam of its own over the door draws the load
to itself and shears (154% in concrete, 98% in steel, both tried). What shows is a red
frame with a gold edge. The tester also tries the crowd on one half only, eight ways.

**A beam end by hand.** A bare frame with a textbook answer, end moment in kNm:

| Frame, height by span, section | Load     | By hand | Tester |
|--------------------------------|----------|--------:|-------:|
| 20 by 20 m, 1.0 m              | weight   |     431 |    450 |
| 20 by 20 m, 1.0 m              | sideways |     9.5 |   10.2 |
| 16 by 24 m, 1.2 m              | weight   |   1,035 |  1,055 |
| 16 by 24 m, 1.2 m              | sideways |    13.8 |   13.4 |

In the hall itself the shear at a beam's end agrees (280 kN by hand, 263 to 303 in the
tester). The bending there does not follow from that formula, because the floor is cast
to the beam along its whole length and takes most of it.

**By hand.** The tester never breaks rock, so these were worked out apart.

| Check                     | Needs               | Has                    |
|---------------------------|---------------------|------------------------|
| Ledge with both struts    | 4,750 kNm, 4.3 MPa  | 5 MPa with 1% bars. It |
| gone, bending at its root |                     | needs about 0.3% bars  |
| Ledge, shear at its root  | 200 kPa             | 2,000 in the tester,   |
|                           |                     | about 800 by the code  |
| Strut, 14 m of steel box  | 550 kN              | buckles at 171,000 kN  |
| Corbel, bending           | 440 kNm, 0.25 MPa   | 5 MPa                  |
| Front column, pushed      | 1,280 kNm with      | 7.8 MPa push of 26.8,  |
| sideways by the struts    | 4,900 kN of load    | 1.1 MPa pull of 5      |
| Rock under a middle pad   | 3.3 MPa             | 5 allowed, 15 breaks   |
| Rock wall of the slot,    | 300 kPa of grip     | about 1,000 in sound   |
| 17 m west of the hall     | (550 with a margin  | granite. Without the   |
|                           | of 1.5)             | hall it needs 180      |

The slot's wall is the weak point: it needs sound rock. Bolt it for the length of
the hall, z 84 to 144.

### The main tower

Alone it lost 492 of 3,630 blocks. Now it loses none, also with twice the load. What was
wrong, in the order it was found:

- **The great vault at -150 lay on the lowest street's brackets.** It is 4 m thick, and
  it brought ten times the weight of the street to them, 136% of what they can take.
  Now it has a lower rim by the wall, and that rim lies on a corbel of its own on every
  inside wall, 12.5 m deep in two steps. The street's edge beam lies on the rim, and the
  brackets at this level are gone.
- **The homes touched their walls only at the front.** A bay widens outwards and a home
  was a plain box, so it hung there like a drawer. A home is now two boxes, and the back
  one is wider. This goes for all four towers.
- **The deeper foundation beside the station hall was drawn up into the ring foundation.**
  It now ends below it, at -192. Big blocks hid this: they gave 0 while smaller ones
  lost 7,467 of 9,178.
- **The ring floor at -198 had no support at its rim** and hung on the columns like the
  cap of a mushroom. Now it lies on a ledge cut in the rock, and on the columns, which
  stand in two lengths. It is cast to neither, because the columns sink 2 cm and the rock
  does not. It is 1.5 m thick, was 2.

The hardest spot is now at 78%, a hut on an outside gallery. By hand: one bay of the vault
and its crowd weigh 7.2 MN, and the tester finds 7.4 MN in the corbels, with a little of
the street in it.

### The village over the main tower's mouth

From the tongue nobody looks down one round hole any more. `top.py` draws, on the tower as it was:

| What                          | Where                                            |
|-------------------------------|--------------------------------------------------|
| Five crooked footbridges      | at -28.4, -39, -54 (two) and -72, 2.4 m wide     |
| Four tin roofs from the edge  | -34.4 to -32.8, 4 m out over the mouth           |
| Five tin roofs over the rim   | -32.6 to -30.6                                   |
| Houses of uneven height       | ten bays of the top street, up to 12.5 m higher  |

- **At least a third of the mouth stays open to the sky**, seen from below: the owner's rule about
  light. The build counts it and stops under 36%. Now it is 73%.
- **Every kink of a bridge stands on three lattice masts** from the ring street below, 1.4 m thick, 2 m at
  the top bridge. They keep to the arcs that the ring stairs leave free. The top bridge ends on
  the wall of the rim: the shop floors only lie on their bearings, and masts on them pulled them off.
- **The roofs are light**, 0.35 kPa, built for 0.75 kPa and not for a crowd (`tin` in `teststand.py`). The
  storm lifts them with about 4 kPa, so they hang on foot plates bolted to the street.
- **What was wrong first:** on pins at both ends the bridges rolled over like a spit; with two props at a
  kink they folded like a chain; and all of it stood 2 m and 4 m off, because the tower's middle
  is at x 2, z 4 and not at 0, 0.
- **Sloping lattice masts are new in the test** (`truss` with `ends3`), with the tester's own figures for
  lattice. One mast of 24 m clamped at its foot: 232 kNm, by hand 222.
- **No way up to the bridge at -28.4 yet.** The other four are level with their ring streets.
- **Pictures:** `shots/skel-top.jpg` by day, `skel-top-dusk.jpg` in the evening, `skel-top-up.jpg` from below.
- **For painting:** two thirds rusty tin and grey tiles, colour only on the awnings.

### The railway

It belongs to the bridges helper. The leaning legs and the track take 591 blocks with
them, most of them the line's own.

**The cross streets brace the railway's trestles.** Whoever takes out or moves cross W,
cross E, low W or low E takes the brace away from line.W1 and line.E1, and both trestles
fall in the storm: 132 blocks (city f37db57e, `core.py` 30b28315). All four were taken out
together, so which one does the work is not known. Any test of the railway needs these four
streets and their landings with it.

**How it stands (2614828a).** Each end of the line is cast to a concrete block, 7 x 2.5 x 9 m,
let into the rock and bolted with 24 bars of 32 mm, 3 m deep: there the rock takes the wind
that blows along the track. By hand: 4.35 MN with a margin of 1.4 needs 23 bars of 270 kN.
On top of each pair of legs every span has one hinge shoe and one short post, hinged at both
ends, which slides along the track and holds the span down.

| What was tried, one storm each               | Fell       | Hardest |
|----------------------------------------------|-----------:|--------:|
| Line, main tower, all four streets (1)       | 0 of 6,078 |     81% |
| Line and main tower, without the streets (1) | 0 of 5,740 |     82% |
| West half with its streets, big blocks (2)   | 0 of 222   |     63% |
| The same, small blocks (2)                   | 0 of 892   |     93% |
| East half with its streets, big blocks (2)   | 0 of 200   |  to 60% |
| The same, small blocks (2)                   | 0 of 682   |    100% |

1. Before the raft under W1. 2. A solid block stands in for the main tower.

"Hardest" is read after the last round, so joints that had given by then are not in it. In
big blocks one of two joints at the far seat of the cross street gives: 105% in the west,
110% in the east. In small blocks 13 joints give in each half. One is a whole connection,
line.W2.leg1.1 to line.W2.beam-36, at 201%: to be mended. In big blocks it has 44%. cross E.0
and cross E.1 stand right at the limit.

**Mended on 22 December: legs, crosspieces, street shoes.** The table above is older than this.

- The legs W1 to W3 and E1 to E3 are cast in lengths that end at the middle of every beam
  between them. So each beam lies on the length below, and the next is cast on top of it.
  A beam that met a length halfway up was held by one side face only: line.W1.beam-44 and
  line.E1.beam-44 sheared there in 3 m blocks (192% and 177%) and took cross W, cross E and
  low E with them. The crosspiece line.W2.beam-36 gave for the same reason (202%).
- The beams under the four streets are 3.6 m wide and 0.5 m lower. Under the end of each span
  stand a hinge shoe and a short post, as under the track. Each post stands on a plate of its
  own, bolted to the beam: right on the beam it could not tilt and sheared off (153%).
- The landing block at the far end stays whole in big blocks. Cut in two, one half gave.
- The track's hinge shoes end short of the span's middle line. They reached 0.2 m past it, and
  that strip took two to four times what it bears.
- The track lies on shoes at the main tower's rim too (line.shoeW0, line.shoeE0). Flat on
  line.rimW.beam22 and line.rimE.beam22 its spans tore off (424% and 367%). Held there, the
  track gives W2, W3, E2 and E3 more of the wind along it, so their hinges are 2.05 m long.
  The air check's run with these shoes: 0 of 11,089 fell at 3 m cuts, 0 of 11,291 with the
  cuts moved, no joint gave, 92% at most at rail.1 on line.shoeW3.1.-1. Posts without hinges there
  let the whole of W1 sway: tried and dropped.

| One storm each, with the streets               | Fell, before | Fell, now   |
|------------------------------------------------|-------------:|------------:|
| Real main tower, 3 m cuts                      | 347 of 11,031| 0 of 11,081 |
| Real main tower, 3 m cuts moved by half        | 531 of 11,234| 0 of 11,283 |
| Halves, tower as a solid block, big blocks     |            - | 0 of 432    |
| The same, small blocks                         |   0 of 1,565 | 49 of 1,573 |

The first two are the air check's own run with its borrowed wind, made just before the hinge
shoes were shortened by up to 0.25 m; the halves have been run since. The last line is open:
in small blocks three of the four outer spans still fall, for a strip at the edge of the
hinge under their askew end takes 309%. Over its whole length the hinge takes 81%.

Not run yet: the whole line in small blocks, empty, every second span full, double load.

**W1 stands on a raft.** Its leg at the cliff's corner presses 140 MN, 162 in the storm, and
the rock drops 54 m beside it. One raft lies under both legs, 24.3 x 13.5 m and 7.1 m thick,
wholly below the ground (y -194 to -186.9). In the face below it are 50 strand anchors, 2 MN
and 30 m each; only the heads show. By the slice sum (below, high bridges) the rock must hold
together at 0.28 MPa: 0.65 without the anchors, 0.91 with the old foot. The raft bends, so
the leg's own third of it still takes the whole 162 MN: the sum uses that, not an even spread.

**Still at an edge:** line.W2.foot-1 asks 0.44 MPa and hangs a little over air. With both its
legs 2 m further west it would be 0.38 and wholly on rock, but then the crosspiece above
breaks at both ends in small blocks and 3 blocks fall. line.E2.foot-1 asks 0.41.

### What the drawing weighs

- **Walls of the round towers.** Each piece is drawn as long as its outer edge, so that no
  gap shows. Neighbours then overlap in a wedge at every corner. The test takes the length
  at the middle of the wall: 0.94 (Gauge) to 0.95 (Drum, west tower) of what is drawn. No
  opening is behind this, and no weight is missing.
- **Roofs of the bridge halls**: 0.25 m of timber, 6 kN per m3, drawn and tested alike.
- **Steel handrails of the stairs** are drawn as open bars. They weigh 0.11 to 0.13 kN per
  metre. Some stairs have a solid concrete side instead: 2.3 to 2.7 kN per metre.

### The west and the east gate

Two road tunnels lead from the street at 0 to the edges of the city (`missionrooms.py`).
Until 22 December they were painted stones at z -14. There the hill begins 20 m further
back, and in the east a wall stair stood in front. For one day the west gate stood at z -29,
in the middle of Carp's houses: its place had been checked against an older upper city.

| Gate | Tunnel, x    |   z | Road in front from |
|------|--------------|----:|-------------------:|
| West | -250 to -243 | 179 |           x -227.4 |
| East | 231 to 250   | 130 |            x 220.5 |

Inside 10 m wide and 9 m high: floor 0.6 m, walls 1 m on strip feet of their own, roof
2.6 m. A red gate stands at the mouth, and a red frame at the edge of the city. The walker
reaches both edges.

### Rooms in the rock: what lies on their roofs

**The rule.** The rock above presses on the roof in full, ten metres of it at most (260 kPa).
What lies higher carries itself like an arch. Only a room under 8 m wide may stand without a
roof, in sound rock. **Until 22 December most roofs here carried only themselves.** With the
rock on them the terminus and the tunnels fell, and had to be drawn anew.

| Room                     | Rock above | On the roof | Hardest   |
|--------------------------|-----------:|-------------|----------:|
| Supper hall, 25 m wide   |       11 m | 466 kPa (1) |     78% |
| Terminus, 22 m wide      |       14 m | 260 kPa     |     64% |
| Way to the terminus, 7 m |     0-19 m | 260 kPa     |     82% |
| Track tunnel, 6.8 m      |       18 m | none needed |       - |
| Railway tunnels, 7.6 m   |   36-115 m | none needed |       - |
| Road tunnels, 10 m       |    to 72 m | 260 kPa     | under 60% |
| Front door, 5 m          |    4-46 m  | none needed |       - |
| Round hall and its shaft |       none | open above  |       - |
| Nave (under city)        |   13-17 m  | not yet (2) |       - |

1. 11 m of rock and 180 kPa of what stands on it.
2. Its roof carries only itself in the test so far. The under city's helper has the list of
   his six rooms that need a roof or a narrower cut.

- **The road tunnels** first fell: 36 of 44. A roof of 1.6 m and a floor that carried the
  walls sheared. Now the roof is 2.6 m and each wall has a strip foot 2 m wide.
- **The terminus** first fell: 224 of 269. Now its roof is 3.6 m thick with a rib every
  4.6 m, 2.8 m deep, on iron posts 1.2 m square. Shear bars lie in the platforms round them.

**What stands above a room (by hand).** From the edge of each foot its load goes out at 45
degrees, down through the rock. If a room lies inside that wedge, its roof must carry the share
that lands on it. Outside, 5 m of rock between room and foot are enough. The tester does not
compute this rock, it takes it as firm.

- **The main tower's feet go down to -246 all the way round**, the floor of the round hall.
  Before, only the six beside the nave did, and the others pressed on rock right beside a hall
  43 m high. The ledge at -202 goes down with them.
- **The Gauge's feet beside the nave** and the landing walls within 17 m of a hall go down to
  -246 too.
- **What is left lands on the roofs**: on the supper hall 109 kPa on average and 175 at most,
  so its roof is drawn for 180.

### The supper hall of the First Station

Missions M12 and M13: behind the wooden wall nine thousand people sit at supper, and the front
door leads out behind the great fall (`supper()` in `missionrooms.py`).

- **Where:** x -80 to -55, z -45 to 8, floor at -242.8, roof at -203. The nave turns west
  here, so that 5 m of rock stay beside the main tower's feet.
- **Stands on:** two rows of piers 3.6 m square, at x -73.4 and -61.6, walls of 1.2 m all
  round, a roof of 6 m.
- **The far wall** stands straight ahead of the wooden doors, x -55 to -36, z -46.2. There
  the telephone hangs.
- **The front door** stays shut until M13. Wide steps go up to a landing at -240, z 4.8 to 6, then
  seventeen more to a flat threshold at -237.1, z 10.8 to 12, over the river's highest water. One
  leaf, `supper.frontdoor`, 5 m wide and 2.7 m high, is a piece of its own that the game can
  open. From the river it looks like a rusted sluice plate. Behind it the two bronze leaves stand open.
- **The under city** adds tables, shops, lamps, side streets and the wheels' hall in front.
- **Room for about 1,500 people** sitting on this floor. The rest need galleries or side
  streets.

### The towers, the roads and the small bridges

**What was wrong, and what changed:**

- **Bridges ended on nothing, or were stuck to a swaying tower.** Each end now lies
  on a concrete seat cast into the wall below the door. The far end is held, the
  end at the tower is free to slide.
- **The walkway of an arch bridge** only lay on the arch, and wind tipped it. It is
  now cast to the arch.
- **The legs of the west road** stood half off the west tower's wall. They now stand
  along the wall, askew under the road, and the road is one length of steel.
- **Floors inside the towers** were tied end to end. Each now lies on two beams.
- **The inside walls did not stand on each other.** In all four towers each one
  stopped 0.8 m below the next, 821 gaps in all. The street slab once filled that
  gap, but the streets are now separate lengths. So the outer wall carried every
  inside wall by its edge. They now run through, and stop only at the rim. This
  took the Gauge from 84 fallen small blocks to none.
- **The beam under the Gauge's room floors** was cast to both the outer wall and the
  inside walls, and sheared as they settled. It is now cast to the outer wall only.
- **The Gauge's two street doors** carry the whole tower on their lintels. Each has
  a gateway in front, 2.6 m deep and 15 m high, with the same opening.
- **The end of the Gauge's spiral street** had no bracket. It has one.

- **The west road was held fast at both cliffs.** It is 148 m of steel in one length and
  grows and shrinks by some 15 cm in a year. It is now held at the start's side and slides
  at the west wall. The seats there are 4.4 m deep and 3 m out, the walls under both
  landings 4.4 m thick, and each road end lies on a steel bearing at the tower's rim.
- **The Drum's bridges at -80 and -147 were arches** between a tower that sways and rock
  that does not. The gap opens and the arch has nothing to push against. They are flat steel
  spans now, 2.8 m deep, and keep their timber halls.
- **The south-east road's landing stood in the corner of the hall** on every floor. It has
  moved south, between the landings of the Drum's bridges at -80 and -124.
- **Huts on the balconies** rubbed on the floor below and on each other. They have gaps.

**Heat.** Steel grows about 1 mm per metre over a year. Every bridge over 40 m from a tower
to a wall is held at the rock and slides at the tower: main tower W -150, W -110 and E -72,
Gauge W -136, W -91, W -44 and E -35, west tower S -130 and S -86.

**Rock anchors.** A tall landing pier hangs from the cliff, so its top is pulled off
by 11,400 to 13,200 kN. Plain rock bolts give way at about 10,000. The top length of
each pier now has strand anchors: 8 of 1,650 kN each, 12 m into the rock. The
tester lets that patch, 8.2 by 2.6 m, pull 21,000 kN before it breaks. **It does not
check the anchors or the rock behind them.** That is a hand sum only.

### Why the towers are poured in level rings

It began with the Gauge. Its streets climb in a spiral, 0.96 m from one bay to the next. At
first each wall had its joints at its own street, so neighbours' joints lay 0.96 m apart. In the test those
short strips tore, at up to 662%, and nearly the whole tower fell.

**Most of that was not true.** The tester moves every block as one stiff piece. When the
middles of two neighbouring blocks lie at different heights, the tower's shortening under
its own load shows up as sliding between them. A small case shows it: two equal concrete
walls side by side, 184 m high, with the same load. Both shorten alike, so nothing slides
and 0% is right.

| Joints every | Second wall's joints | The tester says |
|-------------:|----------------------|----------------:|
|         23 m | level                |              0% |
|         23 m | 0.96 m higher        |            311% |
|         23 m | 5 m higher           |            224% |
|         23 m | 11.5 m higher        |            148% |
|        7.7 m | level                |              0% |
|        7.7 m | 3.8 m higher         |             77% |

So the walls are now poured in level rings, 7.7 m high, all round the tower, as one would
build it. Only the streets climb. Only at the 11 street doors does a joint lie at the
street. No joint is left open, no load is smaller and the outline is the same.

The other towers had the same fault, smaller: a wall's joints lay at 26 m steps, the inside
walls' at others. `RINGS` in `kit.py` names the towers that are poured in level rings by now: the
main tower, the Drum and the Gauge.
One is added when it has passed its test, and the others keep their old joints until then.

Tried before and dropped, all at normal load in a storm: an open joint at the top step of
each wall (4,387 of 4,809 fell: the narrow cap carried the whole tower above it), and
joints set like bricks in a bond (4,217 of 4,262).

### The Gauge

It fell with 4,089 of 7,437 blocks, and level rings alone did not cure it. The tube of outer and
inside walls stood by itself all along (0 of 2,043). What hangs on it brought it down:

- **Brackets across a joint.** Three brackets, one above the other, carry each length of the
  spiral street and of the outside galleries. The street climbs and the joints are level, so in
  some bays a joint runs behind the stack. There the stack, and not the wall, carried the tower's
  weight past the joint (142%). Each stack now hangs on one ring only, with a soft strip
  against the other.
- **Galleries on a seam.** Two galleries shared one bracket right on the seam between two bays,
  and tied the bays together. Each has two brackets of its own now, inside its own bay.
- **Walls round the bridge doors** are 0.7 m thicker, outwards, below 0. The bridges start at the
  new face: in the first drawing the thicker wall had swallowed part of their seats (226%).
- **The two gateways.** The inside walls beside them are up to 1.3 m thicker below the first
  street, and 0.6 m in the ring above it. The two bays of the street over the lower gateway,
  1.0 and 1.1, have no homes and stay open.
- **Beams under the street** end 16 cm inside the walls. They are cut square and the walls run
  askew to them; 5 cm in, only part of the end touched.
- **Homes under the ledge.** A home touched the beam above it by 7 cm. Nothing fell because of it,
  but in one gust the tester could not decide whether they touch, and gave no verdict. Homes
  now end 13 cm below that beam.

For the test each wall over a doorway is cut into four along its span: in one block it is too
stiff for what stands on it.

### The dam

Its two ends stand on high rock beside columns 124 m taller. The tall ones settle
and the short ones cannot, so the solid joint between them sheared. There is now a
contraction joint at each end, as in real dams: the sides press on each other and
settle apart.

**The lake is not in the test.** The testers have no water load. By hand, for a lake
at -4 and an arch of 170 m radius that bulges towards the water:

| Check                        | Needs          | Has                      |
|------------------------------|----------------|--------------------------|
| Arch at the foot, 26 m thick | 12.6 MPa       | breaks at 26.8           |
| Arch at -93, 17 m thick      | 9.2 MPa        | breaks at 26.8           |
| Rock behind the end blocks   | 4.6 MPa        | 5 allowed, 15 breaks     |

This takes the arch as carrying all the water, which is the hard case. The rock at
the ends would be over what is allowed, so each end now has a block of concrete
**inside the hill**: up to 66 m wide and 32 m long at the foot, 11 by 6 m at the top.
It spreads the push until the rock carries 4.6 MPa. Low down it starts
to widen 8 m inside the hill. Every block was checked against the ground and is
covered by rock. Nothing shows in the gorge.

### The Drum with the New Tower

**What was wrong:**

- The Drum's inside walls stopped 0.8 m below the ring the New Tower stands on. The
  outer wall and some brackets glued to the inside walls carried it all. The walls
  now reach the ring.
- `tools/city` had an old copy of the New Tower, on thinner feet. With the upper
  city's own one, which has walls 21 m deep under every joint, the loss was 21
  blocks and not 9,893. **The copy must be replaced when the halves are joined.**
- The belt of beams at -166 crossed a joint in the inside walls and sheared on a
  strip 0.43 m high. It is now at -166.5.
- The brackets under the ring are deeper (to -22) and wider (2.8 m).
- **The homes had no seat.** The Drum's rooms are 11 m deep, and their floor lay on two beams
  only, so it sagged. The homes were cast to the inside walls instead and hung there by their
  sides, up to 210% of what the joint holds. Those joints broke in turn until all was just below
  100%, and that read as "0 fall, 98%". **It was no real zero.** Now a third beam (`.mid`) runs
  under the room floor, where the front home ends and the back one begins, and the homes stand
  on the floor.
- **The room floor is two lengths** with a joint on the middle beam, each on its own two
  bearings and hinged on the middle one. In one length over three beams it bent over the
  middle one (142%).
- The street's edge beam (`.lip`) is cast to its own bracket and hinged on the next one. Held
  fast on both, it bent when they sank by different amounts.
- The narrow beam at the outer wall (`.ledge`) is 2.0 m wide in the Drum, 1.3 m elsewhere.
- The Drum's walls are poured in level rings now, like the main tower's.
- Tested so (`core.py` 30b28315, full typhoon, big blocks, each shaken five times): the Drum
  with its roads 0 of 6,477, hardest 82%; with the New Tower 0 of 10,747, hardest 85%, one round.
- The bridge at -28 was a stone arch. The Drum sinks 50 mm there and the cliff 2, and
  an arch cannot follow. It is now a flat steel span that slides at the Drum.

By hand, before the test:

| Check                         | Needs            | Has                  |
|-------------------------------|------------------|----------------------|
| New Tower: steel 2,660, ring  | 3,600 MN         |                      |
| beam 660, foot walls 280      |                  |                      |
| Drum's walls just below it    | 2.7 MPa          | breaks at 26.8       |
| Drum's walls at -185, with    | 6.4 MPa          | breaks at 26.8       |
| the Drum's own weight         |                  |                      |
| Wind tipping both, at -185    | 0.6 MPa more, so | breaks at 26.8       |
|                               | nothing lifts    |                      |

The tower stays where it was, 215 m high, with the street at 0 through its foot. The
test uses its bones: feet, ring beam and steel slices, with no dressing. To run it:
`quick.py 'drum*,land.drum*,road SE,road E,land.road SE,land.road E,u.new*'` with
`city=newtower`.

### The high bridges, and how a span lies on a tower

**A tower gives.** With a solid block in place of the Gauge the high bridges stood below 60%.
On the real Gauge their outer shoes went to 245 and 213%: the bracket tilts a little, the end
of the span tilts with it, and a wide flat bearing resists that. So a span on a tower:

- lies on two short steel pads on the bracket, not on its whole depth;
- is held sideways by a steel stop on each side. Where its far end sways along the span too,
  as on the great arch, stops hold that back with 8 MN: there one bar across, hinged at both
  ends, holds it sideways only;
- has at its other end one hinge shoe and one short post hinged at both ends, which slides
  freely and holds the span down when the tower leans.

`tower_end()` in `city/bridges.py` draws the tower's side. Never judge a span on a tower by a
stand-in block alone.

| High bridges, 796301fd                       | Fell       | Hardest |
|----------------------------------------------|-----------:|--------:|
| On the real Gauge (1)                        | 0 of 5,945 |     99% |
| Solid block for the Gauge, big blocks        | 0 of 126   |     85% |
| The same, small blocks                       | 0 of 404   |     97% |
| The same, big, spans' cuts moved by a half   | 0 of 130   |     83% |

1. The hardest piece is the Gauge's own; nothing of the bridges is in the first five.

With the solid block, one shoe gives in the first round in big blocks: high.W.shoe1.-1, at
104%. The 85% was read after that. In small blocks nothing gives.

**The bridge from the great arch to the Gauge (b9d712b2)** lies on the Gauge in the same way,
with the hinged bar across. A steel block 0.7 m high hangs under its girder over the shoes. The
hall on it stands on small feet, two to a length of wall, 0.3 x 0.3 x 0.6 m, so that it doesn't
bend with the girder. With the Gauge, the high bridges and the arch: 0 of 10,614. How it is
cut matters: in blocks of 5.6 to 6 m, 6 of 8 placings of the cuts let something fall. In 3 m
or finer none of 12 did, 67 to 96%. **So for spans on short feet the bar is 3 m or finer,
wherever the cuts fall**, and a fall in coarser blocks counts until a finer run shows otherwise.

**The rock under a foot near a cliff.** The tester takes rock as firm, so this is by hand: a
flat crack from the foot's back edge down to the face, at any angle, friction of 45 degrees,
and what the rock must hold together for a safety of 1.5. The feet of the high bridges press
41 and 36 MN and ask 0.13 to 0.35 MPa. Up to 0.5 counts as sound granite; that figure is
taken, not measured. A crack that already runs right through is not covered.

**Rock anchors at the great arch.** The arch's foot 1.1 has one corner at the
cliff's edge. On the drawn hill, in every wind, with the arch's thrust, the rock must hold
together at 0.46 MPa. With 78 strand anchors, 2 MN and 30 m each, in the face below it: 0.29. **Open:** if a crack
already runs right through, friction and anchors reach only about 0.7 of what is needed. Full
cover would take some 200 anchors, or a foot further back.

### The great arch's deck and posts

**The deck** is a steel plate, 0.7 m, on two box girders 2.1 m deep that run over the posts,
with a cross beam every 4.6 m between them. All of it weighs what steel weighs in the test,
279 kN on each metre. Before 22 December it was drawn as a solid slab of 2.8 m and given half
the weight by hand: its zero was too kind.

**The posts.** The deck used to be one long girder that carried the side wind for all of
them. With any one length of deck gone, 430 to 3,257 blocks of about 3,350 fell. Now:

- Each pair of posts over 18 m tall is braced across, in a zigzag from foot to street.
- At both ends two pairs (x -156 and -137, 139 and 160) are braced along the street too:
  a tower on four legs that stands without the rest.
- The outer posts stand on steel shoes on concrete rafts, 9 x 6 m and as long as the pair is
  wide, 1 m under the ground. The southern post at x 117.5 stands on the arch's east foot.

Tested alone with the houses, gates, stalls and studio on its street, in the storm from four
sides, streets full and empty (`core.py` 30b28315, drawing d6a7da11). Verdict True each time.

| What was tried                         | Fell       | Hardest |
|----------------------------------------|-----------:|--------:|
| As drawn, big blocks                   | 0 of 4,939 |     75% |
| As drawn, small blocks                 | 0 of 8,349 |     86% |
| Any one of the 15 deck lengths out     | 0 (1)      |     93% |
| Lengths 2, 6 and 13 out, small blocks  | 0          |    100% |
| 1,000 kN more on any one length        | 0          |     75% |
| Every weight a thousandth off, 5 times | 0          |     73% |
| All loads times 1.5                    | 0          |     99% |
| All loads times 2                      | 4,874      |    124% |

1. Length 15 takes along the small landing and its two brackets, which hang on it, and one
   house's joint there reaches 122%.

**Its limit** is a little over 1.5 times all loads. The first joint to go is the west foot's
steel sole under the shoe, punched through.

A slanting member is never tested thicker than 2.4 m (`teststand.py`), so none is drawn
thicker.

By hand, storm, worst crowd: push sideways on a raft over the weight on it 0.36 at most
(0.45 allowed); least weight on a raft 26 MN, on the single one 18 MN. The push lands up to
12.5 m off the middle of a raft whose edge is 13.5 m off: in the hardest gust it presses on
one end only, about 18 m2 with 2 MPa of the 5 allowed, and lies down again after it.

### The great arch's feet

Tested with the 46 houses, the gates, the stalls and the studio on its street. They raise
the side wind on the arch from 50 to 81 MN. With the feet it had before, the storm took
nearly all the weight off the windward ones, and they slid.

At each end the two blocks under the ribs are now one: a **tie** of concrete with steel
bars, as high as the blocks (12 m) and 15 to 16 m long, cast between them in the rock.
The wind lifts one rib and presses the other down, and in one block the two hold each
other. The ribs are 4.6 m wide across the street (3.6 before), their diagonals 2.2 m
(1.7 before), the four lowest at each end 2.4 m. From the front the outline is the same. No house was cut.

Under each shoe lies a **sole** of steel, 3 m high, over the whole top of its block. The
thrust comes in 22 degrees off upright and pushes 119 MN sideways. Straight from the shoe
into the concrete that was 2.1 MPa of shear on 57 m2, and in small blocks the foot broke.
Through the sole it spreads over 255 m2.

The pit round each foot is filled with mass concrete as strong as the rock (5 MPa).
Kept free for the ties, in the rock: x -137.7 to -116.5, y -89 to -77, z -69.2 to -52.8,
and x 102 to 124.9, y -77 to -65, z -68.7 to -53.3.

The feet were tested with eight crowds: everyone, nobody, either half of the length, either
side, only the middle, only the ends. In all eight 0 blocks fell, big and small, with the old
deck. The new one weighs the same, and was tested with everyone, nobody and either half. The
windward rim of the blocks lifts off the rock in a full storm and closes again. This is the
arch alone with its houses, not yet in the whole city.

The press on the rock is worked out for a stiff block that can push but not pull, off its
middle both ways, streets empty. In the worst gust 68 to 73% of a whole end stays on the
rock (the windward foot by itself lets go over up to 91%). The south-east corner of the
east end hangs over the cliff's edge: there the sum leaves out all rock less than 3 m from
the edge. The test itself shows up to 9 MPa on spots of 0.3 m2 there, because it draws
less rock under that corner than there is.

| Check                          | Needs         | Has              |
|--------------------------------|---------------|------------------|
| Sliding, both blocks and tie   | 0.18          | 0.45 allowed     |
| Least weight on one end        | above 0       | 510 MN           |
| Rock, hardest spot, west end   | 1.9 MPa       | 5 allowed        |
| Rock, hardest spot, east end   | 2.7 MPa       | 5 allowed        |
| the same at 1.2 times the wind | 4.2 MPa       | 5 allowed        |
| Block, shear right through     | 0.7 MPa       | 2.0 with bars    |
| Tie, bending where it is cast  | 0.9 MPa       | 5.0 with bars    |
| Tie, shear there               | 0.14 MPa      | 2.0 with bars    |
| Tie alone against the whole    | 3.6 MPa       | 5.0 with bars    |
| lift of one rib (69 MN)        |               | (0.21% steel)    |

### The stairs

Drawn by the stairs helper in `tools/city/stairs.py`, called from `finish()` in
`skeleton.py`. The old stacks of the skeleton are taken out. `STAIRS=0` leaves the new ones out.

### What the storeys under the start square are for

This is **not from the mission files**. The coordinator agreed to it on 22 December. The
rooms are not drawn yet, only the floors, the arches and the stair house.

| Floor | What is there                                              |
|------:|------------------------------------------------------------|
|   -54 | ice cellar and fish store of the Night Market              |
|   -72 | porters' hall at the spur bridge: barrows, lost loads      |
|   -90 | sign painters and neon benders: the square's signs         |
|  -110 | homes of the stallholders, one lane with washing           |
|  -130 | cookhouse and canteen at the lower bridge                  |
|  -150 | laundry and bath house, steam between the piers            |
|  -168 | boatmen's store and the block's cistern, near the river    |

### Changes the halves must know

- **The main tower's mouth has a village over it** (22 December, `top.py`): five footbridges, nine tin
  roofs, uneven houses. Keep other things out of the mouth above -90. New names start with `top.`.
- **The Drum's outer gallery at -54, bays 29 and 30**, is empty now, about 20 x 4.7 m: mission 6 ends there.
  From its end one steps over `drum.out5.31.30.step` to the covered bridge `drum E-54`, in front of
  the hall. That is the way in and the way out where two guards can stand.
- **Painted people stand at least 0.6 m from an edge**, wherever the kit knows it. On galleries less
  than 3.6 m deep they stood in the air.
- **A wall with a door that `bx()` draws has its length as its first side**, turned by 90 degrees if need be:
  the game cuts the door along it. Three walls of the First Station's street house changed so.
- **The supper hall's front door** is shut and has a higher threshold, at -237.1, see there.
- **The stair house under the start square** now goes all the way down, from the square to the
  valley floor at -186 (`startstair.py`): x 11 to 21, z 82.8 to 94. On each storey it meets
  the doorway in the hall's wall at x 11, z 87.3 to 90.7.
- **The main tower's walls are poured in level rings**, all joints at the same heights right
  round, and so are the Drum's (the other two follow, one by one). The names have changed:
  `lantern.<storey>.<bay>` is the last piece below the next street, those under it are
  `.low0`, `.low1` and so on. Where a bridge lands, a joint lies at street height. The same
  for `drum.<storey>.<bay>`.
- **The Drum's room floors have a third beam** under them, 2.0 m wide and 4.0 m deep, in the
  middle of the rooms' depth. The homes below already end under it, no headroom is lost.
- **The landings of cross W, cross E, low W and low E** are 4.4 m thick instead of 2.6.
- **The west and the east gate** are road tunnels now, elsewhere than before: see above.
- **The supper hall** is new: dig nothing at x -80 to -55, z -45 to 12, y -246 to -197.
- **The supper hall has a second way out** (M12): the warm wall, x -59.2 to -56.8, from the floor
  at -242.8 up to -240.2, through the south wall at z 6.8 to 8.0. The stair behind it is the
  under city's. The trench between the hall and the station's quay (z -46.2 to -45) has a floor.
- **Two landing places without walls or roof** on the Drum's covered bridges, for M4: on E -54
  round (179.4, 134), 9.5 m long, and on E -147 round (175, 145.4), 9.2 m long. A low rail stands
  at each end of the gap, none in the middle 5.7 and 4.6 m.
- **The gate tunnels** are cut free from 8 m before the mouth: the cliff stood in the west gate.
- **The shops in the start block** are 0.4 m smaller each way, so 0.9 m stays free beside a stair.
- **The terminus** reaches up to -10.9 now, not -13.8, and 0.3 m further out on each side. Its
  ribs hang at 6.7 m over the platform.
- **The main tower's feet** go down to -246 all round, 38 to 52 m from its middle.
- **The station has a hall and a platform.** Hall floor at 1.4, five real steps in front of it,
  platform at 29.1, its edge 1.95 m from the middle of the track (z 1.25), a back door on
  both, at x 197, z 11.9.
- **The terminus in the rock** (`missionrooms.py`): x -16 to 8, z 134 to 250, y -25.6 to
  -13.8. The way in joins the market's upper hall at -24. Dig nothing else there.
- **The storm doors** stand open on both sides of the stair at the start square, 3.8 m high.
- **The station is one red gatehouse** on rock behind the street, and the train runs in
  through its upper part. x 190.3 to 196.8, z -10.2 to 18.8, 42 m high, its tower 49 m.
  Kept free: x 182 to 197.2, z -10.6 to 19.2, y 0 to 50. The two halls are gone.
- **A stair leads from the main tower's top ring up to the start** (`startstair.py`): over
  the bridge at -39 into the hall, through the doorway at x 11, then 12 flights in the
  open front bay, x 11 to 21, z 82.8 to 94, out on the square 20 m east of the start.
  Kept free from -39 to 3. Steps of 17 cm, 2.9 m wide, every flight level with its floor.
- **Halls on covered bridges are open at both ends**: two latticed walls and a roof, in
  lengths of 4 m, named `.hall.l0`, `.r0`, `.roof0`. The one solid `.hall` is gone.
- **The road from the start to the Drum** runs along z 143.6 and no longer z 132.8, from x 49
  to 74. Its landing stands at (42, 148), 4.4 m thick, from -186 to 0, under a street 8 m
  wide and 17 m long that ends on the hill beside the square.
- **Two bridges of the Drum are flat**: E -147 and S -80, 2.8 m deep. Room below them grows.
- **The seats of the west road** reach 3 m out and down to -9.4 at both landings.
- **The ferry house stands on the dam**, on the lake side, x -8 to 5, z -243 to -237. The
  road has 4 m beside it on the valley side.
- **Under the main tower's vault** there is a corbel on every inside wall, down to -168,
  reaching 4.5 m inwards. The brackets that hung there are gone.
- **The floor at -198 under the main tower** has its underside at -199.5 and lies on a
  ledge in the rock down to -202.5, between 32 and 35.5 m from the tower's middle.
- **Homes in the towers** come in two pieces, `.homes` in front and `.homes2` behind.
- **Freeze:** a change to anything in this file goes through its owner, who writes it here.

- **Two stair stacks have moved along the wall**, and the space kept for them:
  the west bowl stair from 75 to 150 by 3.25 m to the north, and the east gorge
  stair from 145 to 205 by 3.25 m to the north.
- **Rooms behind the stairs are 0.6 m less deep**, and in the lowest stack of the
  gorge and arm stairs the street narrows to about 3.5 m between posts.

- **Under the Drum's ring** the 32 brackets now reach down to -22 at the walls and
  are 2.8 m wide. The street at -28 keeps its height below them.
- **The bridge from the Drum to the spur at -28** is a flat steel span, 2.8 m deep.
- **Concrete blocks in the hill at both ends of the dam**, x 75 to 124 and -136 to
  -87, z -235 to -171, from -186 to 0. Dig nothing there.

- **The Gauge's wall is 0.7 m thicker round its six bridge doors** below 0, on the outside, from
  7 m below the door to the ring above its head. The bridges are 0.7 m shorter. Streets and
  landings stay where they are. The six doors are 4.4 m wide instead of 5.2.
- **Hang nothing on the Gauge's ring beams**, least of all on `gauge.12.1.tie` under the last turn
  of the street at 83 (99% used), nor on the wall over the south gateway, `gauge.0.1` (95%). No
  signs, tanks, stairs or bridges there. Both are to get a tenth more in a later test.
- **No homes in bays 0 and 1 of the Gauge's first street**, at -171 and -170: open, with lamps.
- **Outside galleries of the Gauge** are 0.7 m thick, 0.9 m beside a bridge door, instead of 0.5,
  with two brackets each. Their floors stay where they are.
- **Gateways at the foot of the Gauge**, bays 1 and 13: keep 2.6 m clear in front of
  the wall there, 7.6 m wide and 15 m high. The way through is as before.
- **Seats under every small bridge**, at both ends: up to 2.8 m deep below the
  bridge, 1.4 m out from the wall and as wide as the bridge.
- **The bridge from the great arch to the Gauge** is a flat steel span, 2.8 m deep,
  and no longer a stone arch. It leaves more room below.
- **The legs under the west road** at the west tower have moved up to 4 m. They stay
  under the road.

- **The hall's open court is clear.** The column in its middle, at x 1, z 114, is
  gone from every floor, with the four beams that met it.
- **The hall has walls** in place of eight columns, two at each corner of its middle, with
  a doorway 3.4 m wide and 4.6 m high in every bay. A red frame round each stands
  15 cm proud of the wall and 60 cm wide beside the opening.
- **Columns inside the hill** south of z 134 now go down to -186. Dig nothing
  through the hill under the square, x -31 to 33, z 84 to 146.

### Faults found in the bridge to the tester

`teststand.py` turns the city into tester pieces. It was too kind, and is fixed:

- A foot with one corner on rock was given rock under all of it. Now only under
  the part that is on rock.
- Every foot has its own block of rock. Pieces could lean on a neighbour's block,
  and the same rock held them several times. Now each uses only its own.
- Struts were cut into 6 m lengths, which hides buckling. Now 1 m.
- The 444 "input errors" in the railway run were harmless: requests for a gap
  where nothing touched. They are no longer sent, so an error that is left is a
  real one.
- The railway's legs stand on the **main tower**, not the west tower. `line,well`
  leaves out what holds them. Test `line,rail,lantern`. The bridge now warns when
  a part leans on something that is not in the test.

**The under and upper city have their own copies of `teststand.py`,** with the
same faults. Results there may be too kind until these fixes are copied.

- **Rock that is not there.** The bridge puts a rock face behind every storey of a
  cliff block and never looked if the hill reaches that high. It does now. Of the
  stairs' 276 faces 7 had no hill. **In the under city 70 of 84 have none** when they
  are measured the same way, and in the upper city none of 66. The halves have their
  own copy of this code and should check.
- The stairs' names have a dot too many, so they were tested without any rock face.
- **Small blocks find more.** The floors in the Gauge and the west tower passed in
  big blocks and 100 of them fell in small ones. They lay on a beam 1.35 m wide that
  twists; with a seat 0.35 m wide they hold. I thought this was a fault in the
  tester, but a small case with a known answer did not show one.
- `forces.py` printed the forces of a different model until this day: it left out
  the asked-for gaps. The sums for the railway were checked again and did not change.

### What was tried before

**Great arch.** A plain concrete rib fell every time, even with seats tilted into
the thrust. It now has two trussed steel ribs and a light steel deck. Its feet
stand in real rock, 19 m deep, and the two at each end are cast together: single feet
slid in the storm once the houses stood on it.

**Drum with the New Tower.** It fell until these changes: brackets under the
Drum's rim, foot walls the full 21 m deep under the New Tower, a 6 m concrete ring
under the walls, and streets on sliding bearings. A New Tower of 140 m lost about
as many streets as one of 215 m, so its height was left alone.

**Streets in all four towers** are separate slabs. Slabs cast to the walls tore when
the tower moved by a few millimetres.

### Next steps, in order

0. Found on 22 December, for later: **the dam** asks too much of the rock on the city side under
   `dam.23.3` and `dam.2.4` (1.4 MPa, allowed 0.5; `dam.2.3` and `dam.23.2` 0.9): it needs a buttress down to
   the next firm ledge before that District opens. **The main tower's rafts** beside the shaft are safe
   1.6 times without its lining and 2.1 with it, but on the west side, towards the supper hall, that is
   not proved (`collapse-fast/ring.py`). **The Well:** `well.st2.23.arm6` fell in blocks of 3 m.
1. The small bridges, each at full wind.
2. Add the mission places below, with their kept space.
3. **Red Door's lengthwise fall: no answer yet.** The block was blasted with the
   stand-in houses round it, and those fall without any blast. Use the real homes
   from `under.py`, 4 m off both ends, once they pass with no blast. Then run
   `teststand.py "Red Door block,<neighbours>" --blast 173,-55,39,5`. If one is
   hit, widen only that side's gap, and tell the under city's designer.
4. More homes, stairs and bridges on the bare outsides, tested with their weight.
5. Twice the load: list what misses it.
6. **Join the halves.** Copy in `under.py` and `upper.py`, run `check.py`, then test
   `all`. The whole city has never been tested in one piece.
7. Run every part again when the repaired tester lands.

To test here: `python3 quick.py '<part>,<part>' -v` in `tools/city`. Add `fine=1` for
small blocks, `old=1` for the old tester, `load=2` for twice the load. `breaks.py`
prints which joints give way, round by round, and `forces.py` what each carries.

### Pieces with negative sizes: fixed

There were eight: the Red Door block, and seven homes and shops named
`u.W3.4.4...`. The Red Door stand-in now has its own foot at -58. `add()` in
`kit.py` leaves out any home thinner than 0.6 m. A fresh build has 24,907 pieces
and none has a negative size.

### Homes for the mission places

These places were worked out on the drawings. **None is in the files yet.** Add
each to `ROOMS` in `kit.py`, with its kept space.

| Place             | Where it goes                                       |
|-------------------|-----------------------------------------------------|
| Beach             | hall cut in solid rock behind the bare west cliff:  |
|                   | x -246 to -208, y 95 to 123, z -190 to -86. Rock    |
|                   | over it is at least 27 m thick                      |
| Beach's door      | steel door on a 5 m ledge at -179, 98, -95, then a  |
|                   | 25 to 30 m passage                                  |
| Cable to the door | from a mast at 180, 190, -126 to -162, 104, -92:    |
|                   | 340 m long, 86 m down. The mission says 150 m       |
| Round ballroom    | radius 17, at +186 to +200, on the rich tower at    |
|                   | x 147, z -142. The upper city builds it             |
| Glide from the    | balconies at +165, +115 and +65 on the side facing  |
| New Tower's roof  | the start, down to the Red Door gap. Keep air clear |
| Glide from the    | ledge at +45 on the arch's east side, then the      |
| great arch        | street at 0, cross street -39, shelf -58            |
| Climb by the fall | two ledges at -222 and -204 on the slot's east      |
|                   | side, at x -66, z 14 to 20                          |

One full glide drops about 52 m, so landings are never more than 50 m apart.

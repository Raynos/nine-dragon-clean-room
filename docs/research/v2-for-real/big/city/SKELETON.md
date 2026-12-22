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
| Valley floor           | -186         | gorge 140 wide, arms 145, bowl 230  |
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
| Main      | 2, 4        |     50 | -186 to -21  | 8, from -150 to -24  |
| Gauge     | 0, -140     |     30 | -186 to +129 | one spiral, climbing |
|           |             |        |              | 23 m each turn       |
| West      | -126, 122   |     34 | -186 to -62  | 5, from -168 to -86  |
| Drum      | 120, 140    |     45 | -186 to 0    | 6, from -147 to -28  |
| New Tower | 120, 140    |     45 | 0 to +215    | the upper city's     |

- **The main tower's middle stays clear** for 14 m each way from its axis, from
  -246 to the sky. Only the train crosses it, 49 m above the rim.
- **The New Tower stands on the Drum.** The Drum ends in a ring of concrete
  5.5 m deep, from radius 24 to 46. Its top is 0 m. The road to the east gate
  runs through the New Tower's ground floor, so keep that open to +7.
- **The Gauge and the main tower** have feet down to -246 on the side by the
  station hall.

## Bridges, railway and roads

The railway and the cross street share one line of tall legs, along z -0.7.

| What               | Height | From, to                                  |
|--------------------|-------:|-------------------------------------------|
| Railway            |    +28 | tunnel at x -203 to tunnel at x 201,      |
|                    |        | dead straight                             |
| Cross street       |    -24 | west wall, main tower's rim, east wall    |
| Low street, west   |    -90 | main tower to the west wall               |
| Low street, east   |   -110 | main tower to the east wall               |
| Great arch         |  +87.8 | wall to wall at z -61, 20 wide            |
| Arch to Gauge      |  +87.8 | roofed, 39 m                              |
| High bridge, west  |  +70.5 | Gauge to the west wall's houses           |
| High bridge, east  |    +81 | Gauge to the east shelf at 80             |
| Three spur bridges |        | main tower to the spur: -24, -72, -130    |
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
| Cross street, W | -139, -22     |    -24 | Kitchen Line  |
| Cross street, E | 138, -22      |    -24 | Red Door      |
| Low street, W   | -114, -8      |    -90 | Temple Street |
| Low street, E   | 113, -7       |   -110 | Red Door      |
| Main tower, W   | -68, -53      |   -150 | Coffin Row    |
| Main tower, W   | -75, -59      |   -110 | Coffin Row    |
| Main tower, E   | 75, -35       |   -150 | Red Door      |
| Main tower, E   | 81, -20       |   -130 | Red Door      |
| Main tower, E   | 76, -57       |    -72 | Hum Street    |
| Gauge, W        | -60, -148     |   -137 | Coffin Row    |
| Gauge, W        | -60, -132     |    -92 | Coffin Row    |
| Gauge, W        | -66, -167     |    -44 | Coffin Row    |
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

## Where the two halves meet

The band from -12 to +12 belongs to the skeleton's owner. Both halves join it at
the places in this table.

| Place              | At x, z   | Goes down to     | Goes up to       |
|--------------------|-----------|------------------|------------------|
| Stairs, W gorge    | -70, -186 | -186             | +200             |
| Stairs, W bowl     | -87, -30  | -186             | +200             |
| Stairs, W arm      | -203, 186 | -186             | +150             |
| Stairs, E gorge    | 70, -104  | -186             | +205             |
| Stairs, E bowl     | 128, 34   | -186             | +145             |
| Stairs, E arm      | 202, 176  | -186             | +145             |
| The spur's hall    | 1, 114    | ten floors, -186 | the start square |
| Gauge spiral       | 0, -140   | -186             | +129             |
| Drum and New Tower | 120, 140  | -186             | +215             |
| Main tower's lift  | 2, 4      | -150             | -24              |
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
| Red Door block, level 6      | x 173, z 39, 24 by 14, from -58 to -8,     |
|                              | clear all round                            |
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

## What is proved

@@PROOF@@

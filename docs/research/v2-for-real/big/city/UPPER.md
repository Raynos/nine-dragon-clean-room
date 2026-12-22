# The upper city

Everything above about +12 m. It follows ONE-CITY.md and the story bible.
Heights are metres above the start. x is east, z is south. Edges come from
`where()` in `districts.py`.

It is built as code (`upper.py`, about 4,700 pieces in some 650 separate
buildings), drawn, and tested for collapse.

## A zero says nothing about light roofs

**The tester lifts nothing.** Its wind only pushes sideways. "0 fallen" is no
proof that a tin roof, an awning or a wooden house stays down. That is a sum
apart, `tools/upper/uplift.py`: the wind's pull on each roof under the open sky,
times 1.5 for safety, against nine tenths of its own weight and its bolts.

## Where this stands

**Two rulings from the owner, 22 December.** The shape is right, but it must be
denser: homes, bridges, stairs and mess on the bare towers and cliffs. And
nothing may fall at normal load in the repaired tester.

**Drawn** means built and drawn. The rooms inside are still only outlines
everywhere.

### What the repaired tester says

Storm at 1, all streets full, a crowd on every floor, full wind on every
building (`tools/city/wind.py`), blocks as drawn. Each group is a run of its own
with what it stands on, without the under city.

**A zero counts only with verdict True:** the tester came to rest by itself, no
bad pins, nothing sunk. Two states of the tester are in use, `core.py` 52602131
and 30b28315. The later one runs in one thread and gives the same answer each
time; zeros of the earlier one stay good.

| Group, 22 December            | Blocks | Fell | Skids | Tester   |
|-------------------------------|-------:|-----:|------:|----------|
| Hanging Village, 67 houses    |   1183 |    0 |   101 | 30b28315 |
| The Carp and its ledges       |    513 |    0 |    56 | 30b28315 |
| The Carp, no wind             |    513 |    0 |    35 | 30b28315 |
| Cloud Gardens                 |   1045 |    0 |     0 | 30b28315 |
| Doors, halls, water main      |    400 |   63 |    18 | 30b28315 |
| Walks from roof to roof       |   5575 |   11 |    76 | 30b28315 |
| New Tower, stair up to 120 m  |  10532 |  396 |     4 | 30b28315 |
| New Tower with its core, 1st  |  11534 |   93 |    11 | 30b28315 |
| New Tower with its core, 2nd  |  11507 |   45 |    12 | 30b28315 |
| New Tower with its core, 3rd  |  11507 |  170 |    11 | 30b28315 |
| New Tower with its core, 4th  |  11507 |    0 |    12 | 30b28315 |

**One storm with nothing fallen is enough for a part**, by the owner's word of
22 December. Parts of the Red Door and its neighbours keep the strict test.

**Every number above is older than the drawing.** Since then the cliff homes,
the doors on the cliffs, the water main's stair, rich tower A and the New
Tower's stair have been drawn anew, and four stairs have been added. None of
that has been through a storm. The storm runs of 22 December start at 20:00.

What fell, and why:

- **New Tower:** a stair all the way up to floor 40 fell three times (635, 586
  and 396 blocks). Its landings hung 3.5 m free. Now a short stair goes from
  the street to a lobby at 9.5 m, each landing with something under it. From
  there a core of four concrete walls with a lift and a stair goes up. Its
  fourth drawing stood on 22 December at 15:08: nothing fell of 11,507 blocks,
  no bad pins, verdict True. It is on by default now; `NEWCORE=0` leaves it out.
- **The core, four drawings:** in the first two, stair rails, landings and
  flights fell; the flights were held at both ends and worked as struts between
  the storeys. Held at the foot only, they stood in the third, but 170 blocks
  fell: the full landings broke first, 256% at the bottom to 106% on top. Every
  floor in the core was cast from wall to wall, and the walls move against each
  other in a storm. In the fourth each floor is held at one wall and stays 3 cm
  free of the others: the landing before the stair at the front wall, the lift's
  floor at the east wall, the half landing at the back wall.
- **What the fourth run does not cover:** small blocks, wind from other sides,
  the neighbours and the whole city. The hardest pieces: `u.new.0.20b` 90%,
  `drum S-80` 86%, `u.new.sill20` 86%, the back wall at the bottom 84%.
- **Its footings:** all 32 rafts of the Drum lie wholly on rock, with no drawn
  hollow below them (checked at 225 points each, without the under city).
- One stair and one lift for 4,327 homes are too few. A second stair or more
  lifts are still to be drawn.
- **Doors, halls, water main:** mostly landings of the water main's stair, up to
  8 m out of the rock. They have steel props now. The first 13 of these stood
  about 80 m beside their stairs and held nothing; `props.py` finds such things.
- **Walks from roof to roof:** 11 blocks, of five walks and one cliff house. The
  houses under them have been drawn anew, so they are to be tested again first.
- **The beach:** the seats of ribs 8 to 11 shear in round 8 of the whole city's
  storm. Why is not proven yet, so the ribs and seats stay as they are.
- **Small margins:** `u.carphall.0` reaches 97% of what it can bear.

- **Houses count with 1/1.8 (concrete, brick) or 1/1.6 (timber) of their
  strength** until their open fronts have drawn frames.
- **A zero is a zero for this load only.** The table does not cover fire, blast,
  or loads one by one. Small blocks are used to find mistakes in the drawing,
  not as a verdict.
- **Light roofs** are a sum apart; see the top of this page.

### Homes

| District               |houses | homes |
|------------------------|------:|-------:|
| Hanging Village        |    67 |     67 |
| Cliff homes            |   615 |    615 |
| Seven doors            |     7 |      7 |
| Goodnight Bridge       |    46 |     83 |
| Gold Street            |    35 |    186 |
| Four Towers and gaps   |    31 |   1554 |
| Kite Roofs             |    28 |    174 |
| Upper walls, west      |    76 |    900 |
| Upper walls, east      |    86 |    710 |
| Last Stair             |     9 |    327 |
| White Wards            |     7 |      7 |
| Cloud Gardens, villas  |     8 |      8 |
| New Tower, homes half  |   522 |   4327 |
| Moving streets         |    48 |     62 |
| The Carp               |    12 |     12 |

Together about 9038. How many cliff homes find room changes with the skeleton
under them. A free-standing house of up to two floors is one
home; in bigger buildings one home for every 45 m2 of floor
(`tools/upper/homes.py`).
**Reached on foot from the start:** 4141 of 4711 homes without the New Tower
(88%), counted by their district's place on the map:

| District          | Reached | Homes | Share |
|-------------------|--------:|------:|------:|
| Goodnight Bridge  |      90 |    90 |  100% |
| Cloud Gardens     |      84 |    86 |   98% |
| Engine Row        |     540 |   580 |   93% |
| The Four Towers   |    1753 |  1883 |   93% |
| Kite Roofs        |     154 |   174 |   89% |
| Hanging Village   |     482 |   557 |   87% |
| Station Road      |     512 |   647 |   79% |
| West Market       |     507 |   645 |   79% |
| Kitchen Line      |      19 |    41 |   46% |
| White Wards       |       0 |     7 |    0% |

Homes past the edge of the cube, beyond 243 m, are only drawn. Nobody can get
there, and they are in no count and no test.

### What to do next

1. The village has 67 houses; the story says 88. No free rock of the right kind
   is left there.
2. The shelf at +205 in the east lies outside the cube nearly everywhere, so no
   way leads there. The stairs helper draws the ways into the Cloud Gardens.
3. White Wards and Cloud Gardens need rooms at street level like Gold Street.
4. Towers taller than is safe for their base, in a storm from one side.
5. Homes nobody can walk to yet: the rows E3 22 (61 homes) and W4 10 (48) on
   the cliffs, where a piece of path is missing beside the stair; the house
   W4h1l2 (44); the moving streets (38); the rows E4 24, W3 3, E4 27, E4 25 and
   E4 23, whose stair is missing or cut off.
6. Pictures of the footbridge, the cloud stair, the cliff stairs and the core.
   Nobody has looked at them yet.

### Rules for stairs and ways

- **Every stair can be walked from rim to rim.** `stepcheck.py BUILD` walks each
  flight in the drawing: steps up to 25 cm, 2 m of air, something to stand on.
  It also asks whether each landing is reached from the lowest one.
- **A rail round every open side.** `rails.py BUILD` lists what lacks one.
- **`waycheck.py BUILD`** names the ways that must never get lost, and the
  width of the passage through Gold Street (5.4 m).
- **Rows of homes on the cliffs:** a stair's landings lie by turns at its one end
  and its other. So the rows on one side lie level with every second landing,
  and the rows on the other side half a storey lower. Where houses stand at the
  foot of the cliff, the stair comes down from the shelf above instead.
- **Covered streets inside the terraces** each get steps to the nearest row of
  homes, wall stair or next terrace.
- **`props.py BUILD`** names every prop that misses the piece it should hold, or
  has an end in the air. It looks at all owners' parts.
- **`touch.py BUILD`** lists pieces cast to a bolt they do not touch. It must be
  0 before every commit.
- **Links between streets** carry their own weight, are 1.2 m wide or more, and
  have steps of 18 cm or less, 2.1 m of air, and rails.
- **A parapet stands only where the floor next to it is missing or lower.**
  `openings()` in `upper_l.py` takes every other stretch away. Boards and glass
  rails between two floors of one height keep an opening of 2 m.
- **The lane from Gold Street** to the gorge stairs runs between `u.gold3` and
  `u.gold4`, 2.5 m wide, with a lit sign over its mouth. It is on the main way
  to the highest roof.

### Traps

- **`upper.py` is joined from its parts** (`upper_0.py` to `upper_l.py`, and
  `upper_k.py` last) by `join.py`. Edit the parts. Any script that skips `join.py` tests old code
  without saying so.
- **The towers are built last.** White Wards has to run after the skeleton's
  `finish()`, so it hooks itself there. Look for tower pieces before that and
  you find none.
- **Open frames of concrete fail.** Every one I made fell. What stands: solid
  rooms behind, one open bay in front, and that bay in steel.
- **A stiff column beside a soft building breaks the floor between them,**
  because they shorten by different amounts.
- **Heavy at the foot and light at the top.** Thick walls in the lowest floors
  and steel above made the Last Stair and the escalator stand at twice the load.
- **Open floors and lobbies need a core about 70% as wide as the tower.** At 40%
  the ballroom tower fell.
- **Verdicts come from `groups.py` only,** which calls the shared
  `teststand.py`. `allgroups.sh BUILD NAME` runs every group; `ungrouped.py`
  names pieces no group holds; `overedge.py` finds feet half over an edge.
- **Pieces must touch exactly.** A gap of 0.2 m counts as nothing there.
- **Things bolted to the cliff need a rock bolt.** Mark them `cliff=(wall, s)`,
  and `rock_bolts()` in `upper_k.py` puts the bolt into the city's data.
- **The shared cliff arcades fell** in 21 places. The list is `FELL_ONCE` in
  `upper_f.py`. Terraces and plain houses took their places.
- **Shelves in the far south are 12 m deep.** Arcades don't fit, houses do.
- **The last lawn is turned about 35 degrees** to follow the cliff's edge.
  Square to the wall, its corner hung in the air.
- **The Carp still brushes the west gate's kept space** with three pieces. Move
  it a metre or two further along the wall.

### How to build and test it

| Do this                         | With                                     |
|---------------------------------|------------------------------------------|
| Take the shared files again     | `sync.py`, before every session          |
| Build and check, 5 seconds      | `dry.sh ""`                              |
| Test every group, twice too     | `runtall.sh BWEHDGN "1 2"`               |
| Draw                            | cameras in `mycams.py`, `morecams.py`    |
| Hand over                       | copy only `upper.py` to the city folder  |

## The feel

Bright, windy and open. Below, streets are packed under other streets. Up here
you see sky, and the wind is always doing something: it turns the engines, pulls
the washing, lifts your umbrella. But 40,000 people live here too, right against
the feet of four towers that stay half empty.

**How a stranger draws it:** two high shoulders with fans along the top, four
glass towers on the right, one fat round tower close by, and a street of roofs
running over an arch between them.

## The districts

| District         | Heights | Shape  | Levels | Boss        |
|------------------|---------|--------|--------|-------------|
| Goodnight Bridge | 60–128  | arch   | 13, 19 | open, open  |
| White Wards      | 0–135   | ring   | 14     | Doctor Lin  |
| Hanging Village  | 75–150  | net    | 15     | Old Sze     |
| Kite Roofs       | 145–185 | saw    | 16     | Siu         |
| The Four Towers  | 80–232  | fork   | 16     | open        |
| Cloud Gardens    | 145–172 | mirror | 17     | General Mok |
| The New Tower    | 0–215   | drum   | 18     | open        |
| Engine Row       | 150–245 | fans   | 19–20  | open, open  |

"Open" is a boss with no part in the plot, still to be written.

Every sheet lists about 40 places a player can enter. "Drawn" ones have a front
and a spot in the model. The rooms behind the fronts are not drawn yet.

### Goodnight Bridge

- **Shape:** the great steel arch at z -61, with 54 houses along its back and one
  street between them. **Heights:** arch from 0, street +87.8, roofs to +128.
- **Streets:** the bridge street, 250 m long, under four gate houses; the roof
  walk; the stalls under the studio.
- **Holds it up:** the skeleton's arch. The houses stand on its steel deck.
- **In:** escalators from 0 to +80 on the east cliff; Gold Street from the west.
  **Out:** the roofed way to the White Wards, or either bank.
- **The studio (M13, M19):** a steel stair of four flights from the bridge street
  up to a porch and a real door at +95. Behind it one great empty hall.
- **Bosses:** Tsui, in a rehearsal loft under the studio's round office. Shing's
  screen fight in M13 and M19.
- **Unlike its neighbours:** air on both sides, a floor that hums, and the only
  screen in the city: 38 by 23 m, with Uncle Shing's face, +60 to +83.
- **Light:** screen blue on wet stone.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Homes you can cross or climb through   |     14 |
| Shops and stalls under the studio      |     15 |
| Bars and tea rooms                     |      5 |
| Studio: hall, loft, office, lamp grid  |      4 |
| Gate houses                            |      4 |

### White Wards

- **Shape:** the tall hollow tower at 0, -140. One street winds up inside it, 23
  m a turn. **Heights:** 0 to a rim that climbs from +106 to +129; the surgery on
  the rim to +140.
- **Streets:** the winding street; the walk round the rim, under the surgery.
- **Outside:** long lit wards, a wall of dentists' signs and two teeth as big as
  doors at +88, and a white cross the start can see.
- **Holds it up:** the skeleton's Gauge.
- **In:** the roofed way from the bridge, at +88. **Out:** the high bridges west
  and east.
- **Boss:** Doctor Lin, in the white room on the rim, +106 to +129.
- **Unlike its neighbours:** clean, quiet and lit all night. No neon but signs.
- **Light:** hard white.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Dentists and small clinics             |     16 |
| Wards                                  |      9 |
| Homes on the winding street            |      7 |
| Chemists and a wig shop                |      4 |
| Surgery rooms on the rim               |      7 |

### Hanging Village, Gold Street and the Carp

- **Shape:** a net of 68 timber houses on a bare cliff (the story says 88), over
  a street of gold windows, with a red palace at its end. **Heights:** village +84 to +140, Gold
  Street +75, the Carp 0 to +109.
- **Streets:** plank paths 1.5 m wide on eleven rows, joined by ladders; Gold Street
  and the walk on its roofs; the second climb, an open stair of 16 landings from
  0 to +75 at z -202.
- **Holds it up:** rock, everywhere. Each house has its back on a ledge cut in
  the cliff and its front on two braced legs. The Carp's walls run into the hill.
- **The four ropes (M15)** start at four iron posts on the cliff top, four turns
  round each, and come down over the edge. Every front leg is lashed to one of
  them. **The legs are also bolted,** and the test counts only the bolts. The
  story says that the legs would walk without the ropes. Both can be true.
- **In:** the bridge, the second climb, or the plank path from Gold Street.
  **Out:** the anchor posts at +150, or the duct to the beach.
- **Bosses:** Old Sze in the village. Kwok in the Carp's kitchen at +66: one long
  aisle behind the top row of arches, 40 woks, all the ranges on the hill side.
- **Unlike its neighbours:** no floor under you, and the smell of dinner.
- **Light:** lamp oil above, gold from below.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Village houses                         |     14 |
| Restaurants on Gold Street             |     12 |
| Stalls and shops on the roof walk      |      7 |
| The Carp: halls, kitchen, coal rooms   |      6 |
| Freezing ledge and duct                |      2 |

### The beach

- **Shape:** a sealed hall in solid rock behind a steel door at z -202. 38 m
  wide, 48 m long, 24 m high. **Heights:** sand at +112.5, ceiling +137.
- **Inside:** sand, warm water, palms, 40 beds, a painted sky and **one lamp** as
  big as a house. It hangs on four black chains. They run over wheels, along the
  roof and down the wall to **one iron hand wheel** at the edge of the water.
- **Outside:** a windowless wall, one sign, a narrow ledge. Engine 4's cable and
  the lift cars' wire come in over the door.
- **Holds it up:** a concrete lining, worked out by hand below.
- **In:** the steel door, or the warm duct. **Out:** the same door.
- **Unlike its neighbours:** the only bright, silent, empty place in the city.

### Kite Roofs

- **Shape:** a saw of roofs on the lip at +145. Seven tall houses under one ridge
  60 m long and 3 m wide at +172, a yard 12 m across, then a second row of 11 to
  14 storeys. **Heights:** +145 to +188.
- **Streets:** the yard, a night market; the market floor six metres above it;
  the ridge; steel walks from roof to roof.
- **Holds it up:** each house has its own feet, sunk 33 m, behind the line from
  the cliff's foot.
- **In:** the cable car at 225, -80 (+152), the company lift's staff room at 234,
  22, or stairs from the Four Towers. **Out:** kite, engine 4's cable, or the lift
  cars on the second wire beside it.
- **Boss:** Siu, on the ridge.
- **Also here:** the riggers' tower (side story 18), the fourth house of the tall
  row, with the rope store on its roof; the indoor summer at 197, -235.
- **Unlike its neighbours:** open sky, paper and string. **Light:** open sky, and
  lanterns under the market floor.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Night market stalls                    |     16 |
| Homes and roof huts                    |     12 |
| Kite makers and paint shops            |      6 |
| Engine house, cable station, rope store|      3 |
| Indoor summer, tea rooms               |      3 |

### The Four Towers

- **Shape:** four glass towers in a row at x 150, no two alike. **Heights:** +80
  to +232. The ballroom tower at z -126, a stepped one at -154, a pair of thin
  slabs at -188, Mr Tse's at -229, tapered, with a gold lantern.
- **Streets:** the forecourt at +80, with the ice rink at 149, -100; the servants'
  stairs up the back of each tower; three bridges of rooms inside the pair.
- **The ballroom:** a round floor 35 m across at +162, glass all round.
- **Holds them up:** legs sunk 44 m, a raft, and a wide core.
- **In:** the escalators' top street at +80. **Out:** the red footbridge from the
  ballroom to Cloud Gardens, 39 m long.
- **Boss:** Yeung. His glass gallery runs at +146 from the middle of the second
  tower to the middle of the third. That is 35 m, and 10 m of it hangs in the
  air. The servants' stair is on the second tower's back.
- **Unlike its neighbours:** half the windows are dark. The fronts are calm and
  clean; the backs carry stairs, pipes and washing.
- **Light:** cool glass.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Empty flats                            |     12 |
| Crowded homes in the gaps              |     10 |
| Lobbies, gallery, ballroom, kitchens   |      9 |
| Service rooms and stairs               |      6 |
| Rink, roof gardens, engine rooms       |      5 |

### Cloud Gardens

- **Shape:** two white gardens on arches, one still pool. **Heights:** +145 to
  +172. The first garden is at +162, the last lawn at +172.
- **Ways in:** a folding stair of six flights from the edge of Kite Roofs at
  +145 up to the first garden. A footbridge of two spans leads on to the last
  lawn. It goes round a nose of rock that stands up to +205 in the straight line.
- **Streets:** the arcades under each garden, the garden stair, the footbridge of
  two 25 m spans between them.
- **The cells (M17)** are behind three iron doors at +145, under the first
  garden. **Behind:** eight villas with walled lawns.
- **Holds it up:** tiers of stone arches with rooms behind, on the rock shelf.
- **In:** the red footbridge from the ballroom. **Out:** the east high bridge.
- **Boss:** General Mok, by the pool.
- **Unlike its neighbours:** grass, silence, and nobody.
- **Light:** sunrise pink.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Villas                                 |      8 |
| Rooms behind the arches                |     14 |
| Cells and guard rooms                  |      6 |
| Tea house, sheds, kitchens             |      5 |
| Gardens and walled lawns               |      7 |

### The New Tower

- **Shape:** a ring 90 m across with a 48 m hollow, on the Drum at 120, 140.
  **Heights:** 0 to +215, 18 lifts, its top stepping down like a stair.
- **Its face says why it is dark:** patches of glass, floors with no glass and
  stacks of doors, green nets on bamboo, dead gardens, two hoists, two cranes,
  one of them broken, and a sign that the flats are for sale. The builders still
  live in the lowest three lifts.
- **Streets:** the road through its open ground floor; the builders' camp; a
  walk round the hollow on every third floor.
- **Floor 40** is at +121, lit, facing the start and the Red Door.
- **Holds it up:** the Drum, through 30 short walls.
- **In:** the road at 0, then a short stair to the lobby at +10. **Out:** by
  glider from the crown.
- **For the district team:** 4,327 homes hang on one stair and one lift, both in
  the core. That is enough to count them as reached, not enough for people to
  live there: it needs more lifts, or a second stair.
- **No upper street touches the tower.** The nearest is the wall stair in the
  east at 226, 168, 64 m away. A bridge there would be 65 m long and hang on a
  tower that sways. If it is wanted, it comes after the core has stood, as a
  piece of its own, and with its load off the Drum if there is any way.
- **Boss:** Mak, in a round lobby 9 m across with twelve doors, on floor 23
  (+70). The ring is 21 m deep there, so the empty flats join up behind it.
- **Also here:** Air Works' front hall with the complaints desk (side story 30),
  at 35, 173 on the 0 m street.
- **Unlike its neighbours:** the biggest thing in the city, and nobody lives in
  it. **Light:** cold, and nearly none.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Empty flats                            |     16 |
| Builders' huts and canteen             |     10 |
| Lobbies, pump rooms, hoist rooms       |      7 |
| Door stores                            |      4 |
| Bo's room, show flat, crown            |      3 |

### Engine Row and the Last Stair

- **Shape:** fans along the top of the west cliff, and one tall open stair.
  **Heights:** +150 to +245.
- **Streets:** the last street, twelve doors in facing pairs, at +150; engine row
  at +200, with a hut under each engine.
- **The Last Stair:** nine halls, no two the same height, from +150 to +240, one
  open bay for the stair. The switch house stands on the highest roof.
- **Holds it up:** the rock shelf. The halls are solid rooms with one open bay.
- **In:** the village's anchor posts, or the west high bridge. **Out:** by glider.
- **Bosses:** Ren Tao's last fight on the stair. Fung, on an iron deck 20 by 8 m
  behind the sixth engine, at -241, -106 (+200), with a brake house, a grease
  shed and a ladder.
- **Unlike its neighbours:** you see everything, and there is nothing above you.
- **Light:** bare sun, and red mast lamps.

| Kind                                   | Places |
|----------------------------------------|-------:|
| Homes on the last street               |     12 |
| Halls of the Last Stair                |      9 |
| Engine huts, brake house, grease shed  |      8 |
| Shops and a bar                        |      8 |
| Switch house, roof                     |      2 |

## Measured

**What the start sees,** by straight lines through every piece:

| From the start's tongue           | Seen    |
|-----------------------------------|---------|
| Main tower's inside wall at -72   | 7 of 8  |
| Main tower's inside wall at -110  | 0 of 8  |
| The market at -150                | 0 of 7  |
| Foot of the fall                  | 4 of 12 |
| Train over the mouth              | 8 of 8  |
| Crown of the great arch           | 4 of 4  |
| Highest roof                      | 3 of 3  |
| Floor 40 of the New Tower         | 3 of 3  |

What hides the lower rings and most of the fall is the tongue of rock itself,
not the upper city.

**Levels you can walk within 25 m,** under city not yet included:

| Spot                       | Above | Below |
|----------------------------|------:|------:|
| Last Stair, foot, +150     |    26 |     2 |
| Gold Street by the Carp    |    10 |    12 |
| East end of the bridge     |     0 |     8 |
| Kite Roofs, the yard, +145 |     3 |     0 |
| First garden, +162         |     1 |     1 |

## Limits I hold to

The breaking line is not the safe line. Nothing should pass 60% of breaking.

| Thing                          | My limit                           |
|--------------------------------|------------------------------------|
| Height to width, with walls    | 6 to 1                             |
| Height to width, no walls      | 4 to 1                             |
| Bridge span                    | 45 m; 30 m with homes on it        |
| Concrete beam, floor slab      | 10 m, 6 m                          |
| Street bracket                 | 5.5 m, one storey deep             |
| Upper storeys past the lower   | 1.5 m in all                       |
| Feet near a cliff              | behind a 60 degree line, or sunk   |
|                                | below it                           |

One end of every bridge slides. Bridges do not brace what they join. No main way
runs through one building only.

## A home for every mission place

| Mission | Place                         | Where                            |
|---------|-------------------------------|----------------------------------|
| 1       | cable car                     | up to 225, -80 at +152           |
| 5, 18   | floor 40                      | New Tower, +121                  |
| 13, 19  | giant screen, studio          | Goodnight Bridge, +60, +95       |
| 14      | clinics, surgery              | White Wards, +88 to +125         |
| 15      | plank path, village           | Hanging Village, +84 to +140     |
| 15      | palace restaurant             | the Carp, +75                    |
| 15      | freezing ledge, duct, beach   | west cliff, +56 to +112          |
| 16      | kite ridge                    | Kite Roofs, +172                 |
| 16      | ballroom                      | the Four Towers, +162            |
| 17      | cells, footbridge, still pool | Cloud Gardens, +145, +172        |
| 20      | the halls, the switch         | the Last Stair, +150 to +240     |

**Also built, 22 December:**

| Place                             | Where (x, z), height        |
|-----------------------------------|-----------------------------|
| Gallery of the seven doors        | 186, -51 at +52             |
| Water tank                        | 236, -22 at +145            |
| Water main, its stair, the grille | from 147, -80 at +4 up      |
| Four rope drums                   | -184, -96 at +150           |
| Records hall                      | 24, 152 at +7               |
| Front hall, complaints desk       | 26, 155 at 0                |
| Cells of the Cloud Gardens        | 213, -126 at +145           |
| Lobby of the New Tower            | 136, 170 at +10             |
| Stair in the New Tower, 5 windows | from the lobby up to +120   |

**No home yet:** the freight yard and the medicine store.

**For the writers to settle:**

- The lamp hangs on four chains. One mission has it on a curved rail.
- Engines are five in the west, four on the rich towers and one on Kite Roofs.
- The New Tower has 70 floors. The story says 80.
- The ride on engine 4's cable is about 370 m across the valley. The mission
  says 150 m.

## What is weak

- **The New Tower** is the biggest thing in every view and has the dullest face.
- **Margins are thin.** At normal load nothing falls, but many joints pass the
  60% line.
- **The south is low and thin.** The best of the upper city is all to the north.
- **People and shop fronts are blocks.** Streets read well from ten metres, and
  not from two.

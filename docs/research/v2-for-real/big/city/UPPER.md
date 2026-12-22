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

**Nothing here is proven yet.** The collapse tester can be fooled
([TESTER-FAULTS.md](../TESTER-FAULTS.md)), and it is being repaired. Until the
repaired one has run, the best this page can say is "passes the old tester".

**Two rulings from the owner, 22 December.** The shape is right, but it must be
denser: homes, bridges, stairs and mess on the bare towers and cliffs. And
nothing may fall at normal load in the repaired tester. Twice the load is a
goal, not a gate.

**Drawn** means built and drawn. The rooms inside are still only outlines
everywhere.

| District         | State     | What is missing                              |
|------------------|-----------|----------------------------------------------|
| Goodnight Bridge | drawn     | inside of the studio                         |
| Hanging Village  | drawn     | margin: many joints are near their limit     |
| Gold Street      | drawn     | nothing                                      |
| The Carp         | drawn     | two arcades fail at twice the load           |
| The beach        | drawn     | many joints near their limit                 |
| The Last Stair   | drawn     | nothing                                      |
| Engine Row       | drawn     | nothing                                      |
| The Four Towers  | drawn     | the ballroom tower falls at twice the load   |
| Kite Roofs       | drawn     | nothing                                      |
| Cloud Gardens    | half done | cells are doors only; villas are plain       |
| White Wards      | half done | surgery, signs and wards are there; too few  |
|                  |           | homes on the spiral, and the rim glows pink  |
| The New Tower    | half done | stands, but its face is a plain window grid  |
| Upper west walls | drawn     | far south is thin                            |
| Upper east walls | half done | cliff from 0 to +80, z -100 to -40, is bare  |

**Not begun:** the ice rink and the indoor summer, the company lift beside the
Red Door, the cable car's top station, the second climb on the west side, and
rooms for the six bosses who have no part in the plot.

### Every test result

**Read these as doubtful.** All come from the old tester, before its faults were
known, and "Fell 0" is not proof. The skeleton pieces that mine stand on were replaced by solid rock, so these
results say nothing about the arch, the Gauge or the Drum. "Twice" doubles all
weight and people, with full wind.

| Group                         | Blocks | Fell | Fell at twice |
|-------------------------------|-------:|-----:|--------------:|
| Bridge houses and stalls      |    171 |    0 |             4 |
| Four gate houses              |     78 |    0 |             0 |
| Shing's studio                |    193 |    0 |             0 |
| 88 village houses, plank path |  1,243 |    0 |            16 |
| The Carp                      |    446 |    0 |            57 |
| Freezing ledge                |     21 |    0 |             0 |
| Beach hall and lamp           |    356 |    0 |           352 |
| Beach wall and ledge alone    |     10 |    0 |             0 |
| Last Stair and switch house   |    898 |    0 |             0 |
| Engine Row, engines, street   |    262 |    0 |             0 |
| Four Towers and gap homes     |  2,042 |    0 |           502 |
| Kite Roofs, both rows         |    305 |    0 |             0 |
| Market floor in the yard      |     70 |    0 |             0 |
| Stepped roofs                 |    110 |    0 |             0 |
| First garden and tea house    |    150 |    0 |             0 |
| Last lawn and footbridge      |    317 |    0 |             0 |
| Ballroom bridge with its ends |    689 |    0 |           502 |
| Villas                        |    146 |    0 |             0 |
| Escalator block               |    348 |    0 |             0 |
| Bridge head                   |     21 |    0 |             0 |
| Surgery on the Gauge's rim    |     28 |    0 |             0 |
| West walls, +12 to +200       |  2,386 |    0 |           260 |
| East walls, +12 to +205       |  2,345 |    0 |             0 |
| Gold Street                   |    406 |    0 |             0 |
| Other streets on the shelves  |    599 |    0 |             0 |
| The New Tower                 |  8,478 |    0 |             0 |

- **Read the beach at twice with care.** The test doubled the 13 m of rock over
  it too, and rock does not get heavier.
- **Over the safe line at normal load** (60% of breaking): about 240 joints in
  the village, 60 in the beach hall, 60 in the plank paths, 26 in the west
  walls, 25 in the Carp, and under 15 in every other group. The aim is none.
- **Never tested:** everything together on the real skeleton, and any blast.
- **Load on the arch:** the limit is 40 kPa, averaged over the middle 14 m. By a
  sum of my pieces, people included, the houses and the studio come to 37 kPa on
  average and 63 kPa in the heaviest bay of 23 m. The arch has not been tested
  with them on it.

### What to do next, in this order

1. **Run the whole city as one test**, skeleton and all. Send any piece of the
   skeleton that fails to its owner.
2. **Ballroom tower at twice the load.** The only big building that still falls.
   It starts at the bottom of the shaft, at +90, just over the lobby. Widen the
   lobby core, or bring the four corner columns inside the shaft's line. Steel
   in the shaft made it worse. `st2.py` tries changes one at a time.
3. **West walls at twice the load.** It starts with the street slabs of `u.W3b2`
   and `u.W5j3`. Make those two shorter or give them more piers.
4. **The Carp at twice the load.** Its floors `u.carp.4.3` and `4.4` bend too
   far. Use steel floors or narrower bays.
5. **Beach.** Thicken the twelve ribs and the lamp's chains until none is over
   60%.
6. **Village.** Give each house a third prop or a deeper cut in the rock, until
   nothing is over 60%.
7. **New Tower's face.** Wait until the Drum's owner reports a pass on the real
   skeleton. Then add light dressing, with its weight counted: storeys with no glass, builders'
   nets, one dead crane, a sign that says the flats are for sale.
8. **White Wards.** Ask the skeleton's owner for more homes on the Gauge above 0
   m, and for white light on its rim, not pink.
9. **Fill the bare east cliff** from 0 to +80 between z -100 and -40.
10. Build the places listed above as not begun.

### Traps

- **`upper.py` is joined from eight parts,** `upper_a.py` to `upper_h.py`, by
  `join.py`. Edit the parts. Any script that skips `join.py` tests old code
  without saying so.
- **The towers are built last.** White Wards has to run after the skeleton's
  `finish()`, so it hooks itself there. Look for tower pieces before that and
  you find none.
- **The tester blows wind inside open frames.** Scale it with `fair()` in
  `mytest.py`, and leave the rock out of that sum.
- **Open frames of concrete fail.** Every one I made fell. What stands: solid
  rooms behind, one open bay in front, and that bay in steel.
- **A stiff column beside a soft building breaks the floor between them,**
  because they shorten by different amounts.
- **Heavy at the foot and light at the top.** Thick walls in the lowest floors
  and steel above made the Last Stair and the escalator stand at twice the load.
- **Open floors and lobbies need a core about 70% as wide as the tower.** At 40%
  the ballroom tower fell.
- **Pieces must touch exactly.** A gap of 0.2 m counts as nothing there.
- **Things bolted to the cliff need a rock bolt.** Mark them `cliff=(wall, s)`,
  and `mytest.py` adds the bolt. The shared export does not.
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
- **In:** the road at 0, or the south bridge. **Out:** by glider from the crown.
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

**No home yet:** the water-main shaft, the Seven Doors gallery, the Four Ropes
tower, the freight yard, the medicine store, the records hall and the complaints
hall. The first three belong to the under city if it has room.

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
- **Nothing has been tested on the real skeleton yet.**
- **The south is low and thin.** The best of the upper city is all to the north.
- **People and shop fronts are blocks.** Streets read well from ten metres, and
  not from two.

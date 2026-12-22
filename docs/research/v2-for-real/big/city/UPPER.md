# The upper city

Everything above about +12 m. It follows ONE-CITY.md and the story bible.
Heights are metres above the start. x is east, z is south. Edges come from
`where()` in `districts.py`.

It is built as code (`upper.py`, about 4,700 pieces in some 650 separate
buildings), drawn, and tested for collapse.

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

### Goodnight Bridge

- **Shape:** the great arch at z -61 with 54 houses along its back, on both
  sides of one street at +87.8. Four gate houses cross over the street.
- **The studio** is a hall 66 m long over the crown, on 13 steel frames, with a
  round lit office on top. The street runs under it between stalls.
- **The giant screen** hangs from the deck at +60 to +83, facing the start.
- **Holds it up:** the skeleton's steel arch.
- **Arrive** by the escalators from 0 to +80 on the east cliff. **Leave** by the
  roofed way to the White Wards or by either bank.
- **Unlike its neighbours:** open air on both sides, and a street with a floor
  that hums. **Light:** screen blue on wet stone.

### White Wards

- **Shape:** the tall hollow tower at 0, -140. One street winds up inside it, 23
  m a turn, to a rim that climbs from +106 to +129.
- **At its door,** from the bridge at +87.8: a wall of dentists' signs and two
  teeth as big as doors. **On the rim:** the surgery, seven white steel rooms on
  posts, with a white cross the start can see. The walk round the rim runs under
  them. **On the outside:** long lit wards.
- **Holds it up:** the Gauge's wall. It is proven at normal load only, so keep
  every addition light.
- **Arrive** by the bridge. **Leave** by the high bridges west and east.
- **Light:** hard white.

### Hanging Village, Gold Street and the Carp

- **The village:** 88 timber houses on ten rows from +84 to +140, on the bare
  west cliff, z -115 to -70. Each stands half on a ledge cut in the rock, with
  braced props under the front. Some grow a second room downward.
- **Four great ropes and one iron ring** hang down the face from the lip. They
  are what the story needs; no house hangs from them.
- **The way in** is a plank path 1.5 m wide, straight above Gold Street.
- **Gold Street:** +75, from z -225 to -70, restaurants on both sides.
- **The Carp:** three red halls above +75 on four tiers of arches from 0. The
  third tier opens on the **freezing ledge** at +56.
- **The duct:** rust-red, as wide as a door, from the ledge up the bare cliff to
  the beach.
- **Holds it up:** rock, everywhere. **Light:** lamp oil, and gold from below.

### The beach

- **In solid rock** in the west wall, behind a steel door at +112.5, z -202. The
  hall is 38 m wide, 48 m long and 24 m high under twelve concrete ribs.
- **Inside:** sand, warm water, palms, 40 beds, a painted sky, and a ring lamp 9
  m across on four chains from the middle rib.
- **Outside:** a windowless wall, one sign, a narrow ledge. The cable from
  engine 4 comes in over the door, and the duct at its side.

### Kite Roofs

- **Shape:** seven tall houses along the lip at +145 under one ridge 60 m long
  and 3 m wide, a yard 12 m across with a market floor six metres up in it, then
  a second row of 11 to 14 storeys.
- **Engine 4** stands on the engine house at the ridge's south end.
- **Holds it up:** each house has its own feet, sunk 33 m, below the line from
  the cliff's foot.
- **Arrive** by the stairs from the east bank, or from the Four Towers.
  **Leave** by kite or over the gardens. **Light:** open sky.

### The Four Towers

- **Four shapes in a row** at about x 150, on the shelf at +80, each with an
  engine on its roof: the ballroom tower at z -126, a stepped one at -154, a
  pair of thin slabs at -188, and Mr Tse's, tapered, with a gold lantern, at
  -219.
- **The ballroom:** a round floor 35 m across at +162 with glass all round, gold
  columns, and a smaller tower standing over it. 200 guests fit.
- **Holds them up:** legs sunk 44 m, a raft, and a wide core through every open
  floor. Homes fill the gaps at their feet and never get the sun.
- **Light:** cool glass.

### Cloud Gardens

- **The first garden:** white arcades up to +162, a tea house, and three iron
  doors at the bottom: the cells. A 39 m bridge joins it to the ballroom.
- **The last lawn:** three tiers of arches up to +172, with a pool one finger
  deep in its edge. A footbridge of two 25 m spans joins it to the first garden.
- **Behind:** eight villas with walled lawns. **Light:** sunrise pink.

### The New Tower

- **On the Drum** at 120, 140: a ring 90 m across with a 48 m hollow, 18 lifts
  of light steel up to +215, its top stepping down like a stair. The road runs
  through its open ground floor where two walls are left out.
- **Floor 40** is at +121, lit, facing the start.
- **Keep it light:** 3 kN for each cubic metre, people included. In concrete it
  fails. **Light:** cold, and nearly none.

### Engine Row and the Last Stair

- **Five red wind engines** along +200 at x -236, sheds for the people who keep
  them turning, and a last street of twelve doors in facing pairs at +150.
- **The Last Stair:** nine halls, no two the same height, from +150 to +240,
  with one open bay for the stair. The switch house and the lightning mast stand
  on the highest roof, and from its edge you see the whole city.
- **Light:** bare sun, and red mast lamps.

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

# From the Gorge: three ideas for the bottom of the valley

For the skeleton's owner. Take what fits. x east, z south, 0 = the start.
T is your main tower (now at 2, 20, outer radius 47). Code to lift is in
`../blank-b/`: `ground.py` (edges, total, shelf, topA), `rock.py` (caves),
`beam.py` (noon sun), `check.py` (quick support check).

**If you take only one, take the first: I can't build the story's bottom
without it.**

## 1. The river drops 54 m beside the main tower

The story wants a riverside and, *under the river*, a hall for nine thousand
people. With the bed at -240 there are only 10 m of rock left in the cube, so
the hall can't fit. So let the river run high, then fall.

| Piece                       | Size and place                          |
|-----------------------------|-----------------------------------------|
| Upper reach, north of T     | bed at -186, floor 56 to 64 m wide      |
| The drop, level with T      | the river splits round T: two falls     |
| Lower reach, south of T     | bed at -240, floor 24 to 30 m wide      |
| Hall under the upper reach  | -246 to -203, 34 m wide, 130 m long     |
| Its concrete deck, on piers | -203 to -197                            |
| Rock between deck and river | 7 m, -197 to -190                       |
| Round hall under T          | radius 30, floor -246, roof -198        |

- The falling water is what turns the wheels, so the machine explains itself.
- It gives the bottom two floors with different lives: a wet, neon riverside
  above, and the black streets below it, sealed off a year ago.
- The great steel gate stands at the lip of the drop, beside T, across the
  street that goes down.

**Need from the skeleton:** the two bed heights, the cliff between them, and
solid rock from -200 to -190 under the upper reach. I will cut the halls.

**Now that your ground is in** (river bed -190, slot -240, floor -186): it all
works. The street over the slot is at -185, on arches I will draw. Three things
I need from you:

1. A district number of its own for the Black Streets (the slot). `where()` now
   gives everything below -189 to the First Station.
2. Nothing over six storeys on the floor at x -70 to -36, z -175 to -45. The
   station's hall is under there now, to stay under your river.
3. The Gauge and the Lantern stand 6 m and 12 m from that hall. I will carry
   their feet down to -246 on that side, unless you would rather do it.

**Names: yours and mine.** `districts.py` has ten places below -12 m and my plan
has eleven. Six match already. The rest are my first guess, so please check them
against where you have put the start and the rail.

| Yours             | Mine (see UNDER-CITY.md)                     |
|-------------------|----------------------------------------------|
| 5 The Lantern     | The Well. Same place                         |
| 6 First Station   | Same, but without the slot                   |
| 10 Riverside      | Same                                         |
| 14 Temple Street  | Same, from about -100 down                   |
| 15 Eighteen Steps | Red Door: the one long stair                 |
| 11 Furnace Ward   | The Foundry. It must reach the lip at z 12   |
| 13 Drowned Well   | Guess: Drowned Market, a hall at its foot    |
| 8 Coffin Row      | Guess: Kitchen Line, if the train goes there |
| 9 Black Lotus     | Guess: Hum Street, cut into the rock         |
| 7, 12             | No match yet. One could be the Night Market, |
|                   | but it must be close under the start         |
| none              | The Black Streets: needs a number            |

## 2. One hollow from the tower's rim to the hall under the river

Keep your still pool in the foot of T, but make it 3 m deep with an eye of old
glass blocks in its floor, radius 14, in an iron grid. The 88 m of closed tank
below becomes the round hall.

- By day the sun goes down it. Worked out for a rim at +45 (radius 36), glass at
  -150 and a floor at -246: noon sun reaches the hall floor from about mid May
  to early August, for up to 105 minutes, on up to 17% of the floor. That is for
  29.6 degrees north, with nothing crossing the mouth. Bridges inside will cut
  it, so please keep the middle 14 m clear.
- By night the hall's lamps show up through the black water. Those are the
  story's ghost lamps, seen from the start of the game and explained at level 12.

**Need:** T's walls carried to rock outside radius 34, and that clear middle.

## 3. Cliff, shelf, cliff

A single cliff makes one kind of place. Two cliffs with a shelf between make
three, and the shelf gives towers and great piers something to stand on.

| Band       | Height       | Depth into the hill                    |
|------------|--------------|----------------------------------------|
| Low cliff  | bed to -154  | wall of streets, 15 m                  |
| Low shelf  | -154 to -112 | 2 m outside a bend, 36 open, 122 inside |
| High cliff | -112 to -28  | wall of streets, 15 m                  |
| Shoulder   | -28 up       | about 50 m, then your hill             |

- Inside a bend the shelf swells into a spur, and a hollow tower stands on it.
- Outside the bend the shelf pinches out and the two cliffs become one sheer
  face. I measured 13 street floors on one upright line there.
- Every 40 to 70 m the wall breaks: a stair street, a waterfall or bare rock.
  That stops it reading as one long block.

**Each stretch of wall belongs to one district,** from one break to the next. So
when a district goes dark, one clear stroke of light goes out, and it can be
seen from the highest roof.

## Two warnings from my own mistakes

- Stairs that follow the smooth slope float above ground cut into shelves. Leave
  the slope uncut under a long stair (`STAIRS` in `ground.py`).
- Bridge ends need a solid block of wall, not a stack of homes.
  Mine missed until each one had its own (`kind 'bridge'` in the `WALL` table).

# The 40 places of the missions: can he walk there?

From the start square, on foot: no lift, no ladder, no climbing.

- **City:** 2a702791, joined from commit 1a5efcaf on 22 December. It also holds
  the stairs helper's tunnel, quay and 13 ways, which are not on main yet.
- **Walker:** `tools/join/walk.py` of 30009301. Bare rock over 52 degrees is
  closed, single steps go up to half a metre. Closed at 40 degrees it gives the
  same 40 answers.
- **Count:** 19 yes, 14 cut off, 3 without a floor, 4 not drawn.
- **Main:** a city from main alone had 13 yes (c0908e8c, commit 82d3bfbe). It is
  older than the pass to Gold Street (a33ce874), which opens numbers 37 to 40.
- The game's own body has walked none of these ways yet.
- "Yes" means at least one floor of the place, or half the ground under its
  roofs. The numbers say how many of its floors he reaches.

To check again: `walk.py`, then `floors.py`, in a joined city.

|  # | Place                        | Missions   | On foot | Floors    |
|---:|------------------------------|------------|---------|----------:|
|  1 | Start square                 | 1 15       | yes     | 150 / 151 |
|  2 | Night Market, upper hall     | 1 2        | yes     |   32 / 32 |
|  3 | Night Market, lower halls    | 1 13 19    | yes     |   28 / 28 |
|  4 | Station                      | 2 19       | NO      |  no floor |
|  5 | Terminus in the rock         | 2 19       | NO      | not drawn |
|  6 | Red Door, stair street       | 3 4 5 7 8  | yes     |     5 / 5 |
|  7 | Red Door, rooms              | 6          | NO      |   0 / 100 |
|  8 | Red Door, roof               | 5          | NO      |    0 / 12 |
|  9 | Black Streets                | 3 11       | NO      |   0 / 684 |
| 10 | Flooded hall                 | 4          | NO      |    0 / 44 |
| 11 | Hum Street, cable galleries  | 5          | yes     |    2 / 48 |
| 12 | Hum Street, switch hall      | 5          | yes     |    ground |
| 13 | Company lift                 | 7          | NO      | not drawn |
| 14 | Changing room                | 7          | NO      |     0 / 1 |
| 15 | Temple Street                | 8          | yes     |    5 / 16 |
| 16 | Burial wall and stair        | 8          | yes     |   29 / 29 |
| 17 | Riverside, last street       | 9          | yes     |     1 / 2 |
| 18 | Foundry and its yard         | 10         | yes     |    5 / 42 |
| 19 | Gate and hearth              | 10         | yes     |    ground |
| 20 | Pump pit                     | 11         | NO      |     0 / 4 |
| 21 | First Station, walkway       | 12 13      | NO      |    0 / 14 |
| 22 | Goodnight Bridge, deck       | 13         | yes     |   15 / 15 |
| 23 | Goodnight Bridge, studio     | 13 19      | NO      |    0 / 13 |
| 24 | White Wards, clinics         | 14         | yes     | 109 / 133 |
| 25 | Hanging Village              | 15         | NO      |   0 / 179 |
| 26 | The Carp                     | 15         | NO      |    0 / 25 |
| 27 | Cold ledge                   | 15         | NO      |    0 / 19 |
| 28 | Kite Roofs, ridge            | 16         | yes     |   28 / 35 |
| 29 | Beach                        | 16         | yes     |     4 / 5 |
| 30 | Ballroom                     | 17         | NO      |    0 / 16 |
| 31 | Cells                        | 17         | NO      |  no floor |
| 32 | Footbridge                   | 17         | NO      |     0 / 2 |
| 33 | Last lawn                    | 17         | NO      |     0 / 6 |
| 34 | New Tower, floor 40          | 18         | NO      |  no floor |
| 35 | Water main                   | 19         | NO      | not drawn |
| 36 | Storm doors                  | 9 19 20    | NO      | not drawn |
| 37 | Last street of all           | 20         | yes     |     3 / 3 |
| 38 | Stairs with two landings     | 20         | yes     |  96 / 104 |
| 39 | Highest roof                 | 20         | yes     |   10 / 10 |
| 40 | Engine Row                   | 20         | yes     |   19 / 19 |

## What is missing, whose it is, and how far it is

"Drawn" means drawn only: not walked in a joined city, not tested.

**Skeleton helper**

- 4 Station: floors, and a stair from its back door to the platform. Drawn.
- 5 Terminus: the hall behind the market, its floor at -24. Drawn.
- 13 Company lift and 36 storm doors: of these two and the two above, three are
  said to be drawn. Which one is not, is open.

**Stairs helper**

- 10 Flooded hall: a footbridge from the spur at -58 to the Drum's landing. It
  was in this city, but without its steps. Mended, waits for the next build.
- 14 Changing room: a stair from Kite Row to the staff roof. The same fault,
  mended.
- 20 Pump pit: steps from the Drum's stair to the ring round the pit. Not drawn.
- 21 First Station: a tunnel to the quay under the Black Streets. It was solid
  rock in this city. Mended. It needs number 9 to reach the start.
- 23 Studio: a stair from the arch. The same fault as 10, mended.
- 30 Ballroom: a stair from Kite Row to the garden. The same fault, mended.
  Above it the way goes on over the upper helper's garden stair.

**Helper for the stairs under the city**

- 9 Black Streets: a stair in the cut slope from the gate at -186 down to the
  quay at -237, and stairs between their seven levels. Being drawn.

**Upper helper**

- 25 Hanging Village: the path from the wall stair at 83. Being drawn.
- 26 The Carp: a terrace to Gold Street. Being drawn.
- 27 Cold ledge: a way from the Carp's level and from a wall stair. Being drawn.
- 31 Cells: their floors and a way in. Being drawn.
- 32 Footbridge, 33 last lawn: they hang on the garden stair. Being drawn.
- 35 Water main: its stair. Being drawn.

**Waits for the owner's yes**

- 7 and 8 Red Door, rooms and roof: whether there is to be a way on foot at all.

**Nobody yet**

- 34 New Tower, floor 40: the floor is being drawn, a way in is not.

**Yes, but only just**

- 11 Cable galleries: 2 of 48 floors, over a way that is not on main.
- 17 Riverside: 1 of 2. 18 Foundry: 5 of 42. 15 Temple Street: 5 of 16.
- 29 Beach: over a way that is not on main. The upper helper draws their own.

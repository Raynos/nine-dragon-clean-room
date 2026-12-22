# The 44 places of the missions: can he walk there?

From the start square, on foot: no lift, no ladder, no climbing.

- **City:** 41f59bd6, joined from commit bf7a3b04 on 22 December, with the
  stairs of 8b3836af in it. It also holds two of the stairs helper's ways that
  are switched off on main: the studio's stair and the First Station's tunnel.
- **Walker:** `tools/join/walk.py` of 7641d8a8. A way counts if it is 0.9 m
  clear everywhere; up to 0.15 m less still passes. Bare rock over 52 degrees is
  closed.
- **Count:** 32 yes, 7 cut off, 2 without a floor, 3 not drawn.
- **Main ways:** 8 of 8 by the 0.9 m rule: the lowest street (with the door of
  mission 12 shut), the gorge, the seven rings of the main tower, the highest
  roof, and the four edges of the city. The stricter rule for main ways (stairs
  1.5 m, streets 2 m) is not met yet everywhere.
- **The game's own body has walked none of these ways yet.**
- "Yes" means at least one floor of the place, or half the ground under its
  roofs. The numbers say how many of its floors he reaches.
- The list grew from 40 to 44: the station and the Red Door's stair street are
  told apart from their parts, and mission 4 has its three bridges.

To check again: `walk.py`, then `floors.py`, in a joined city.

|  # | Place                        | Missions   | On foot | Floors    |
|---:|------------------------------|------------|---------|----------:|
|  1 | Start square                 | 1 15       | yes     | 150 / 151 |
|  2 | Night Market, upper hall     | 1 2        | yes     |   32 / 32 |
|  3 | Night Market, lower halls    | 1 13 19    | yes     |   25 / 31 |
|  4 | Station, hall                | 2 19       | yes     |     5 / 5 |
|  5 | Station, platform            | 2 19       | yes     |     3 / 3 |
|  6 | Terminus in the rock         | 2 19       | yes     |   35 / 35 |
|  7 | Red Door, stair street       | 3 4 5 7 8  | yes     |     5 / 5 |
|  8 | Red Door, rooms              | 6          | NO      |   0 / 100 |
|  9 | Red Door, roof               | 5          | NO      |    0 / 12 |
| 10 | Old stair, first shut gate   | 3          | NO      |     0 / 5 |
| 11 | Dark street, its gate        | 3          | yes     |    ground |
| 12 | Three bridges to the Drum    | 4          | NO      | not drawn |
| 13 | Black Streets                | 11         | yes     | 104 / 684 |
| 14 | Flooded hall                 | 4          | yes     |   32 / 44 |
| 15 | Hum Street, cable galleries  | 5          | yes     |    2 / 51 |
| 16 | Hum Street, switch hall      | 5          | yes     |    ground |
| 17 | Company lift                 | 7          | NO      | not drawn |
| 18 | Changing room                | 7          | yes     |     1 / 1 |
| 19 | Temple Street                | 8          | yes     |    5 / 18 |
| 20 | Burial wall and stair        | 8          | NO      |    0 / 17 |
| 21 | Riverside, last street       | 9          | yes     |     1 / 2 |
| 22 | Foundry and its yard         | 10         | yes     |    5 / 45 |
| 23 | Gate and hearth              | 10         | yes     |    ground |
| 24 | Pump pit                     | 11         | yes     |     9 / 9 |
| 25 | First Station, walkway       | 12 13      | NO      |    0 / 14 |
| 26 | Goodnight Bridge, deck       | 13         | yes     |   15 / 15 |
| 27 | Goodnight Bridge, studio     | 13 19      | yes     |    1 / 13 |
| 28 | White Wards, clinics         | 14         | yes     | 109 / 133 |
| 29 | Hanging Village              | 15         | yes     |  46 / 187 |
| 30 | Carp                         | 15         | yes     |    3 / 25 |
| 31 | Cold ledge                   | 15         | NO      |    0 / 16 |
| 32 | Kite Roofs, ridge            | 16         | yes     |   28 / 35 |
| 33 | Beach                        | 16         | yes     |     4 / 5 |
| 34 | Ballroom                     | 17         | yes     |   16 / 16 |
| 35 | Cells                        | 17         | NO      |  no floor |
| 36 | Footbridge                   | 17         | yes     |     1 / 2 |
| 37 | Last lawn                    | 17         | NO      |     0 / 6 |
| 38 | New Tower, floor 40          | 18         | NO      |  no floor |
| 39 | Water main                   | 19         | NO      | not drawn |
| 40 | Storm doors                  | 9 19 20    | yes     |    ground |
| 41 | Last street of all           | 20         | yes     |     3 / 3 |
| 42 | Stairs with two landings     | 20         | yes     |  72 / 104 |
| 43 | Highest roof                 | 20         | yes     |   10 / 10 |
| 44 | Engine Row                   | 20         | yes     |   19 / 19 |

## What is missing, and whose it is

"Drawn" means drawn only: not walked in a joined city, not tested.

**Under helper**

- 8 and 9 Red Door, rooms and roof: front door, stair and rooms. Drawn.
- 10 First shut gate: the old stair down to it, from the lobby of the Red Door
  block. Drawn. The gate itself stays shut, the story wants it so.
- 20 Burial wall and stair: reached in the city before, but only through a gap
  narrower than 0.9 m. Where it is narrow is not looked up yet.

**Skeleton helper**

- 12 Three bridges to the Drum: they stand. What is missing is room to land on
  them: a stretch without walls and roof (first part on main since 70436653).
- 17 Company lift: not drawn.

**Stairs helper**

- 12 The same bridges: 4 m of open rail on both sides. Drawn.
- 14 Flooded hall: he gets down two stairs to its edge, not into it. There the
  water is 0.65 m deep. The stairs' feet go up to the floor's height. Drawn.
- 25 First Station: the tunnel to the quay under the Black Streets. The quay is
  reached, the tunnel not. Off on main.
- 27 Studio: a stair from the arch, walked. Off on main until it has been in
  the storm with the arch as it is braced now.

**Upper helper**

- 31 Cold ledge: a way from the Carp's level or from a wall stair.
- 35 Cells: their floors and a way in.
- 37 Last lawn: the way over from the footbridge.
- 38 New Tower, floor 40: the floor and the inner stair.
- 39 Water main: not drawn.

**Yes, but only just**

- 14 Flooded hall: the 32 floors are the homes round it, not the hall's own.
- 15 Cable galleries: 2 of 51 floors. 21 Riverside: 1 of 2. 36 Footbridge:
  1 of 2. 19 Temple Street: 5 of 18. 22 Foundry: 5 of 45. 30 Carp: 3 of 25.
- The whole Drum hangs on one place that is 0.78 m clear, between two plank
  roads at (198, -147, 157). A person stands in the way there. The under helper
  has moved them; not on main yet.

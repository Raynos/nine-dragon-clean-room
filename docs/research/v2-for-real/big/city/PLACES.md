# The 44 places of the missions: can he walk there?

From the start square, on foot: no lift, no ladder, no climbing.

- **City:** a47db13b, joined from commit 91a1ffce on 22 December, midday. It
  also holds the four links of af1bf42e, and two of the stairs helper's ways
  that are switched off on main: the studio's stair and the First Station's
  tunnel.
- **Walker:** `tools/join/walk.py` of 7641d8a8. A way counts if it is 0.9 m
  clear everywhere; up to 0.15 m less still passes. Bare rock over 52 degrees is
  closed.
- **Count:** 36 yes, 7 cut off, 1 not drawn.
- **Main ways:** 8 of 8 by the 0.9 m rule: the lowest street (with the door of
  mission 12 shut), the gorge, the seven rings of the main tower, the highest
  roof, and the four edges of the city. The stricter rule for main ways (stairs
  1.5 m, streets 2 m) is not met yet everywhere.
- **The game's own body** has walked one of these ways: the porters' stair of
  the station (5), from the hall to the platform and back, 12 times out of 12,
  with the game's fix c14137d4.
- "Yes" means at least one floor of the place, or half the ground under its
  roofs. The numbers say how many of its floors he reaches.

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
|  8 | Red Door, rooms              | 6          | NO      |   0 / 151 |
|  9 | Red Door, roof               | 5          | NO      |    0 / 17 |
| 10 | Old stair, first shut gate   | 3          | NO      |     5 / 5 |
| 11 | Dark street, its gate        | 3          | yes     |    ground |
| 12 | Three bridges to the Drum    | 4          | yes     |     3 / 3 |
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
| 30 | Carp                         | 15         | yes     |     2 / 2 |
| 31 | Cold ledge                   | 15         | NO      |    0 / 16 |
| 32 | Kite Roofs, ridge            | 16         | yes     |   28 / 35 |
| 33 | Beach                        | 16         | yes     |     4 / 5 |
| 34 | Ballroom                     | 17         | yes     |   16 / 16 |
| 35 | Cells                        | 17         | yes     |    5 / 10 |
| 36 | Footbridge                   | 17         | yes     |     1 / 2 |
| 37 | Last lawn                    | 17         | NO      |     0 / 6 |
| 38 | New Tower, floor 40          | 18         | yes     |     3 / 3 |
| 39 | Water main                   | 19         | yes     |   12 / 12 |
| 40 | Storm doors                  | 9 19 20    | yes     |    ground |
| 41 | Last street of all           | 20         | yes     |     3 / 3 |
| 42 | Stairs with two landings     | 20         | yes     |  72 / 104 |
| 43 | Highest roof                 | 20         | yes     |   10 / 10 |
| 44 | Engine Row                   | 20         | yes     |   19 / 19 |

## What is missing, and whose it is

"Drawn" means drawn only: not walked in a joined city, not tested.

**Under helper**

- 8 and 9 Red Door, rooms and roof: no way in from the street yet.
- 10 First shut gate: all five floors of the old stair are reached. The spot
  right before the gate, at (179, -166, 33), is not.
- 20 Burial wall and stair: a gap of 0.28 m in the floor before its first
  landing, at (-139, -140, 3). Up to 0.2 m counts as floor.
- 17 Company lift: not drawn. (Skeleton helper.)

**Stairs helper**

- 14 Flooded hall: the stairs now go down to its own floor, but the walker
  counted the joint at their foot as too narrow. Closed in af1bf42e, not walked
  again yet.
- 25 First Station: the tunnel to the quay under the Black Streets. Still cut
  off with the tunnel in the city. Off on main.
- 27 Studio: a stair from the arch, walked. Off on main until it has been in
  the storm with the arch as it is braced now.

**Upper helper**

- 31 Cold ledge: a way from the Carp's level or from a wall stair.
- 37 Last lawn: the footbridge ran into a rib of rock at (233, 172, -106). A
  new footbridge goes round it. Drawn.

**Yes, but only just**

- 14 Flooded hall: the 32 floors are the homes round it, not the hall's own.
- 15 Cable galleries: 2 of 51 floors. 21 Riverside: 1 of 2. 36 Footbridge:
  1 of 2. 19 Temple Street: 5 of 18. 22 Foundry: 5 of 45.
- The whole Drum hangs on one place that is 0.78 m clear, between two plank
  roads at (198, -147, 157), if nobody has widened it since commit 91a1ffce.

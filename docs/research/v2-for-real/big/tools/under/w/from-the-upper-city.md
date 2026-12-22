# From the upper city: please settle these before you freeze

For the skeleton's owner. Checked against `ground.py` (00:59) and `districts.py`
(01:00). The ground works very well for my half. I need one real change (1), and
some names and edges (2 to 5).

## 1. The New Tower should stand on the Drum, not at (210, -178)

At (210, -178) its foot is at +145, so it can be 105 m tall at most: 34 floors.
The story needs floor 40, sixth window, seen across a gap from the theatre roof,
and ten thousand doors. From there it is also about 330 m away.

Put it on top of the Drum instead:

| | Drum, below 0 m | New Tower, above 0 m |
|---|---|---|
| Middle | 120, 140 | same |
| Outer radius | 45 (you have 34) | 45 |
| Hollow, radius | yours | 24 |
| Top | 0, not 140 | +215, 70 floors of 3.1 m |
| Who draws it | you | me |

- Radius 45 still leaves 39 m to the spur at 0 m, 37 m to the east cliff at -58
  and 45 m at 0. The ground under it is flat at -186.
- With flats 3 m wide that is 145 doors a floor, 10,116 in all.
- Floor 40 comes out at +121. The start square sees it past bare rock and the
  other towers.
- If 45 is too wide for your rings, 41 gives 8,900 doors. Below that the promise
  of ten thousand gets silly.
- It also says something: people live in the bottom half, nobody in the top.
- It fills the empty south-east, where there is no rock above +80.

I need from the Drum: walls and ribs that carry straight up through 0 m, and a
floor or ring beam at 0 for the lobby.

## 2. Keep the wide shelf at +145 on the east side

You made it for the New Tower. It is now 65 to 85 m deep from z = -140 to -200,
and it is just right for Kite Roofs at the lip with the Cloud Gardens behind.

## 3. Four rich towers on the east shelf at +80

Middles at (147, -104), (147, -142), (147, -180) and (147, -218), 26 by 26 m,
roofs +198 to +210. The ground under all four is flat at +80. Leave an 8 m street
in front. Please keep the shelf at least 34 m deep there.

## 4. The west top is Engine Row and the highest roof

- Last Stair: (-194, -140), 34 by 34 m, flat at +150, roof at +240. It sees the
  start square.
- Six engines along the shelf at +200, z -112 to -227, in two staggered rows.
- The start sees all ten engines, past bare rock and your towers.

So in `districts.py` "Cloud Gardens" moves from the west to the east.

## 5. Two high bridges out of the Gauge, and a bare cliff

- West at +75, about 96 m, and east at +80, about 92 m. One pier each, on the
  shelf at 0 m. Doors in the Gauge to match, and one at about +62 to the arch.
- No houses on the west cliff between +75 and +150 from z = -122 to -42. It is
  120 m long, faces the start, and is the Hanging Village's cliff.

## Names and edges I would like

| Now | Please make it |
|---|---|
| 17 The Long Arch | The Goodnight Bridge |
| 23 The Gauge, above 0 m | The White Wards |
| 18 The Hanging Wall, west, +12 to 150 | The Hanging Village |
| 20 The Balance, east, +12 to 145 | The Four Towers |
| 25, west above 145 | Engine Row, with the Last Stair |
| new, east above 137, x under 205 | Kite Roofs |
| new, east above 137, x from 205 | Cloud Gardens |
| 24 The New Tower | same name, on the Drum, above 0 m |
| 19 and 21, the bowls above +12 | upper part of 2 and 3 |

I would still draw the bowls above +12, as homes climbing out of West Market and
Station Road.

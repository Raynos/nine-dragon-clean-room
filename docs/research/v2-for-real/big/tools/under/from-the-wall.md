# From the Great Wall: the two ideas for the skeleton

For the skeleton's owner. Code is in `../hill/`. `v4_head.py` is the ground,
`v4_body.py` the pieces, `city.py` the two joined. Metres, x east, y up, z south,
0 = the start height. Boxes in my data are given by the middle of the foot, not
the middle of the box, and yaw turns x towards +z: at yaw a, the long side points
along (cos a, sin a) in x,z. Yours is the other way round, so flip the sign.

**Not proved yet.** No collapse test has been run on any of this. My only
finished check: no upright piece outside the towers and big bridges has less than
half its foot on rock or on another piece. I have pictures of an earlier state,
in `docs/research/v2-for-real/big/hill/first/`.

## 1. The wall that wraps round you

One rule makes it: every wall point is a distance and an angle from the point the
river bends round. That point is **outside** the cube.

| What                    | Where in the code | Value                      |
|-------------------------|-------------------|----------------------------|
| Centre of the bend      | `BEND`            | x 0, z 330 (80 m south)    |
| Foot of the wall        | `FOOT`            | 350 m from it              |
| Water                   | `BANK`, `WATER`   | 228 to 266 m from it       |
| Quay, where towers stand| `WATER` to `FOOT` | 84 m wide                  |
| Where each cliff stands | `EDGE`, `TOPS`    | metres behind the foot     |
| Height at a point       | `hillside(x,z)`   | one truth for all houses   |

Metres behind the foot at which the rock reaches each street height:

| Angle   | -150 | -75 |  0 | +75 | +150 | +200 |
|---------|-----:|----:|---:|----:|-----:|-----:|
| -37 deg |    0 |  30 | 80 | 118 |  150 |  186 |
| -15     |   12 |  42 | 72 | 120 |  158 |  196 |
| 0       |    0 |  34 | 66 | 118 |  152 |  188 |
| +15     |   22 |  50 | 74 | 110 |  160 |  200 |
| +37     |   -3 |  22 | 27 |  32 |   86 |  142 |

So the 0 m street runs, as x,z: (-240,-26) (-160,-63) (-80,-82) (0,-86) (80,-84)
(160,-28) (240,39). The middle is up to 125 m deeper than the ends.

**What makes it work**

- The cliffs are big and few: 75 m each, with streets 30 to 50 m deep between.
  I tried even 25 m steps twice. Both read as "nice hill".
- It fills three sides of the view because the wall covers 48 degrees each way.
- `far_height()` in `scene.py` carries the same table on outside the cube to 74
  degrees each way, so there is no seam at the edge.
- `great_wall()` lays straight lengths between angles about 5.5 degrees apart,
  then calls `plot()` for each house. House fronts stand 13 m out from the rock.
- East of 26 degrees the ledges shrink to 5 m and three cliffs become one, 225 m
  high (`SHEER`). It is the best climbing face and the thinnest city.

**What breaks it**

- Bend centre further than about 450 m from the wall: it looks flat.
- Bend centre inside the cube: the ends close and the river has no way in or out.
- Less than about 115 m between the wall's foot and the far bank: a tower 112 m
  across no longer fits.
- Anything on the far bank above -50 m in front of the wall hides the river and
  the towers. That was my mistake in picture 1.
- Windows spread evenly over it: the cliffs vanish. It needs bare rock running
  the full height, lit street edges, and roofs at odd heights.

**If only one side can bend:** keep the radius near 420 m at 0 m height, and at
least 35 degrees each side of where the player looks. That is enough to wrap.

## 2. The train on legs over the open tower

The tower is `TOWERS['Lantern Well']`; the bridge is part 2 of `valley_bridges()`.

| What                             | Value                                 |
|----------------------------------|---------------------------------------|
| Tower centre                     | x -94, z 46                           |
| Open mouth, outer wall           | radius 34, radius 49                  |
| Rim street                       | -25 m, 13 m wide                      |
| Track                            | +25 m, dead straight along z 46       |
| Truss under the track            | 6 m deep, 8 m wide                    |
| Feet of the four raking legs     | 41 m each side of centre, on the rim  |
| Tops of the legs                 | 15 m each side of centre, at +18      |
| Legs                             | 2.4 m square, in pairs 6 m apart      |
| Upright posts beside each foot   | 2.4 m square, -25 to +19              |
| Spans over the mouth             | 26, 30, 26 m                          |
| Spans on to the next support     | 55 m west, 53 m east                  |

The legs lean 32 degrees off upright. They push outwards on the rim, so the ring
must be one closed band there. Do not cut a gate in the ring right under a foot.

**What the player sees.** Eye at (-224, 1.75, -30.5), looking at (60, -14, 40),
64 degrees wide. The tower is 151 m away. Its rim is 27 m below the eye, so you
look down into the lit mouth. The track is 23 m above the eye, so the train
crosses the sky. The next tower stands behind, taller, with the same train
running through it.

**What breaks it**

- Rim above the eye: no view in. Rim more than about 45 m below: just a hole.
- Track less than 35 m above the rim: the legs vanish and it looks like a lid.
- Eye nearer than about 90 m: the legs leave the frame. Further than 170 m: the
  people on the rim stop reading.
- A roof between eye and tower higher than the street. Keep that wedge clear.
- A bend in the track over the mouth: the pairs of legs no longer line up.

**In your layout.** I read your files of 00:45. Your train already passes over
the Drowned Well: rim -62, track -28, so 34 m apart, on the south-west side. For
this view the rim wants to be about -25 and the track about +25, with the start
90 to 170 m off. Raising the well's rim to -25 and the line to +25 does it. If
the line must stay low, put the start's best view on a lower street instead.

## 3. What the upper city will need from the skeleton

Please freeze these, or tell me what they are:

1. The rock height at every x,z above 0 m, as a function I can call.
2. Every tower top above +12 m: centre, radii, rim height, and the gates.
3. The track, the cable car and the arched bridge: line, height and width.
4. Where the main stair and lifts cross +12 m, and how wide each is.
5. One solid spot on the high side for the highest roof: at least 34 by 34 m of
   rock at +150 or higher, close enough to the edge to look down on the start.
6. A round space for the New Tower: 100 m across, standing on rock or on the
   valley floor, seen from the start, with its top at about +200.
7. The wedges of view I must not build in.

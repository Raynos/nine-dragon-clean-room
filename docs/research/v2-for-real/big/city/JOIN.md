# One city out of three parts

The skeleton, the under city and the upper city, joined and checked as one. **No collapse
test has been run on the joined city yet.** Everything below is about shapes, and about
which pieces a test has seen.

## How to join

```
JOIN_DIR=<a folder in your scratch space> tools/join/join.sh
```

It takes two to three minutes. If a file is broken because somebody is in the middle of an
edit, the last good city stays. `versions.json` says which version of every file went in,
and which tester. Then, with the same `JOIN_DIR`:

| Script        | What it says                                               |
|---------------|------------------------------------------------------------|
| `clash.py`    | pieces inside each other, blocked streets, filled air,     |
|               | pieces with no way to the rock, floors inside the rock     |
| `untested.py` | pieces that no collapse run sees                           |
| `parts.py`    | cuts the city into tests without cutting a structure       |
| `page.py`     | writes the lists below                                     |
| `togame.py`   | the city as one file for the game, piece for piece         |

## Rules for these lists

- **MUST** means that the collapse test of that part does not start before its list is
  empty.
- Being on a run list is not a pass. It only means that a test looks at the piece.
- Mended things disappear at the next join. Strike them off when you have saved the file.
- What you leave on purpose goes under "Left on purpose", with the reason.
- Positions are x, y, z in metres, with the start at 0.

## Left on purpose

- The small houses round the start square stand on the hall's roof. They cover part of
  its floor, and do no harm there.
- The New Tower stands in the space kept for it on the Drum.

## The lists

<!-- lists: written by tools/join/page.py -->

Joined 04:43, city `1e72fc5e`: 13534 skeleton, 64 band, 13816 under, 5297 upper pieces.

### Skeleton

**MUST. In no collapse run** (4)

- [ ] `spur bridge 39.seat`: 2 pieces, such as `spur bridge 39.seat0`
- [ ] `spur bridge `: 7 pieces, such as `spur bridge 39.arch`
- [ ] `spur bridge 72.seat`: 2 pieces, such as `spur bridge 72.seat0`
- [ ] `spur bridge 130.seat`: 2 pieces, such as `spur bridge 130.seat0`

**MUST. Left out by the export** (2)

- [ ] `gauge`: 7 pieces, such as `gauge.deep9`
- [ ] `lantern`: 9 pieces, such as `lantern.deep15`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (5)

- [ ] `lantern.market`: 1, the first at (2, -150, 4)
- [ ] `lantern.rim.0`: 32, the first at (50, -36, 9)
- [ ] `gauge.rim.0`: 24, the first at (29, 106, -136)
- [ ] `well.rim.0`: 24, the first at (-94, -62, 126)
- [ ] `drum.rim.0`: 32, the first at (163, -5, 144)

**Pieces inside each other** (22)

- [ ] `d.hearth` and `line.W1` at (-96, -175, 5): 817 m3, 4.0 m deep
- [ ] `d.nextlow` and `line.E2` at (146, -46, 7): 628 m3, 4.8 m deep
- [ ] `rise.Ebowl5` and `u.lastlawn` at (238, 158, -63): 592 m3, 5.2 m deep
- [ ] `d.nextlow` and `rise.Ebowl2` at (158, -49, 4): 494 m3, 6.7 m deep
- [ ] `d.gate` and `line.W1` at (-93, -175, 8): 339 m3, 2.6 m deep
- [ ] `rise.Ebowl3` and `station-1` at (182, 10, -16): 184 m3, 2.7 m deep
- [ ] `arch` and `d.redu0` at (126, -5, -53): 100 m3, 2.1 m deep
- [ ] `rise.Egorge5` and `u.gardenA` at (234, 157, -116): 25 m3, 1.3 m deep
- [ ] `station1` and `zero.E27` at (178, 0, 11): 19 m3, 0.3 m deep
- [ ] `station-1` and `zero.E31` at (165, 0, -16): 14 m3, 0.3 m deep
- [ ] `station-1` and `zero.E30` at (167, 0, -12): 12 m3, 0.3 m deep
- [ ] `dam.end` and `zero.Erow.0` at (95, -2, -210): 11 m3, 1.7 m deep
- [ ] `line.E3` and `station1` at (184, 1, 9): 10 m3, 1.6 m deep
- [ ] `line.E3` and `station-1` at (184, 1, -10): 10 m3, 1.6 m deep
- [ ] `d.coffin.15.8` and `high.W` at (-94, -6, -147): 10 m3, 0.7 m deep
- [ ] `station1` and `zero.E26` at (179, 0, 15): 8 m3, 0.3 m deep
- [ ] `rise.Ebowl4` and `u.lastlawn` at (223, 138, -45): 8 m3, 0.8 m deep
- [ ] `arch` and `u.gold23` at (-172, 75, -68): 7 m3, 0.8 m deep
- [ ] `rise.Egorge5` and `u.footbridge.a` at (233, 170, -101): 6 m3, 2.2 m deep
- [ ] `d.court` and `line.W2` at (-143, -72, 10): 5 m3, 0.9 m deep
- [ ] `rise.Egorge4` and `u.rink` at (158, 80, -103): 3 m3, 0.5 m deep
- [ ] Less than 3 m3 each, 23 pairs: `rise.Wbowl4` with `u.carphall`, `rise.Ebowl5` with
  `u.footbridge.b`, `station-1` with `zero.E32`, `d.kit0` with `zero.W37`,
  `rise.Egorge4` with `u.kite row23`, `rise.Egorge4` with `u.kite row24`, `d.kit0` with
  `zero.W39`, `d.kit1` with `zero.W40`, `d.kit0` with `zero.W40`, `line.E2` with
  `station1`, `line.E2` with `station-1`, `d.kit0` with `zero.W38`, `d.kit1` with
  `zero.W41`, `rise.Egorge4` with `u.richA`, `d.redu0` with `zero.E38`, `d.coffin.15.7`
  with `high.W`, `d.coffin.15.5` with `high.W`, `d.coffin.15.6` with `high.W`, `cable
  top` with `u.kite row12`, `d.line1` with `zero.W33`, `d.line2` with `zero.W35`, `cable
  top` with `u.kite row11`, `d.kit1` with `zero.W42`

**Not reached on foot from the start square** (14)

- [ ] `gauge`: 336 floors cut off, on 325 separate pieces of ground, y -186 to 128
- [ ] `lantern`: 275 floors cut off, on 18 separate pieces of ground, y -150 to -36
- [ ] `drum`: 220 floors cut off, on 19 separate pieces of ground, and 32 with no room
  to stand, y -186 to -5
- [ ] `prow`: 221 floors cut off, on 9 separate pieces of ground, and 9 with no room to
  stand, y -168 to -24
- [ ] `well`: 167 floors cut off, on 15 separate pieces of ground, y -186 to -62
- [ ] `rise.Wgorge`: 52 floors cut off, on 23 separate pieces of ground, y -186 to 200
- [ ] `rise.Egorge`: 50 floors cut off, on 21 separate pieces of ground, y -186 to 205
- [ ] `rise.Ebowl`: 44 floors cut off, on 20 separate pieces of ground, and 6 with no
  room to stand, y -186 to 205
- [ ] `rise.Wbowl`: 44 floors cut off, on 19 separate pieces of ground, y -186 to 150
- [ ] `rise.Earm`: 32 floors cut off, on 14 separate pieces of ground, y -186 to 80
- [ ] `land`: 26 floors cut off, on 25 separate pieces of ground, y -150 to 70
- [ ] `rise.Warm`: 26 floors cut off, on 11 separate pieces of ground, y -186 to -18
- [ ] `arch`: 14 floors cut off, on 1 separate pieces of ground, y 88 to 88
- [ ] `rail`: 11 floors cut off, on 5 separate pieces of ground, y 28 to 28

**Streets with less than 1.2 m left** (5)

- [ ] `rise.Ebowl2.0.0.street` and 3 more at (158, -58, 11): 0.0 of 5 m left beside
  `d.nextlow.homes`
- [ ] `rise.Ebowl5.0.0.street` and 3 more at (234, 145, -60): 0.0 of 5 m left beside
  `u.lastlawn.body0`
- [ ] `zero.E31` and 1 more at (165, 0, -16): 0.0 of 8 m left beside `station.base-1`
- [ ] `zero.E27` and 2 more at (177, 0, 10): 0.0 of 8 m left beside `station.base1`
- [ ] `u.footbridge.a` at (233, 172, -103): 0.7 of 2 m left beside
  `rise.Egorge5.0.1.wall`

**No touching way to the rock** (1)

- [ ] `spur bridge 72.seat1` at (-3, -80, 82), said to stand on `prow.5.floor2.0`

**Floors inside the rock, with no room cut** (1)

- [ ] `prow.1.floor1.4` and 22 like it at (-14, -150, 129): up to 6.7 m in

### The band at 0 m (skeleton)

**Pieces inside each other** (9)

- [ ] `rise.Ebowl3` and `station-1` at (182, 10, -16): 184 m3, 2.7 m deep
- [ ] `station1` and `zero.E27` at (178, 0, 11): 19 m3, 0.3 m deep
- [ ] `station-1` and `zero.E31` at (165, 0, -16): 14 m3, 0.3 m deep
- [ ] `station-1` and `zero.E30` at (167, 0, -12): 12 m3, 0.3 m deep
- [ ] `dam.end` and `zero.Erow.0` at (95, -2, -210): 11 m3, 1.7 m deep
- [ ] `line.E3` and `station1` at (184, 1, 9): 10 m3, 1.6 m deep
- [ ] `line.E3` and `station-1` at (184, 1, -10): 10 m3, 1.6 m deep
- [ ] `station1` and `zero.E26` at (179, 0, 15): 8 m3, 0.3 m deep
- [ ] Less than 3 m3 each, 3 pairs: `station-1` with `zero.E32`, `line.E2` with
  `station1`, `line.E2` with `station-1`

**Streets with less than 1.2 m left** (2)

- [ ] `zero.E31` and 1 more at (165, 0, -16): 0.0 of 8 m left beside `station.base-1`
- [ ] `zero.E27` and 2 more at (177, 0, 10): 0.0 of 8 m left beside `station.base1`

**No touching way to the rock** (4)

- [ ] `ferry house.0` at (0, 3, -228), said to stand on `dam.12.5`
- [ ] `ferry house.0.eave` at (0, 6, -228), said to stand on `ferry house.0`
- [ ] `ferry house.1` at (0, 9, -228), said to stand on `ferry house.0.eave`
- [ ] `ferry house.1.eave` at (0, 12, -228), said to stand on `ferry house.1`

**In space the skeleton keeps** (6)

- [ ] `ferry house.0` at (0, 3, -228): 4.4 m into dam crest street
- [ ] `square.e5` at (26, 9, 139): 2.9 m into landing road SE
- [ ] `station.house1` at (166, 18, 12): 2.0 m into line legs 146
- [ ] `station.house-1` at (166, 18, -14): 2.0 m into line legs 186
- [ ] `station.house-1` at (166, 18, -14): 2.0 m into line legs 146
- [ ] `station.house1` at (166, 18, 12): 2.0 m into line legs 186

### Under city

**MUST. Left out by the export** (1)

- [ ] `d.legs`: 12 pieces, such as `d.legs.haunch1`

**Pieces inside each other** (9)

- [ ] `d.hearth` and `line.W1` at (-96, -175, 5): 817 m3, 4.0 m deep
- [ ] `d.nextlow` and `line.E2` at (146, -46, 7): 628 m3, 4.8 m deep
- [ ] `d.nextlow` and `rise.Ebowl2` at (158, -49, 4): 494 m3, 6.7 m deep
- [ ] `d.gate` and `line.W1` at (-93, -175, 8): 339 m3, 2.6 m deep
- [ ] `arch` and `d.redu0` at (126, -5, -53): 100 m3, 2.1 m deep
- [ ] `d.line2` and `u.carp` at (-191, 9, -18): 50 m3, 0.8 m deep
- [ ] `d.coffin.15.8` and `high.W` at (-94, -6, -147): 10 m3, 0.7 m deep
- [ ] `d.court` and `line.W2` at (-143, -72, 10): 5 m3, 0.9 m deep
- [ ] Less than 3 m3 each, 13 pairs: `d.kit0` with `zero.W37`, `d.kit0` with `zero.W39`,
  `d.kit1` with `zero.W40`, `d.kit0` with `zero.W40`, `d.kit0` with `zero.W38`, `d.kit1`
  with `zero.W41`, `d.redu0` with `zero.E38`, `d.coffin.15.7` with `high.W`,
  `d.coffin.15.5` with `high.W`, `d.coffin.15.6` with `high.W`, `d.line1` with
  `zero.W33`, `d.line2` with `zero.W35`, `d.kit1` with `zero.W42`

**Not reached on foot from the start square** (39)

- [ ] `d.black`: 289 floors cut off, on 181 separate pieces of ground, and 47 with no
  room to stand, y -239 to -199
- [ ] `d.coffin`: 207 floors cut off, on 87 separate pieces of ground, y -169 to -7
- [ ] `d.block`: 106 floors cut off, on 41 separate pieces of ground, y -55 to -8
- [ ] `d.slot`: 100 floors cut off, on 61 separate pieces of ground, and 4 with no room
  to stand, y -176 to -9
- [ ] `d.fos`: 76 floors cut off, on 14 separate pieces of ground, and 1 with no room to
  stand, y -186 to -120
- [ ] `d.spam`: 75 floors cut off, on 48 separate pieces of ground, y -119 to -56
- [ ] `d.spa`: 72 floors cut off, on 11 separate pieces of ground, y -186 to -126
- [ ] `d.spr`: 63 floors cut off, on 13 separate pieces of ground, y -186 to -120
- [ ] `d.fosm`: 63 floors cut off, on 34 separate pieces of ground, y -110 to -60
- [ ] `d.spau`: 61 floors cut off, on 44 separate pieces of ground, y -49 to -10
- [ ] `d.tie`: 61 floors cut off, on 61 separate pieces of ground, y -172 to -137
- [ ] `d.foum`: 60 floors cut off, on 34 separate pieces of ground, y -133 to -69
- [ ] `d.humm`: 59 floors cut off, on 54 separate pieces of ground, y -121 to -56
- [ ] `d.fosu`: 54 floors cut off, on 36 separate pieces of ground, y -55 to -11
- [ ] `d.fouu`: 47 floors cut off, on 38 separate pieces of ground, y -65 to -11
- [ ] `d.sprm`: 44 floors cut off, on 25 separate pieces of ground, y -112 to -58
- [ ] `d.kit`: 42 floors cut off, on 6 separate pieces of ground, y -70 to -15
- [ ] `d.temn`: 38 floors cut off, on 20 separate pieces of ground, y -140 to -70
- [ ] `d.humu`: 36 floors cut off, on 26 separate pieces of ground, y -46 to -11
- [ ] `d.red`: 30 floors cut off, on 11 separate pieces of ground, y -186 to -126
- [ ] `d.temb`: 30 floors cut off, on 5 separate pieces of ground, y -186 to -140
- [ ] `d.spru`: 28 floors cut off, on 19 separate pieces of ground, y -51 to -12
- [ ] `d.lid`: 27 floors cut off, on 1 separate pieces of ground, y -185 to -185
- [ ] `d.fou`: 25 floors cut off, on 9 separate pieces of ground, y -186 to -140
- [ ] `d.courtup`: 24 floors cut off, on 4 separate pieces of ground, y -97 to -70
- [ ] `d.redm`: 16 floors cut off, on 8 separate pieces of ground, y -126 to -58
- [ ] `d.tem`: 16 floors cut off, on 8 separate pieces of ground, y -140 to -70
- [ ] `d.redu`: 15 floors cut off, on 5 separate pieces of ground, y -58 to -14
- [ ] `d.switchup`: 15 floors cut off, on 3 separate pieces of ground, y -149 to -126
- [ ] `d.cofq`: 14 floors cut off, on 3 separate pieces of ground, y -186 to -173
- [ ] `d.yard`: 12 floors cut off, on 9 separate pieces of ground, y -173 to -146
- [ ] `d.legs`: 12 floors cut off, on 1 separate pieces of ground, y -173 to -173
- [ ] `d.court`: 12 floors cut off, on 1 separate pieces of ground, y -110 to -110
- [ ] `d.sump`: 12 floors cut off, on 1 separate pieces of ground, y -169 to -169
- [ ] `d.duck`: 12 floors cut off, on 12 separate pieces of ground, y -184 to -184
- [ ] `d.switch`: 9 floors cut off, on 1 separate pieces of ground, y -156 to -156
- [ ] `d.hearth`: 6 floors cut off, on 1 separate pieces of ground, y -160 to -160
- [ ] `d.last`: 6 floors cut off, on 3 separate pieces of ground, y -150 to -140
- [ ] `d.terrace`: 5 floors cut off, on 1 separate pieces of ground, y -58 to -58

**Streets with less than 1.2 m left** (1)

- [ ] `rise.Ebowl2.0.0.street` and 3 more at (158, -58, 11): 0.0 of 5 m left beside
  `d.nextlow.homes`

**In air that must stay clear** (1)

- [ ] `d.lid.deck0` at (-82, -186, 48), 1.0 m into the fall and its mouth

**No touching way to the rock** (6)

- [ ] `d.arc0.arch` at (-46, -185, -160), said to stand on `d.arc0.foot0`,
  `d.arc0.foot1`
- [ ] `d.arc0` at (-46, -182, -160), said to stand on `d.arc0.arch`
- [ ] `d.arc2.arch` at (-50, -185, -82), said to stand on `d.arc2.foot0`, `d.arc2.foot1`
- [ ] `d.arc2` at (-50, -182, -82), said to stand on `d.arc2.arch`
- [ ] `d.arc3.arch` at (-66, -185, -36), said to stand on `d.arc3.foot0`, `d.arc3.foot1`
- [ ] `d.arc3` at (-66, -182, -36), said to stand on `d.arc3.arch`

**In space the skeleton keeps** (19)

- [ ] `d.nextlow.homes` at (154, -42, 11): 9.0 m into line legs 146
- [ ] `d.nextlow.homes` at (154, -42, 11): 6.3 m into cross street
- [ ] `d.hearth.rib2.0` at (-97, -164, -5): 5.0 m into line legs -95
- [ ] `d.lid.arch0` at (-97, -192, 51): 4.7 m into the gate and its stair
- [ ] `d.gate.head` at (-101, -164, 8): 3.6 m into line legs -95
- [ ] `d.block.posta1` at (182, -56, 41): 3.5 m into Red Door block and its gap
- [ ] `d.lid.foot0.-1` at (-66, -218, 46): 2.3 m into the open mouth of the buried river
- [ ] `d.bars.6` at (-79, -187, 41): 2.2 m into the open mouth of the buried river
- [ ] `d.bars.7` at (-79, -187, 45): 2.0 m into the gate and its stair
- [ ] `d.line1.foot-1` at (-173, -2, -14): 1.2 m into line legs -179
- [ ] `d.legs.pier2.foot` at (49, -186, -142): 1.1 m into landing gauge E-149
- [ ] `d.courtup0.2.3.homesa` at (-137, -73, 14): 1.0 m into line legs -146
- [ ] `d.humm0.0.7.needlea` at (84, -66, -66): 0.8 m into the great arch, east leg -1
- [ ] `d.slot12.4.0.pegb` at (-173, -13, 12): 0.7 m into line legs -179
- [ ] `d.rest0.ledge` at (-66, -222, 16): 0.7 m into the open mouth of the buried river
- [ ] `d.rest1.ledge` at (-66, -204, 18): 0.7 m into the open mouth of the buried river
- [ ] `d.lid.deck13` at (-70, -186, 148): 0.7 m into landing well S-86
- [ ] `d.lid.deck11` at (-63, -186, 133): 0.7 m into landing road SW
- [ ] `d.switch.b0` at (74, -175, -61): 0.6 m into landing lantern E-72

### Upper city

**MUST. In no collapse run** (1)

- [ ] `u.roofwalk`: 28 pieces, such as `u.roofwalk0`

**MUST. Floors that are only drawn: make them real, or put a rail and take them out of
the walkable list** (5)

- [ ] `u.beach.sand`: 1, the first at (-215, 112, -200)
- [ ] `u.laststair.flight0`: 72, the first at (-186, 150, -128)
- [ ] `u.kite0.ridge`: 7, the first at (186, 173, -221)
- [ ] `u.mover.flight0`: 16, the first at (127, 2, -79)
- [ ] `u.new.top0`: 32, the first at (154, 181, 143)

**Pieces inside each other** (8)

- [ ] `rise.Ebowl5` and `u.lastlawn` at (238, 158, -63): 592 m3, 5.2 m deep
- [ ] `d.line2` and `u.carp` at (-191, 9, -18): 50 m3, 0.8 m deep
- [ ] `rise.Egorge5` and `u.gardenA` at (234, 157, -116): 25 m3, 1.3 m deep
- [ ] `rise.Ebowl4` and `u.lastlawn` at (223, 138, -45): 8 m3, 0.8 m deep
- [ ] `arch` and `u.gold23` at (-172, 75, -68): 7 m3, 0.8 m deep
- [ ] `rise.Egorge5` and `u.footbridge.a` at (233, 170, -101): 6 m3, 2.2 m deep
- [ ] `rise.Egorge4` and `u.rink` at (158, 80, -103): 3 m3, 0.5 m deep
- [ ] Less than 3 m3 each, 7 pairs: `rise.Wbowl4` with `u.carphall`, `rise.Ebowl5` with
  `u.footbridge.b`, `rise.Egorge4` with `u.kite row23`, `rise.Egorge4` with `u.kite
  row24`, `rise.Egorge4` with `u.richA`, `cable top` with `u.kite row12`, `cable top`
  with `u.kite row11`

**Not reached on foot from the start square** (57)

- [ ] `u.E3c`: 70 floors cut off, on 23 separate pieces of ground, and 33 with no room
  to stand, y 6 to 80
- [ ] `u.E3a`: 68 floors cut off, on 23 separate pieces of ground, and 34 with no room
  to stand, y 6 to 80
- [ ] `u.laststair`: 76 floors cut off, on 11 separate pieces of ground, and 25 with no
  room to stand, y 150 to 240
- [ ] `u.W5j`: 49 floors cut off, on 33 separate pieces of ground, and 30 with no room
  to stand, y 155 to 191
- [ ] `u.mover`: 44 floors cut off, on 32 separate pieces of ground, and 20 with no room
  to stand, y 2 to 80
- [ ] `u.W3a`: 39 floors cut off, on 9 separate pieces of ground, and 15 with no room to
  stand, y 8 to 75
- [ ] `u.carp`: 43 floors cut off, on 6 separate pieces of ground, and 2 with no room to
  stand, y 19 to 75
- [ ] `u.v`: 0 floors cut off, on 0 separate pieces of ground, and 41 with no room to
  stand, y 84 to 141
- [ ] `u.tower road`: 39 floors cut off, on 1 separate pieces of ground, y 80 to 80
- [ ] `u.W3d`: 32 floors cut off, on 24 separate pieces of ground, and 5 with no room to
  stand, y 7 to 75
- [ ] `u.fan row`: 33 floors cut off, on 1 separate pieces of ground, y 150 to 150
- [ ] `u.E4f`: 22 floors cut off, on 8 separate pieces of ground, and 11 with no room to
  stand, y 89 to 121
- [ ] `u.vplank`: 20 floors cut off, on 20 separate pieces of ground, and 12 with no
  room to stand, y 84 to 140
- [ ] `u.new`: 32 floors cut off, on 8 separate pieces of ground, y 169 to 215
- [ ] `u.kite row`: 28 floors cut off, on 1 separate pieces of ground, y 145 to 145
- [ ] `u.roofwalk`: 28 floors cut off, on 26 separate pieces of ground, y 17 to 181
- [ ] `u.W3b`: 15 floors cut off, on 8 separate pieces of ground, and 12 with no room to
  stand, y 8 to 75
- [ ] `u.clE37s`: 25 floors cut off, on 24 separate pieces of ground, y 3 to 80
- [ ] `u.clE320s`: 23 floors cut off, on 22 separate pieces of ground, and 2 with no
  room to stand, y 3 to 80
- [ ] `u.gold`: 24 floors cut off, on 1 separate pieces of ground, y 75 to 75
- [ ] `u.clE422s`: 21 floors cut off, on 19 separate pieces of ground, y 83 to 145
- [ ] `u.clE427s`: 21 floors cut off, on 20 separate pieces of ground, y 83 to 145
- [ ] `u.goldlip`: 20 floors cut off, on 5 separate pieces of ground, y 82 to 82
- [ ] `u.engine row`: 19 floors cut off, on 1 separate pieces of ground, y 200 to 200
- [ ] `u.lastlawn`: 16 floors cut off, on 3 separate pieces of ground, and 2 with no
  room to stand, y 154 to 172
- [ ] `u.W5k`: 13 floors cut off, on 13 separate pieces of ground, and 5 with no room to
  stand, y 158 to 200
- [ ] `u.richA`: 17 floors cut off, on 2 separate pieces of ground, y 162 to 197
- [ ] `u.climb`: 16 floors cut off, on 9 separate pieces of ground, y 5 to 75
- [ ] `u.clW55s`: 16 floors cut off, on 13 separate pieces of ground, y 153 to 200
- [ ] `u.clW56s`: 16 floors cut off, on 15 separate pieces of ground, y 153 to 200
- [ ] `u.goldS`: 6 floors cut off, on 1 separate pieces of ground, and 9 with no room to
  stand, y 75 to 75
- [ ] `u.studio`: 3 floors cut off, on 3 separate pieces of ground, and 10 with no room
  to stand, y 95 to 107
- [ ] `u.ledgeN`: 10 floors cut off, on 1 separate pieces of ground, y 56 to 56
- [ ] `u.gardenA`: 9 floors cut off, on 2 separate pieces of ground, and 1 with no room
  to stand, y 153 to 162
- [ ] `u.ledge`: 9 floors cut off, on 1 separate pieces of ground, y 56 to 56
- [ ] `u.vpath`: 9 floors cut off, on 1 separate pieces of ground, y 76 to 84
- [ ] `u.clE318h`: 0 floors cut off, on 0 separate pieces of ground, and 9 with no room
  to stand, y 14 to 67
- [ ] `u.clE324h`: 0 floors cut off, on 0 separate pieces of ground, and 9 with no room
  to stand, y 7 to 67
- [ ] `u.clE331h`: 0 floors cut off, on 0 separate pieces of ground, and 9 with no room
  to stand, y 7 to 66
- [ ] `u.clE424h`: 0 floors cut off, on 0 separate pieces of ground, and 8 with no room
  to stand, y 87 to 133
- [ ] `u.kite`: 7 floors cut off, on 1 separate pieces of ground, y 173 to 173
- [ ] `u.clE35h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 14 to 60
- [ ] `u.clE39h`: 0 floors cut off, on 0 separate pieces of ground, and 7 with no room
  to stand, y 26 to 67
- [ ] `u.W5i`: 5 floors cut off, on 5 separate pieces of ground, and 1 with no room to
  stand, y 154 to 175
- [ ] `u.clW31h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 34 to 67
- [ ] `u.clW311s`: 6 floors cut off, on 6 separate pieces of ground, y 3 to 19
- [ ] `u.clW422h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 109 to 141
- [ ] `u.clW57h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 156 to 191
- [ ] `u.clE332h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 8 to 53
- [ ] `u.clE59h`: 0 floors cut off, on 0 separate pieces of ground, and 6 with no room
  to stand, y 152 to 192
- [ ] `u.beach`: 5 floors cut off, on 2 separate pieces of ground, y 112 to 112
- [ ] `u.clW317h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 34 to 66
- [ ] `u.clW43h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 109 to 141
- [ ] `u.clW51h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 164 to 190
- [ ] `u.clW52h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 157 to 190
- [ ] `u.clE34h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 40 to 67
- [ ] `u.clE423h`: 0 floors cut off, on 0 separate pieces of ground, and 5 with no room
  to stand, y 94 to 121

**Streets with less than 1.2 m left** (2)

- [ ] `rise.Ebowl5.0.0.street` and 3 more at (234, 145, -60): 0.0 of 5 m left beside
  `u.lastlawn.body0`
- [ ] `u.footbridge.a` at (233, 172, -103): 0.7 of 2 m left beside
  `rise.Egorge5.0.1.wall`

**Floors inside the rock, with no room cut** (5)

- [ ] `u.W5j3.0.3.over` at (-244, 158, -79): up to 3.6 m in
- [ ] `u.W5j3.1.3.street` at (-244, 163, -79): up to 3.6 m in
- [ ] `u.W5j3.1.3.over` at (-244, 169, -79): up to 3.6 m in
- [ ] `u.W5j3.2.3.street` at (-244, 176, -80): up to 2.8 m in
- [ ] `u.W5j3.2.3.over` at (-245, 182, -80): up to 2.8 m in

**In space the skeleton keeps** (1)

- [ ] `u.carp.0.0.pier` at (-177, 9, -40): 3.3 m into W gate

<!-- end of lists -->

## How the whole city will be tested

The city is made of separate structures that share nothing but rock. Only four are large:
the main tower with the hall and the railway, the Gauge with the great arch, the Drum with
the New Tower, and the west tower with its road. `parts.py` cuts the city into 13 tests.
No structure is split, and each piece is counted once, with all that carries it and all
that rests on it. Every joint between two owners is inside a test. Small structures that
touch a tested one stand beside it, and are counted in a test of their own.

**What this leaves out:** what separate structures do together to the same rock. That gets
a hand sum of the pressure under neighbours that share a foot. Wind that lifts light roofs
and awnings is in no tester either, and gets a hand rule: uplift against weight and ties.

# What real buildings weigh, and what holds them up

The [collapse tester](collapse-test.md) decides what stands. It treats a whole
building as one lump with a weight and a strength, and until now both were its
author's judgement. This page finds real figures and checks the tester's
against them.

**How to read the marks**

- **[S]** sourced: I read the page or document.
- **[I]** sourced, index only: the page would not load, or I saw the figure only
  in a search result. Check before relying on it.
- **[D]** derived: worked out here from sourced numbers.
- **[J]** judgement.

This is game design, not engineering advice. 1 MPa is 1,000 kPa. A pressure of
10 kPa is about one tonne on each square metre. C40 means concrete that crushes
at 40 MPa in the standard test.

## The short answer

1. **Ordinary flats are about right.** The tester uses 5.0 kN/m3 and 1,600 kPa.
   Real walled flats come out at 4.1 to 5.3 kN/m3 and 1,500 to 2,000 kPa [D].
2. **The megastructure is too heavy.** The tester uses 6.5 kN/m3. Real very tall
   towers come out at 3 to 5 [D]. Its strength is fair, but not for the reason
   given: real towers have about 8.5% of their plan solid, not 16%, and stronger
   concrete.
3. **Plain concrete frames are missing.** Real ones have only 1.1 to 2.2% of
   the plan in columns [S]. They are about a quarter as strong as walled flats.
   Shops on open legs, offices and most cheap blocks belong here.
4. **Old, poor concrete is weaker than the tester's walled city.** Measured
   figures from a block whose columns crushed give about 210 kPa. The tester
   uses 540 [D].
5. **Highcliff was drawn too thin.** Its real plan is as stiff as a box 15.3 m
   by 41.5 m, not 12.6 by 40 [D]. Drawn right, it stands at 93% with no need to
   double its strength.
6. **The tester is probably strict on slim towers.** Two real ones land at 80 to
   142% when I use my best estimate of their true strength. Both stand.
7. **The averages hide the worst column.** In the one block measured column by
   column, the worst carried 1.7 times the mean [D]. Keep the average low.
8. **The present game's answer does not change.** With real figures its building
   mass still loses 99% as good flats, and 1.1 to 1.3% as a megastructure.

## 1. The two numbers that decide everything

A lump needs a weight per m3 and a strength over its whole plan. Both come from
things that are published:

- **Weight per m3 = weight of one m2 of floor / storey height.** 15 kN/m2 at 3 m
  a storey is 5.0. The same floor at 4 m a storey is 3.75.
- **Strength over the plan = share of the plan that is solid x strength of the
  material.** The tester takes 0.67 of the concrete grade. So 6% of C40 gives
  0.06 x 0.67 x 40 = 1.6 MPa.

Divide strength by weight and you get the height at which a straight tower
crushes its own foot, before any wind:

| Kind | Tester now | From real figures |
|---|---|---|
| Walled flats | 320 m | 290 to 390 m |
| Plain frame | none | about 110 m |
| Frame and core | none | about 230 m |
| Old, poor frame | 104 m | 50 to 70 m |
| Very tall tower | 660 m | 860 to 960 m |
| Brick, cement mortar | 92 m | 120 m |
| Brick, lime mortar | none | 60 m |

All [D]. Real buildings stop far below these, because of wind, uneven load and
safety margins.

## 2. Weight and solid structure, by height

Weights count the building plus its people unless a note says otherwise.
"Solid" is wall and column as a share of the ground or typical floor. Notes and
links are below the tables. Foot pressure is the average over the whole plan.

| Storeys | Type | kN/m2 of floor | Foot, kPa | Solid |
|---|---|---|---|---|
| 5 | brick | 14 to 16 (a) | 70 to 80 | not found |
| 5 | frame | 12 to 14 (b) | 60 to 70 | 1.1 to 2.2% (c) |
| 10 | frame | 12 to 14 (b) | 120 to 140 | 1.1 to 2.2% (c) |
| 10 | walled flats | 11 to 16 | 110 to 160 | 5.8 to 7.9% (c) |
| 15 | walled flats | 10.5 (d) | 158 | 6.3% (d) |
| 16 | brick | 9.9 (e) | 158 | 15% (e) |
| 17 | steel frame | 7.0 (e) | 120 | 1% or less (f) |
| 30 | frame and core | 12 to 16 (b) | 360 to 480 | 1.8 to 6.6% (c) |
| 30 | walled flats | 13 to 16 (b) | 390 to 480 | 6.0 to 9.6% (c) |
| 41 to 47 | flats | about 11 (g) | 458 to 505 | not found |
| 60 | all concrete | 18, bare (l) | 1,090, bare | not found |
| 73 | walls | 17 (h) | 1,260 | 8.4% (h) |
| 85 | tube, core | 22 (i) | 1,960 | 8.5% (i) |
| 100+ | core, giant columns | 16 (j) | not found | 6.7% (j) |
| 102 | old steel frame | 13 to 16 (k) | not found | not found |
| 110 | steel tube | 4.7, bare (k) | 420, bare | 2% (k) |

The same rows as weight per m3, which is what the tester wants. No source
publishes this by height, so all of it is [D]. Where a row above gives a range
from a rule, I took 3.0 m a storey for homes and 3.5 m for offices [J].

| Type | kN/m3 | Tester |
|---|---|---|
| Brick, 5 storeys | 4.7 to 5.3 | 6.5 |
| Brick, 16 storeys (Monadnock) | 2.4 to 2.6 | 6.5 |
| Concrete frame, 5 to 10 storeys | 4.0 to 4.7 | none |
| Walled flats, 15 storeys (Alto Rio) | 4.1 | 5.0 |
| Walled flats by the Chinese rule | 4.3 to 5.3 | 5.0 |
| Frame and core, 30 storeys | 3.4 to 4.6 | none |
| Highcliff, 73 storeys (estimate) | 5.0 | 6.5 |
| 432 Park, 85 storeys (estimate) | 4.6 | 6.5 |
| Empire State | 3.1 | 3.0 (steel) |

**Notes**

- **(a)** 17 brick buildings of 4 to 6 storeys in an open
  [material data set][HEER]: middle value 1,448 kg/m2, most between 1,067 and
  1,928. That is 14.2 kN/m2 empty [D from their file]. I added up to 2 for
  people [J].
- **(b)** The commentary to China's tall-building code: 12 to 14 for frames and
  frames with walls, 13 to 16 for walls and tubes, dead plus live. I could not
  open the code. An [engineer's page][JGJ] quotes it, and a second search result
  agreed [I].
- **(c)** A [survey of 34 finished Chinese designs][GAO], section 3 [S].
  Its frames are 29 to 40 m tall. I found no share for a 5-storey one, so that
  row borrows theirs.
- **(d)** Alto Rio, Chile, 38 m tall: 8.62 dead and 1.92 live, from the [US
  report on the 2010 earthquake][NIST], table A-8 [S]. It has 162.8 m of wall
  0.2 m thick on a 515 m2 floor, so 6.3% [D].
- **(e)** Chicago's Monadnock (north half) and Old Colony. A [1948 survey of
  measured foundations][PECK] gives 3,300 and 2,500 lb per square foot over the
  whole plan [S]. The Monadnock's 15% and its 1.83 m walls at street level are
  in [Arnold][ARN] [S]. Sources give its height as 60.1 or 65.6 m [I].
- **(f)** Arnold's figure for steel frames of 10 to 20 storeys [S].
- **(g)** Four towers in Kuala Lumpur: [458 to 505 kPa][KL] on top of a shared
  podium [S]. The podium itself adds 167 kPa for 12 floors.
- **(h)** Highcliff, section 5. The weight is my estimate [J]. The share is
  scaled off the approved plan, give or take 15% [D].
- **(i)** 432 Park Avenue, section 5. Storeys are 4.72 m, which is why the
  weight per m2 looks high [D].
- **(j)** Weight: Burj Khalifa, 500,000 t empty [I] over 309,473 m2, is 15.8.
  [Ping An][PING], 620,000 t over 378,600 m2, is 16.1 [D]. Share: [Shanghai
  Tower][SHT], a core 30 m square with outer walls 1.2 m thick [S], plus eight
  columns of 5 x 3 m [I], on a floor 82.2 m across [D].
- **(k)** Empire State: [365,000 US tons][ESB] [S]. Published floor areas run
  from 209,000 to 260,000 m2, hence the range. Willis Tower: 222,500 US tons
  over 423,638 m2 [I]. That weight equals its steel plus its concrete, so it is
  the bare structure [D]. The 2% is [I]. The Empire State's volume, used for its
  weight per m3, is 37 million cubic feet [I].
- **(l)** Structure only, from the formula below [D].

### A formula for concrete towers

45 real concrete towers of 22 to 85 floors fit one line, called Dar's formula in
a [2010 paper][DAR] [S]: concrete in m3 per m2 of floor = (37.2 + 0.62 x number
of floors) / 100.

| Floors | Concrete, m3 per m2 | Structure alone, kN/m2 |
|---|---|---|
| 22 | 0.51 | 12.5 |
| 30 | 0.56 | 13.7 |
| 40 | 0.62 | 15.2 |
| 60 | 0.74 | 18.2 |
| 85 | 0.90 | 22.0 |

The last column is [D] at 24.5 kN/m3. The spread is wide, about 0.24 either way.
It gives more than the Chinese rule, which already includes people. So for tall
concrete towers take the upper end of any range.

- A 60-storey tower [designed by leading engineers for a comparison][LCA] needs
  about 129,000 t of structure in concrete, and about half that as a steel frame
  round a concrete core [D from the paper's table 1].
- About 58% of the structure's weight is in the floors, not the walls and
  columns [S][DAR].

### What the two leads really say

- **deQo** ([200 buildings, MIT][DEQO]): 500 to 1,500 kg per m2 of floor [S].
  This is structure only, so add finishes, partitions and people. The text does
  not split it by height.
- **The 301 records** are now 910 in the [open file][HEER]. Middle values for
  all materials in concrete buildings, by my own count:

| Storeys | kg per m2 | Buildings |
|---|---|---|
| 4 to 6 | 1,207 | 25 |
| 7 to 9 | 1,265 | 8 |
| 10 to 15 | 1,045 | 13 |
| 16 to 30 | 1,246 | 5 |
| 31 to 60 | 1,143 | 8 |

Weight per m2 hardly changes with height here [D]. These sets are small, and
some of the tall ones count only concrete and bars. One Hong Kong block of 30
storeys is much heavier, at 2,020 kg/m2.

## 3. How much of the ground plan is solid

The best source is a [survey of 34 finished designs][GAO] in China, posted on
an engineer's blog [S]. I read its tables as pictures.

| Type | Count | Height | Lowest | Middle | Highest |
|---|---|---|---|---|---|
| Frame | 7 | 29 to 40 m | 1.1% | 1.55% | 2.2% |
| Frame with core or walls | 12 | 34 to 99 m | 1.8% | 3.7% | 6.6% |
| Walled flats | 15 | 38 to 102 m | 5.7% | 7.3% | 11.5% |

- **Second source for walls.** Chilean walled flats hold about [6%][CH] [S].
  Alto Rio works out at 6.3% [D].
- **Second source for frames.** [An Indian teaching note][IITK] gives 2 to 4%
  for modern concrete frames, and about 2% if only weight was thought of [S].
  The Konya block in section 4 has 60 columns of 0.3 x 0.9 m on a 714 m2 floor,
  so 2.3% [D].
- **Height barely matters.** Walled flats over 80 m average 7.7%, and those
  under 60 m average 6.7% [D]. I expect stronger concrete makes up the rest [J].
- **Old masonry is far more solid.** St Peter's in Rome is 25%, Chartres 15%,
  the Taj Mahal 50% [S][ARN].
- **I found no real tower with 16% solid.** That is the tester's megastructure
  share. The nearest are poor, crooked plans of walled flats at 10 to 11.5%.
- **The Turkish lead is not a survey.** The [study][TURK] giving 1.5 to 2% wall
  for 20 to 40 storeys ran computer models, and counts only the earthquake walls
  added to frames [S]. Do not use it for whole buildings.

## 4. What it took to break real ones

I found no whole building that was crushed on purpose by adding weight. The
nearest things are full-size walls crushed in a laboratory, and buildings that
fell under their own weight.

### Full-size brick walls

The US Bureau of Standards crushed [168 brick walls][NBS], 1.8 m long and about
2.7 m high, in 1929 [S].

| Mortar, workmanship | Crushed at |
|---|---|
| Lime, ordinary | 2.0 MPa |
| Cement and lime, ordinary | 4.1 MPa |
| Cement, ordinary | 4.6 MPa |
| Careful work, all kinds | 6.2 to 19.7 MPa |

The tester's 5 MPa for solid brick is fair for cement mortar. For a building
15% solid, 4.1 MPa gives 610 kPa, and the tester uses 600 [D]. With lime mortar
it should be 300.

### Buildings that failed under their own weight

| Building | What gave way | Outcome |
|---|---|---|
| Civic Tower, Pavia, 1989 | rubble-filled walls | all fell |
| Zumrut, Konya, 2004 | weak columns | all fell |
| Dostlar, Konya, 2010 | four basement columns | stood |
| Rana Plaza, 2013 | columns, weak concrete | all fell |
| Space, Medellin, 2013 | columns | one tower fell |

- **Pavia.** 12.3 m square, 78 m tall, about 900 years old. It [weighed
  120,000 kN][PAV] on walls 2.8 m thick [S]. That is 1.1 MPa on average in the
  wall and 790 kPa over the plan [D]. The worst spot held 1.7 to 2.0 MPa, and
  samples broke at 1.5 to 3.5 [S]. Slow creep over centuries did the rest.
- **Zumrut.** 11 storeys, 36 m. The design asked for 16 MPa concrete, and
  [samples gave 8][ZUM] [S]. One ground column was dug out at 25 x 70 cm on
  top but only 25 x 40 at its foot. In the study's model, crushing one column
  put 20% more on its neighbour. Most were already near their limit, so all of
  them went. 92 people died.
- **Dostlar.** 9 storeys. Basement concrete tested at [4.5 to 14.7 MPa, mean
  8.6][METU] [S]. Under the design load, ground columns used 57% of their
  strength on average, and the worst 98% [D from its table B.2]. Four crushed
  one night. The building stood, with people still living in it. A fifth
  column crushed later, because the emergency props were put in the wrong place.
- **Rana Plaza.** Its concrete held [2,300 psi where 3,500 was needed][RANA],
  so 16 MPa against 24. It had permission for 6 storeys and got 9 [S].
- **Space.** 27 storeys. The [investigators][SPACE] found that its own weight
  came close to what the columns could carry at all [S, summary only].

**Slow crushing.** The Dostlar study says concrete lasts for ever below about
75% of its quick-test strength, and fails in time above about 80% [S]. So in the
game anything over 75% is a building that is already dying. That is a good place
for cracks, props and groaning.

**What healthy buildings carry.** Walls in Chilean towers mostly hold 10 to 15%
of their concrete's strength. In the 2010 earthquake, walls holding 28 to 45%
crushed. Low load did not save everyone: Alto Rio held only 9 to 14%, and it
fell over [S][NIST].

## 5. Two slim towers to check the tester against

### Highcliff, Hong Kong

- 252.3 m, 73 floors above ground and 7 below, all concrete [S][HC].
- The [approved plan of floors 10 to 33][MP] is public in a museum collection.
  Read off it: two ovals that overlap, each 34.47 m long and **13.38 m wide**,
  and 653.4 m2 of building on each floor [S].
- The map outline has an area of 652 m2, which agrees. It is **18.9 m wide** at
  its narrowest overall and 48.5 m long [D from [OpenStreetMap][OSM]].
- So the famous "20 to 1" belongs to one oval. The whole tower is about 13 to 1.
- A plain box with the same stiffness is **15.3 x 41.5 m** [D]. Use this one.
- What holds it up, scaled off the plan [D, within 15%]: a core wall about 0.6 m
  thick round three lifts, a 1.0 m spine wall, two cross walls of about 0.4 m on
  each side, and edge columns about 0.8 m by 1.2 to 2.6 m. About 55 m2 in all.
- Concrete grade, foundation and true weight: not found.

### 432 Park Avenue, New York

- [28.5 m square and 425.5 m tall][PARK], 1 to 15 [S].
- Seven columns on [each side][ENR], so 24 in all, 4.72 m apart [S]. They are
  1.12 m wide [I] and [1.63 m deep at the bottom][W432], shrinking to 0.51 m.
- The core is 9.1 m square with walls 0.76 m thick at the base [S][W432].
- Slabs 0.25 m thick, 0.46 m near the top. Five outriggers, each two storeys
  tall. Five double floors left open to the wind. Two 660-ton dampers [S][PARK].
- Concrete of 96.5 MPa for the lower 38 storeys and 69 above. Over 53,500 m3 of
  it, with 12,500 US tons of bars [S][PARK].
- So columns and core fill 69 m2 of 812, which is **8.5%** [D].
- Concrete alone is 3.8 kN/m3 of tower. I take 4.6 with everything in it [J].
  That puts 2.0 MPa on the plan and 23 MPa in the columns [D].

### What the tester says about them

I ran a copy of the repaired tester with its Hong Kong typhoon wind. "Strength"
is a multiple of today's megastructure. 100% is where it breaks. The older copy
kept in [tools/collapse](../v2-for-real/big/tools/collapse/) does not have the
repairs. It says 201% for the first row, so do not check slim towers with it.

| Tower | kN/m3 | Strength | Drag | Worst | Result |
|---|---|---|---|---|---|
| Highcliff, 12.6 x 40, as tested | 6.5 | 2.0 | 1.3 | 96% | stands |
| Highcliff, 15.3 x 41.5 | 6.5 | 1.0 | 1.3 | 151% | falls |
| Same | 5.0 | 1.0 | 1.0 | 93% | stands |
| Same, 25% stronger | 5.0 | 1.25 | 1.0 | 77% | stands |
| Same, if C60 at 8.4% | 5.0 | 0.8 | 1.0 | 142% | falls |
| 432 Park, today's figures | 6.5 | 1.0 | 1.3 | 176% | falls |
| 432 Park, true share | 4.6 | 1.28 | 1.3 | 107% | falls |
| Same, 0.55 of the wind | 4.6 | 1.28 | 1.3 | 80% | stands |

- **Shape matters as much as strength.** Highcliff is rounded. The tester's own
  notes give 1.0 for that, and its test used the 1.3 of a square box.
- **There is a cliff edge.** Taking 20% off the strength turns 93% into a tower
  that loses 90% of itself. That is how much these figures matter.
- **The tester looks strict on slim towers.** Real towers are built with a
  margin, so I would expect 50 to 60%, not 80 to 142% [J]. Part of the gap is
  that New York has less wind than Hong Kong (0.55 is my guess), and that the
  tool has no dampers or open floors. Highcliff's concrete grade could close
  the rest. I could not tell which.
- With my figures and no wind at all, both towers stand at 30 to 40%.

### Three more checks

| Building | Drawn as | Worst | What really happened |
|---|---|---|---|
| Dostlar | old frame, 210 kPa, 4.0 | 53% | average 57%, worst 98% |
| Dostlar | `rc_old` as now | 27% | four columns crushed |
| Monadnock | `brick` as now | 66% | stands since 1891 |
| Monadnock | `brick` at 2.6 kN/m3 | 26% | sank over 0.5 m |
| Pavia | `brick` walls, true weight | 23% | fell |

No wind in these. The Dostlar study's percentages use a design load, which is
heavier than real life, so the match is rough. Pavia is the clear miss: 5 MPa is
far too kind to old rubble walls. At 1.5 MPa it would read 75% [D].

## 6. What to change in the tester

Nothing here needs new code. Each piece can already carry its own `weight`,
`strength` and `drag`. Figures are [D] from the sections above, rounded by
judgement.

| Kind | Draw as | `strength` | `weight` | Crush, kPa |
|---|---|---|---|---|
| Walled flats | rc | 1.0 | 5.0 | 1,600 |
| Walled flats, good (7.3%, C40) | rc | 1.2 | 5.0 | 1,900 |
| Frame and core (3.7%) | rc | 0.63 | 4.3 | 1,000 |
| Plain frame (1.6%) | rc | 0.28 | 4.2 | 450 |
| Old, poor frame | rc_old | 0.55 | 4.2 | 300 |
| Very tall, offices (8.5%, C75) | mega | 1.0 | 4.5 | 4,300 |
| Very tall, homes | mega | 1.0 | 5.0 | 4,300 |
| Brick, cement mortar | brick | 1.0 | 5.0 | 600 |
| Brick, lime mortar | brick | 0.5 | 5.0 | 300 |

- **Plain frame.** Columns alone give 420 kPa in C40 and 310 in C30. Bars add
  about 100.
- **Old frame.** 300 is kind. The measured block gives 180 to 220. Keep 540 only
  for a walled-city block you want to be sound.
- **Steel at 3.0** matches the Empire State's 3.1. Bare modern steel towers are
  much lighter: Willis is 1.2 before finishes and people.
- **Old rubble walls** need their own solid material at 1.5 MPa. The tester has
  none. Use `brick` with `strength` 0.3.

### What that does to tower heights

Square towers on rock, full typhoon wind, the same test as the table in
[collapse-test.md](collapse-test.md). First figure keeps under 60%, second is
where it comes down. In metres [D].

| Width | Flats, good | Plain frame | Old frame | Very tall, 4.5 |
|---|---|---|---|---|
| 10 m | 92 / 112 | 44 / 58 | 33 / 46 | 127 / 148 |
| 15 m | 121 / 163 | 49 / 71 | 35 / 53 | 184 / 224 |
| 20 m | 136 / 193 | 53 / 79 | 38 / 57 | 242 / 302 |
| 30 m | 157 / 223 | 57 / 87 | 39 / 62 | 284 / 383 |
| 40 m | 171 / 252 | 59 / 93 | 40 / 64 | 325 / 449 |
| 60 m | 182 / 281 | 61 / 97 | 40 / 67 | 373 / 542 |

The frame columns used 4.0 kN/m3, slightly under the 4.2 above.

- Good flats gain 8 to 16% of working height. Lighter very tall towers gain 14
  to 27% from 20 m wide up, and nothing when thinner: weight is what stops a
  thin tower tipping.
- A plain shaft 60 m wide and 500 m tall now stands, but well over the 60%
  working limit. The hill with towers on it is still the better way to 500 m.
- **Plain frames stop at 45 to 60 m, about 15 to 20 storeys.** Any district that
  wants open ground floors and taller buildings needs a core or walls.

### What that does to the present game

The present game's building mass alone, without its streets, in a copy of the
tester [D]:

| Built as | Crush, kPa | kN/m3 | Lost |
|---|---|---|---|
| Flats, as now | 1,600 | 5.0 | 99.5% |
| Good flats | 1,900 | 5.0 | 98.6% |
| Megastructure, as now | 4,300 | 6.5 | 2.6% |
| Very tall, real weight | 4,300 | 4.5 | 1.1% |
| Same, C60 concrete | 3,400 | 4.5 | 1.3% |

So that verdict is safe. Its shape is the trouble, not the figures.

## 7. Traps in published figures

- **Structure only, or everything?** deQo, Dar's formula and Willis count the
  structure. The Chinese rule and the foundation pressures count people too.
- **US tons are 0.907 tonnes.** Most American tower weights use them.
- **Gross or rentable floor.** 432 Park appears as 38,335 and 65,497 m2.
- **Averages.** A foot pressure over the whole plan hides a column at 15 times
  that pressure. That is normal: 6.5% solid means 15 times.

## Take this

- **A walled block of flats, 15 storeys.** 12 x 40 m, 38 m tall, storeys of
  2.55 m. Walls 0.2 m thick, 163 m of them on each floor. Slab 0.15 m. 6.3%
  solid, 158 kPa at the foot. Alto Rio's real sizes.
- **A frame block, 9 storeys.** 714 m2 a floor, 60 columns of 0.3 x 0.9 m,
  storeys of 3 m, 3.4 m in the basement. 2.3% solid. Dostlar's real sizes.
- **A brick giant, 16 storeys.** 20 m wide, 60 to 66 m tall, walls 1.83 m thick
  at the street and 0.46 m at the top. 15% solid. The street doors become
  tunnels. This is the wall people remember.
- **A slim slab tower.** 15.3 x 41.5 m, 252 m tall, rounded ends, `mega`,
  weight 5.0, drag 1.0. Walls 0.4 to 1.0 m. Right on the edge in a typhoon.
- **A square needle.** 28.5 m square, 24 columns of 1.1 x 1.6 m round the edge,
  core 9.1 m square with 0.76 m walls. Open two storeys to the wind every 12 or
  so floors. Those gaps are ready-made ways through the tower.
- **Giant columns at the foot of a supertall.** Eight of 5 x 3 m (Shanghai) or
  6 x 3.2 m (Ping An). Each is the size of a small room.
- **Rules for drawing a plan.** Ground-floor solid: 1.5% for a frame, 4% for a
  frame and core, 7% for walled flats, 8.5% for very tall towers, 15% for tall
  brick. A 20 m square block of flats then has 28 m2 of wall, or 140 m of wall
  0.2 m thick.
- **A stress ladder to show.** Under 35% healthy. 35 to 60% working hard. 60 to
  75% cracks and props. Over 75% dying [J, from the crushing evidence above].

## Don't take this

- 16% solid as the look of a megastructure. No real one was found.
- 6.5 kN/m3 for tall towers. It wastes height in every district.
- `rc` for a building on open legs or shop columns. It is a frame, and four
  times weaker.
- 1.5 to 2% wall for whole towers, from the Turkish models.
- "20 to 1" for Highcliff's whole body.
- The deQo range as a full weight. It leaves out everything but structure.
- 5 MPa for old rubble or lime walls.
- One strength for the whole height. Real towers shrink their columns: 432 Park
  goes from 1.63 to 0.51 m deep. A break high up should be easier than at the
  foot.

## If one main support were blown out

**What really happened**

- **Dostlar lost four columns and stood.** The rest had room to take the load,
  and a stone wall round the basement helped.
- **Zumrut could not lose one.** The neighbours took 20% more and had no room.
- **Pavia had no second way down.** Four walls were all it had. Once part of
  them crushed, the whole tower followed.

**Worked by hand [D]**

- **432 Park, one column of 24.** Each carries about 2.6% of the tower. Its two
  neighbours go from 36% of their strength to 53%, or 71% at the jolt. It
  stands. The outriggers and core would help further.
- **Walled flats, one wall 5 m long.** That is 1 of 33 m2 of wall, and the rest
  hold about 10% of their strength. It should stand, with a hole in a floor
  or two [J].
- **A plain frame, one inside column.** The floor over it now spans twice as
  far. Expect that bay to come down. The rest stands only if the neighbours
  were under about half load [J].

**Run in the tester.** Towers 20 m square in a full typhoon, no change but the
material. A bomb at a bottom corner, by blast radius, with the share of the
building lost:

| Building | No bomb | 5 m | 8 m | 11 m |
|---|---|---|---|---|
| Flats now, 30 m tall | 0 | 2% | 3% | 4% |
| Plain frame, 30 m | 0 | 2% | 4% | **89%** |
| Old frame, 30 m | 0 | 16% | **97%** | **97%** |
| Flats now, 60 m tall | 0 | 1% | 1% | **99%** |
| Flats, good, 60 m | 0 | 1% | 1% | 2% |
| Plain frame, 60 m | 0 | **97%** | **99%** | **93%** |
| Old frame, 60 m | **98%** | **98%** | **97%** | **98%** |

So the kind of building is a gameplay choice. Walled flats lose a bite,
until the bomb is very big. Frames survive a small bomb when low and fall when
tall. An old frame of 60 m does not
stand at all, which fits: keep those to about 40 m.

## Not found

- A whole building crushed by adding weight until it failed.
- Published weight per m3 by height. Every figure here is worked out.
- China's code in the original. Its commentary is quoted second hand.
- Highcliff's concrete grade, foundation, weight, or walls below floor 10.
- 432 Park's total weight and foundation load.
- Column loads for Space or for Hotel New World (Singapore, 1986).
- Wall share for Hong Kong public housing, for brick blocks of 5 storeys, and
  for any 60 to 100 storey tower beyond the three worked out here.
- Floor areas for the 60 and 120 storey comparison towers.
- Pages that would not load: the Burj Khalifa fact sheet, the Architect's
  Newspaper piece on 432 Park, and a Chinese paper on ground-floor ratios.

## Sources

- [Survey of structural plan density, 34 designs][GAO]
- [Chinese floor weights, quoted from the code commentary][JGJ]
- [Material data set, Heeren and Fishman][HEER], [their file][HEERF]
- [deQo thesis, De Wolf, MIT][DEQO]
- [Dar's formula, Rizk, 2010][DAR]
- [60 and 120 storey comparison, Trabucco and others][LCA]
- [Chile 2010 wall buildings, NIST GCR 14-917-25][NIST], [wall shares][CH]
- [Chicago foundations, Peck, 1948][PECK]
- [Seismic Design Handbook, chapter 6, Arnold][ARN]
- [Structural plan density, IIT Kanpur][IITK]
- [Brick wall tests, 1929][NBS]
- [Pavia tower, Binda and others][PAV]. A [web page][PAVW] gives its size, and
  walls of 1.4 m where the engineers give 2.8.
- [Zumrut][ZUM], [Dostlar][METU], [Rana Plaza][RANA], [Space][SPACE]
- [Kuala Lumpur towers, Phung][KL]
- [Highcliff][HC], [its approved plan][MP], [map outline][OSM]
- 432 Park: [engineers][PARK], [builders][ENR], [general][W432]
- [Shanghai Tower][SHT], [Ping An][PING], [Empire State][ESB]
- [Turkish model study][TURK]

[GAO]: https://studystructural.wordpress.com/2012/12/23/a-survey-on-structural-plan-density/
[JGJ]: https://blog.sina.com.cn/s/blog_9b4886bb010176a1.html
[HEER]: https://www.nature.com/articles/s41597-019-0021-x
[HEERF]: https://github.com/nheeren/material_intensity_db
[DEQO]: https://dspace.mit.edu/handle/1721.1/91298
[DAR]: https://studylib.es/doc/9129011/
[LCA]: https://koreascience.kr/article/JAKO201619036407357.pdf
[NIST]: https://nehrp.gov/pdf/GCR%2014-917-25_RecommendationsforRCWallBuildings_std.pdf
[CH]: https://www.iitk.ac.in/nicee/wcee/article/WCEE2012_5516.pdf
[PECK]: https://www.ideals.illinois.edu/items/4814/bitstreams/18834/data.pdf
[ARN]: http://civilwares.free.fr/The%20Seismic%20Design%20Handbook/Chapter%2006-Architectural%20Consideration.pdf
[IITK]: https://www.iitk.ac.in/nicee/IITK-GSDMA/EBB_001_30May2013.pdf
[NBS]: https://nvlpubs.nist.gov/nistpubs/jres/3/jresv3n4p507_a2b.pdf
[PAV]: https://www.witpress.com/Secure/elibrary/papers/STR03/STR03010FU.pdf
[PAVW]: https://it.wikipedia.org/wiki/Torre_civica_(Pavia)
[ZUM]: https://dergipark.org.tr/download/article-file/318348
[METU]: https://open.metu.edu.tr/bitstream/handle/11511/20548/index.pdf
[RANA]: https://www.thedailystar.net/news/nine-reasons-for-rana-plaza-collapse
[SPACE]: https://www.concrete.org/publications/internationalconcreteabstractsportal/m/details/id/51689322
[KL]: https://www.jstage.jst.go.jp/article/jgssp/2/34/2_VNM-03/_pdf
[HC]: https://www.skyscrapercenter.com/building/highcliff/830
[MP]: https://www.mplus.org.hk/en/collection/objects/tenth-to-thirty-third-floor-plans-highcliff-circa-19982003-happy-valley-hong-kong-ca11-10-1-7/
[OSM]: https://www.openstreetmap.org/way/65257714
[PARK]: https://www.structuremag.org/article/432-park/
[ENR]: https://enr.com/articles/272-team-building-1-397-ft-432-park-avenue-tower-went-to-extremes-to-make-it-white
[W432]: https://en.wikipedia.org/wiki/432_Park_Avenue
[SHT]: http://eeme.ntua.gr/proceedings/8th/Invited_Speakers/PAP_Velivasakis.pdf
[PING]: https://en.wikipedia.org/wiki/Ping_An_International_Finance_Centre
[ESB]: https://www.esbnyc.com/about/facts-figures
[TURK]: https://dergipark.org.tr/en/download/article-file/1273113

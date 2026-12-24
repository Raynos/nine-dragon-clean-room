# Nine Dragon: bigger districts, more ways

> **State:** open, 2026-12-23, 21:10. The ground of all 24 districts is fixed in
> `src/districts/ground.ts` and has its test. South of the square five ways lie open.
> Part of [the open zone](2026-12-22-opus-open-zone-PLAN.md).

The owner, 23 December: the Night Market is tiny and feels claustrophobic; far more content
and far more connections; each district at least about 1% of the cube.

## What was measured

City 878defec, by machine, before any change.

- All 24 districts together were **7.7%** of the cube. One of them had 1%. The Night
  Market had 0.02%.
- Of the cube 36% is rock, 4% houses, 60% air.
- **The city already stands.** It has 620,000 square metres of floors and roofs, and
  218,000 of them hang together on foot. Dressed were 72,000.
- 19 districts of 24 had only one or two neighbours one could walk to.
- Thirteen more ways between districts exist on foot today, through streets that nobody
  has dressed.

So growing is mostly dressing, joining and filling. Little has to be built new, and
nothing that a mission uses has to move.

## The new ground

Together 43% of the cube, and nearly half of all that is not rock. The rest is the gorge:
the long views and the way for the umbrella. The exact boxes are in `ground.ts`.

| District           | Before |  Now | What fills the new space              |
|--------------------|-------:|-----:|---------------------------------------|
| Dragon Gate Square |  0.19% | 1.6% | Five streets south of the square      |
| Night Market       |  0.02% | 1.1% | Eight empty halls below, a square     |
| Temple Street      |  0.13% | 1.4% | Two streets of the bowl, the yard     |
| Red Door           |  0.39% | 2.0% | The street at 192 m, the arch's foot  |
| Hum Street         |  0.06% | 1.9% | The spiral street in the round tower  |
| Station Road       |  0.88% | 2.9% | The north road over the dam           |
| West Market        |  0.59% | 1.8% | Two streets towards the south         |
| Kitchen Line       |  0.25% | 1.6% | The shelves over and under the train  |
| The Well           |  0.69% | 1.7% | The tower's streets, storey by storey |
| New Tower          |  0.17% | 1.1% | Four storeys over the letter walk     |
| Coffin Row         |  0.09% | 2.5% | The streets at 114 and 206 m          |
| Black Streets      |  0.04% | 1.2% | Galleries cut into the rock, both     |
|                    |        |      | sides of the buried river             |
| First Station      |  0.19% | 1.9% | The round hall under the main tower   |
| Riverside          |  0.16% | 1.8% | The valley floor on both banks        |
| The Foundry        |  0.24% | 3.0% | The west arm up to 210 m              |
| Sparrow Town       |  0.04% | 2.2% | The east arm, from 62 to 236 m        |
| Drowned Market     |  1.10% | 1.1% | The Drum's inner streets              |
| Hanging Village    |  0.28% | 2.5% | Shelves and hanging homes to 395 m    |
| White Wards        |  0.13% | 2.0% | The tower's lower turns, its roofs    |
| Goodnight Bridge   |  0.90% | 1.3% | The arch's homes and its west end     |
| The Four Towers    |  0.64% | 2.1% | The roofs between the towers          |
| Kite Roofs         |  0.30% | 1.2% | The street at 395 m, both ways        |
| Cloud Gardens      |  0.09% | 1.2% | Terraces south, along the east edge   |
| Engine Row         |  0.33% | 2.3% | The last street, roofs down to 395 m  |

Black Streets and First Station lie in rock. Their share counts rock too, so their new
rooms have to be cut before they are larger for the player.

## The ways

Every district gets three neighbours or more, by at least two kinds of way. In the
table "stands" means that the floor is there and has to be dressed.

| Row | Between                         | How                       | Today    |
|-----|---------------------------------|---------------------------|----------|
| W1  | Dragon Gate, Station Road       | two walks round the tower | open     |
| W2  | Dragon Gate, New Tower          | the five southern lanes   | open     |
| W3  | Night Market, New Tower         | stair, 226 to 247 m       | to build |
| W4  | Night Market, Foundry           | W7's lift, the back door  | open     |
| W5  | Riverside, Drowned Market       | the low road, 112 m       | stands   |
| W6  | Riverside, Red Door             | the low road, 157 m       | stands   |
| W7  | Night Market, low road          | dyers' lift, 211 to 64 m  | open     |
| W8  | Temple Street, Foundry          | street at 110 m           | stands   |
| W9  | Temple Street, The Well         | the low bridge at 160 m   | to check |
| W10 | Hum Street, White Wards         | the spiral street, 460 m  | stands   |
| W11 | Hum Street, Coffin Row          | the tower's lamp bridge   | open     |
| W12 | First Station, The Well         | lift under the main tower | open     |
| W13 | First Station, Riverside        | stair out of the hall     | open     |
| W14 | Sparrow Town, Station Road      | cliff stair, 444 m        | open     |
| W15 | Sparrow Town, Red Door          | street at 192 m           | open     |
| W16 | Kitchen Line, Station Road      | the north road, the dam   | stands   |
| W17 | Coffin Row, Hanging Village     | two stairs, 206 to 325 m  | built    |
| W18 | Goodnight Bridge, Hanging Vill. | bridge at 338 m, 55 m     | open     |
| W19 | Engine Row, Goodnight Bridge    | stair down to W18         | open     |
| W20 | Engine Row, Cloud Gardens       | cable car over the city   | to build |
| W21 | Kite Roofs, Station Road        | lift, 250 to 395 m        | open     |
| W22 | West Market, Foundry            | stair in the south-west   | to check |

W17 is no street at 396 m, as this table said (that was its length). It is the chain of
public stairs in the gorge's west wall: 206 to 250 m, over the north road (W16), 250 to
325 m, then the gold street and an alley into the village's yards. One piece was missing,
10 m of steps at 206 m.

First Station, Hum Street, Sparrow Town and Engine Row are dead ends today. W10 to W15,
W19 and W20 end that. Dragon Gate gets four neighbours by W1; the Night Market five by W3,
W4 and W7; Temple Street four by W8 and W9.

## How one more street is made

- A district grows by **parts**: one more card with `partOf`, inside its own ground. Each
  part is a street or two and comes and goes by itself, so a phone never holds the whole.
- The city's houses stay. A part brings paving, lamps, shops, signs, stalls and people out
  of the kits that are there. New pictures or models only where nothing fits.
- **A part has a reason to go there:** a gang, a shop, a story, a find, a view or a room,
  at least three of them, and one long view.
- **Main streets are 6 to 8 m wide.** Nothing unseen holds anybody.
- **Cost:** at most 60 draws and 400,000 triangles more in the busiest frame, and at most
  1 MB more to load. Both are measured before a part is opened.
- Whoever moves nothing breaks nothing: the places of missions 1 to 20 stay as they are.

## Order

1. **Links round the start:** W1, W2, then W3, W4, W7 with the Night Market.
2. **The dead ends:** W14, W15 (Sparrow Town), W10, W11 (Hum Street), W19, W20 (Engine
   Row), W12, W13 (First Station).
3. **The first hour's size:** the five southern streets, Temple Street with W8 and W9, Red
   Door, Hum Street.
4. **The small ones:** Black Streets, Sparrow Town, Cloud Gardens, Coffin Row, White Wards.
5. The other ways and the rest of the ground.

Above and below the start stay equal: the work of step 4 is taken in turns from both halves.

## Progress

| Row | Work | State | Evidence or next check |
| --- | --- | --- | --- |
| G1 | The ground of all 24, no overlap | Done | `tests/zone/territory.test.ts` |
| G2 | Open the street of shut stalls | Done | Its walk by keys, on GitHub |
| G3 | Dress the four lanes beside it, with W1 and W2 | Open | Built and open; walks by keys next |
| G4 | Night Market: halls below, north square | Open | Its builder has begun |
| G5 | The four dead ends | Open | Not begun |
| G6 | Temple Street, Red Door and Hum Street at size | Open | Not begun |
| G7 | The small districts at size | Open | Coffin Row's two streets open |

Nobody has yet walked the ways that "stand": the machine has only followed their floors.

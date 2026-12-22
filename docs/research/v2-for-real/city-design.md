# V2 Nine Dragon City, for real: the design of the place

**The recommendation in one line:** stop building a stack and build a hill. A
rock mountain on the north, a gorge on the south that people have filled and
built over, and tall houses packed along streets that stand on one or the
other.

**The shape in one line:** three streets across a hill, one long stair down the
middle, one bridge beside it.

**The corrected sheet for the owner:**
(scratch, not kept) design-look/look-1b.png

**The film, 59 seconds:**
(scratch, not kept) design-look/look-1.mp4

How to read this: **[file]** means I checked it in the repo or in a picture.
**[model]** means I measured it on a rough 1 m grid sketch of this layout.
**[judgement]** means it is my design opinion. The sketch tests shape, sun,
drops and sightlines. It is not a generator, and nobody should build the city
from it. "Before" means my first sketch, not today's game. This is the third
pass. It answers the review in plan-critic.md.

Coordinates are in metres in the 500 m cube: x runs east, z runs south, the
origin is the middle, and height is 0 to 500. Today's y = 0 is height 250.

---

## 1. Diagnosis

### What the pictures show [file]

I compared the day mockups with the owner's screenshots 02 to 08 and 11 to 17.

| In the mockups                     | In the game                     |
| ---------------------------------- | ------------------------------- |
| Walls meet the floor on both sides | Floors end in rails and air     |
| One street, 8 to 12 m wide         | Decks, 20 to 40 m wide          |
| One straight leg to one lit thing  | Many decks at odd heights       |
| Shop doors open on the street      | Blank edges, doors far away     |
| Stairs sit between buildings       | Stairs hang between decks       |
| Bridges run wall to wall           | Bridges run deck to deck        |
| The floor is whole                 | Fenced holes in the floor       |
| Overhead: a crooked slot of sky    | Overhead: undersides of paving  |

Sky fills about 2% of a typical slice mockup and never more than 7.5%.

### Why it keeps happening [file]

- **The approved section has no ground.** `docs/v2/stack/1-side.png` is a set
  of floor bars at many heights. No line shows what they stand on.
- **Floors sit over floors.** 48% of the footprint has two or more public
  floors above each other, up to six. Only 8% of the planned floor has planned
  mass within 4 m beneath it. (I measured the plan data. Later hand-built
  supports are not counted.)
- **There is too much to remember.** The plan has 338 floor pieces, 27 main
  legs and 270 connecting ways.
- **The support check passes shapes that look false.** In
  `src/cityscape/faces.ts`, `seat()` keeps a cell if a neighbour has something
  under it. Each 5 m storey may therefore step out 5 m past the one below. An
  upside-down staircase passes.

The mass was solid first and the streets were cut out of it. Real cities work
the other way: ground, then streets, then buildings along them.

### The six rules, each checkable by eye [judgement]

1. **Follow it down.** Trace any building downward. You reach ground, a roof
   or a retaining wall. No building gets wider as it goes up.
2. **A street has walls.** Each street has a wall with doors on at least one
   side. The other side is a wall or one single rail.
3. **The floor is whole.** No fenced holes. You never see the underside of
   paving, only the underside of a named bridge.
4. **One street, one landmark.** A leg runs 40 to 70 m to one lit end.
5. **Past a rail there is a city.** You see roofs just below and a wall of
   homes across, never another empty deck.
6. **Far things are rows.** Lines of streets and doors climb a hill. Higher in
   the picture means farther up the hill.

If a screenshot breaks one rule, the place is wrong, whatever a check says.

---

## 2. The ground idea: a mountain and a filled gorge

**The mountain** fills the north. It climbs in shelves cut into rock.

**The gorge** runs west to east across the south, in a crooked line. People
roofed it, built on the roof, and roofed it again. The street in its bottom
now stands on **made ground**: old streets, walls, vaults and piles, roughly
115 to 155 m deep, down to a riverbed and an old fort.

**The far bank** is a steep cliff of homes that closes the south side.

**The rule people live by: rock holds, made ground sinks.** Rock shows as raw
stone and old stone walls. Made ground shows as concrete piles, cracks, packed
joints and painted load limits.

Real places work like this. The repo's Chongqing notes record ground floors
level with a neighbour's tenth floor, and a train through a 19-storey block at
Liziba [file]. From general knowledge: Chongqing's Eighteen Steps (十八梯)
joined its upper and lower towns, Hongyadong fills a cliff, and Edinburgh's
South Bridge is a street of shops standing on hidden vaults.

### Section, north to south, near x = 36

```
height
 495        |                      Spire tip (stands west of this cut)
 450   []  []  []                  crown towers (backdrop)
 390  ###########
 346  ###############[]
 322  ##################[]              []
 298  ====catchwater======               []             far bank []
 274  #####################[Station]     []   wall             [][]
 250  #########################=SQUARE=  []   of homes  []     [][]
 235  ##################################[]=[]     []    [][][] ####
 214  ######################################[]===COURT==[][][] ####
 178  ##################################################[][][]#####
      #################################################~~~~~~######
 110  ######(Ghost Station)############################~~~~~~######
  45  #################################(Pile Forest)####~~~~#######
   0  ################################################riverbed#####

 # rock   = street   [] houses   ~ made ground   ( ) undercity chamber
```

The sheet shows a simpler cut, 134 to 345 m only. The chambers are deeper than
that, so they are not on it.

### Elevations

| Height     | What is there                                   |
| ---------- | ----------------------------------------------- |
| 495        | Spire tip, at x -215, z -170                    |
| 412        | Rock under the Spire                            |
| 322 to 390 | Hill shelves, backdrop only                     |
| 322        | Tower Garden, on the Station's roof             |
| 298        | The catchwater, the north edge of the real city |
| 274        | Kite Loft, Kite Ledge and the shelf street      |
| **250**    | **Halfway Street: Square, Stair Head, Market**  |
| 224 to 230 | Middle Lane, the halfway shelf                  |
| 206 to 214 | The lower street: Ward and Vein                 |
| 190        | Gauge Yard, the valley street in the west       |
| 178 to 114 | Valley street, stepping down eastward           |
| 110 to 45  | Chambers in the hill                            |
| 45 to 0    | Chambers in the fill, old fort and riverbed     |

### Density: the slope is filled [model]

The middle house height on the slope below 250 m is 52 m. In my first sketch it
was 22 m. The last pass had 55 m. The low workshops south of Gauge Yard, which
let the sun in, explain most of the change.

There are 399 buildings. 77% of the real city's plan is built on. The Market is
one building 65 to 77 m tall. It stands on the Valve Floor and opens on Halfway
Street.

### How this keeps the fixed decisions

- **One connected mass.** The hill is the mass. Houses rise from the ground.
  Only named bridges and the railway have air under them.
- **No central hole.** See the next heading.
- **Bright start.** Sun comes in through **sun slots**: about every 18 m, one
  narrow house in the row is low and those behind it step down to the sun's
  slope. No plot is empty. 48% of the start level's floor is in sun, against
  31% on the lower streets.
- **Drops.** 25 m or less from any street edge, with one spot left to fix.
- **Dark only at the bottom.** Everything below about 110 m is a chamber.
- **Four ways in.** East and west gates end Halfway Street. The north road is a
  tunnel through the ridge. The south road is a bridge.

### Could the valley read as a hole?

**In my first sketch, yes.** Its east gorge left an opening 52 m across, more
than 25 m below Halfway Street and open to the sky. 19% of the slice lay that
deep.

**Now, no [model].** The gorge is full of houses up to 242 to 263 m. The widest
deep opening is Gauge Yard, at about 30 m by the same measure. It was 24 m
until I lowered the workshops on its south side for sun. 9% of the slice lies
that deep, nearly all of it streets, courts and low roofs.

---

## 3. The street network for the slice

### Draw it from memory

Three streets across a hill, one long stair down the middle, one bridge beside
it.

```
                    Tower Garden 322
                        Station ------ Kite Loft 274
                           |          /
 W MARKET==CLOTH WAY==STAIR HEAD==TEMPLE ROW==SQUARE==COVERED ROAD E
      |                 ||   #                  |            250 m
   The Ramp         EIGHTEEN #            Laundry Stair
      |               STEPS  #                  |
  Hall Lane------LONG LANDING#----MIDDLE LANE---+            230 m
      |                 ||   #                  |
   The Ramp         EIGHTEEN # South      Laundry Street
      |               STEPS  # Bridge           |
 VALVE FLOOR==WARM ROW==THE FOOT==WATER GATE==NOODLE COURT   210 m
                   |      |  #
             Yard Stair  Drain Stair
                   |      |
                  GAUGE YARD                                 190 m
```

**The two routes that organise everything:**

1. **Halfway Street 半山街**, across the hill at 250 m. Lost? Go up to it.
2. **The Eighteen Steps 十八梯**, the long stair. 18 flights, 40 m down, beside
   an old stream. Rain runs down it.

The Laundry Stair closes the east side and the Ramp closes the west. A walking
test in the sketch, from the Square, reached every ground street, stair and
alley. South Bridge is the one dead end, closed at its toll.

### How the six districts sit on it

| District       | Place in the shape            | Stands on        |
| -------------- | ----------------------------- | ---------------- |
| Square         | Top street, east              | Rock shelf       |
| Station        | One short street above Square | Rock, in a tower |
| West Market    | Top street, west              | Rock shelf       |
| Eighteen Steps | The long stair                | Stream gully     |
| Taiping Ward   | Under the Square, bottom east | Rock, then fill  |
| Dragon Vein    | Under the Market, bottom west | Rock, then fill  |

### Every street

Heights are at the start and end. Positions are (x, z). "Slope" is the
steepest part. **Bold slopes** are the streets where the hero can jam until
the engine fix lands. Do not flatten them.

| Street          | From, to               | Height    | Size    | Slope   |
| --------------- | ---------------------- | --------- | ------- | ------- |
| Covered Road    | (110,-14) (62,-32)     | 250       | 58 x 9  | flat    |
| Dragon Gate Sq. | (62,-32) (26,-32)      | 250       | 36 x 20 | flat    |
| Temple Row      | (27,-26) (-31,4)       | 250       | 65 x 8  | flat    |
| Stair Head      | (-26,4) (-62,4)        | 250       | 36 x 18 | flat    |
| Cloth Way       | (-60,2) (-108,-16)     | 250 - 247 | 52 x 8  | **6%**  |
| Gate Hall       | (-102,-16) (-156,-16)  | 247       | 54 x 12 | flat    |
| West Road       | (-150,-14) (-175,-6)   | 247 - 248 | 27 x 8  | **6%**  |
| Train Street    | (31,-42) (17,-75)      | 250 - 256 | 36 x 8  | **17%** |
| Upper Flights   | (-45,12) (-52,78)      | 250 - 230 | 66 x 9  | stairs  |
| Long Landing    | (-52,73) (-50,99)      | 230       | 26 x 14 | flat    |
| Lower Flights   | (-50,94) (-36,158)     | 230 - 210 | 66 x 9  | stairs  |
| The Foot        | (-36,154) (-36,178)    | 210       | 24 x 16 | flat    |
| Middle Lane     | (-44,86) (51,34)       | 230 - 224 | 110 x 6 | **12%** |
| Herbalists' Ct. | (-82,72) (-82,98)      | 228       | 26 x 16 | flat    |
| Hall Lane       | (-57,87) (-105,78)     | 230 - 228 | 50 x 6  | **6%**  |
| Water Gate      | (-28,164) (16,144)     | 210 - 212 | 49 x 9  | **4%**  |
| Dentist Row     | (16,144) (40,92)       | 212 - 214 | 57 x 8  | **4%**  |
| Noodle Court    | (31,82) (65,82)        | 214       | 34 x 18 | flat    |
| Laundry Street  | (25,6) (52,73)         | 235 - 214 | 91 x 8  | **27%** |
| Laundry Stair   | (25,-19) (25,6)        | 250 - 235 | 25 x 6  | stairs  |
| Pipe Gate       | (-44,168) (-86,160)    | 210 - 206 | 43 x 8  | **9%**  |
| Warm Row        | (-86,160) (-98,126)    | 206       | 36 x 7  | flat    |
| Valve Floor     | (-92,122) (-155,116)   | 206       | 63 x 11 | flat    |
| Yard Stair      | (-88,162) (-96,188)    | 206 - 190 | 41 x 5  | stairs  |
| Gauge Yard      | (-103,190) (-23,190)   | 190       | 80 x 18 | flat    |
| South Bridge    | (-27,3) (-6,205)       | 250       | 204 x 9 | flat    |

New in this pass:

| Street          | From, to               | Height    | Size    | Slope   |
| --------------- | ---------------------- | --------- | ------- | ------- |
| The Ramp        | (-150,116) (-146,-12)  | 206 - 247 | 152 x 8 | **30%** |
| Drain Stair     | (-27,196) (-25,163)    | 190 - 210 | 41 x 5  | stairs  |
| Kite Stair      | (29,-60) (64,-63)      | 253 - 274 | 35 x 5  | stairs  |
| Kite Loft       | (57,-69) (78,-70)      | 274       | 22 x 11 | flat    |
| Tower Garden    | (-2,-91) (40,-91)      | 322       | 42 x 12 | flat    |
| Noodle Roof     | (36,-50) (63,-50)      | 259       | 28 x 13 | flat    |
| Underdeck Terr. | (32,-23) (32,-7)       | 244       | 17 x 9  | flat    |

**The alleys are now eight, all named and all drawn.** Each is 3.6 m wide.

| Alley         | Joins                               | Length | Kind   |
| ------------- | ----------------------------------- | ------ | ------ |
| Candle Stair  | Temple Row to Middle Lane           | 58 m   | stairs |
| Tin Stair     | Middle Lane to the Cut Flats        | 28 m   | stairs |
| Needle Stair  | Cloth Way to Hall Lane              | 80 m   | stairs |
| Ginger Stair  | Herbalists' Court to Warm Row       | 40 m   | stairs |
| Coal Cut      | Pipe Gate to Lower Flights          | 56 m   | stairs |
| Gate Stair    | Covered Road to Laundry Street      | 72 m   | stairs |
| Eel Cut       | Noodle Court to Dentist Row         | 71 m   | flat   |
| Back Lane     | Train Street to Gate Hall           | 132 m  | gentle |

Streets, stairs, alleys, courts and roof streets come to 18,000 m² [model].

### Two upper-city pockets you can reach early

The owner raised this in message 130: lock the upper part, but let a side quest open
some of it early.

- **Kite Loft, 274 m, open from the start.** Leave the Square by Train Street
  and climb the Kite Stair behind the noodle house, 21 m up. It is a
  kite-maker's court with a view over the Square. Kites fly above it, to help
  you find it. A second way down runs through the Station.
- **Tower Garden, 322 m, 72 m above the Square.** A tea garden on the Station's
  roof. The Station's lift is broken until an early side quest mends it. A
  player who climbs may get there first.

Everything above the catchwater stays shut. The lift, the quest and the outside
climb are proposals. I have not tested them.

### Wall height against street width [model]

Height is the average wall on both sides, within 10 m of the edge. A ratio of
3 or more feels like a canyon.

| Street          | Before, H / W  | Now, H / W     |
| --------------- | -------------- | -------------- |
| Covered Road    | 29 / 9 = 3.2   | 21 / 9 = 2.3   |
| Dragon Gate Sq. | 14 / 32 = 0.4  | 4 / 20 = 0.2   |
| Temple Row      | 12 / 10 = 1.2  | 29 / 8 = 3.6   |
| Stair Head      | 32 / 24 = 1.3  | 10 / 18 = 0.5  |
| Cloth Way       | 28 / 8 = 3.5   | 35 / 8 = 4.3   |
| Gate Hall       | 31 / 12 = 2.6  | 21 / 12 = 1.8  |
| West Road       | 70 / 9 = 7.8   | 14 / 8 = 1.7   |
| Train Street    | 38 / 10 = 3.8  | 22 / 8 = 2.7   |
| Upper Flights   | 20 / 10 = 2.0  | 36 / 9 = 4.0   |
| Long Landing    | 22 / 16 = 1.4  | 16 / 14 = 1.1  |
| Lower Flights   | 22 / 10 = 2.2  | 31 / 9 = 3.5   |
| The Foot        | 15 / 18 = 0.8  | 2 / 16 = 0.1   |
| Middle Lane     | 24 / 6 = 4.0   | 37 / 6 = 6.2   |
| Herbalists' Ct. | 19 / 24 = 0.8  | 16 / 16 = 1.0  |
| Hall Lane       | 21 / 6 = 3.5   | 24 / 6 = 4.0   |
| Water Gate      | 18 / 10 = 1.8  | 39 / 9 = 4.4   |
| Dentist Row     | 21 / 8 = 2.6   | 39 / 8 = 4.9   |
| Noodle Court    | 24 / 22 = 1.1  | 23 / 18 = 1.3  |
| Laundry Street  | 21 / 9 = 2.3   | 43 / 8 = 5.3   |
| Laundry Stair   | 9 / 6 = 1.5    | 17 / 6 = 2.8   |
| Pipe Gate       | 36 / 9 = 4.0   | 38 / 8 = 4.8   |
| Warm Row        | 25 / 9 = 2.8   | 45 / 7 = 6.4   |
| Valve Floor     | 33 / 12 = 2.8  | 58 / 11 = 5.3  |
| Yard Stair      | 25 / 5 = 5.0   | 42 / 5 = 8.5   |
| Gauge Yard      | 45 / 22 = 2.0  | 45 / 18 = 2.5  |
| South Bridge    | not measured   | 11 / 9 = 1.3   |
| The Ramp        | new            | 35 / 8 = 4.4   |

The open places are the crossroads and courts, plus the bridge. The Foot is an
open junction, because streets leave it on every side. The Square and the
Covered Road lost wall height so that sun gets in and the Kite Stair shows.
Stair Head is the one I would still tighten: its uphill side is low because the
railway runs there.

### The Square and the Covered Road, checked against the mockups

I scaled the mockups from the hero's height. This is good to about 20%.

| Place         | In the mockups          | Before | Now    |
| ------------- | ----------------------- | ------ | ------ |
| Covered Road  | About 10 m wall to wall | 9 m    | 9 m    |
| Square, width | 11 to 16 m clear, plus  | 32 m   | 20 m   |
|               | stalls                  |        |        |
| Arch to temple| About 26 to 35 m        | 50 m   | 36 m   |

The Covered Road's roof is now three houses built across the road, each about
5 m deep, with 8 m of open sky between them. The shops on the sunny side are one
storey high at the front. **Sun reaches 20% of its floor.**

The last pass said 3%. That measure counted all floor under a house as shade,
even where the sun slants in. Measured the new way, the old layout got 6%.

### The Square's rail: from grey roofs to a canyon

The approved rim picture looks across a canyon at a wall of homes, not over a
valley. The new layout does the same [model]:

- **Just below:** the Underdeck Terrace, then roofs 6 to 17 m down, with sheds,
  tables, tanks and people.
- **At the bottom:** Laundry Street, with shops and a small opera stage.
- **Across:** a wall of homes 32 m away. Its houses rise about 15, 24 and 39 m
  over the rail, so the top edge is broken.
- **Through it:** one crooked slot, 9 m wide, down Laundry Street.
- **The foot bridge** has at most 23 m of air under it, down from 31 m. It ends
  in a porch at each side: the Covered Road's houses and the wall of homes.

**No wall repeats.** In the sketch each house takes its own storey height, one
of 8 window patterns and one of 14 colours. Different fronts go on top: open
balconies, cages, galleries of small shops, bays, pipes and tin rooms. About
half the roofs step back. There are six kinds of shopfront, and lit ones
appear at several heights. This is random dressing in a sketch. In the game a
person must choose it, street by street.

### What is on each side, and how each joins the next

**The top street, walking west from the arrival**

- **Covered Road 龍門道:** the toll gate, one bend, then a street under three
  houses with sun between them. It opens straight into the Square.
- **Dragon Gate Square:** noodle house and food stalls uphill, tea tables and
  one long rail downhill, the temple at the west end.
- **Temple Row:** houses both sides, a foot bridge overhead. It ends at the
  great tree on Stair Head.
- **Stair Head 十八梯口:** the main crossroads. West to the Market, east to
  the Square, down the Steps, south to the bridge.
- **Cloth Way:** cloth shops both sides. It ends at the Gate Hall's green sign.
- **Gate Hall:** the Market's street. The Ramp leaves its west end.
- **West Road:** workshops both sides, up to the closed west gate.
- **Train Street:** climbs between the temple and the noodle house into the
  Station tower. Concourse at 256, track at 261, upper hall and back door at
  274, garden on the roof at 322.

**The long stair**

- **Upper Flights:** homes and barbers step down both sides. The Bridge House
  and one foot bridge cross overhead.
- **Long Landing:** Middle Lane goes east and Hall Lane west.
- **Lower Flights:** shops both sides, a second bridge house overhead, down to
  the Foot.
- **The Foot:** the lower crossroads. East to the Ward, west to the Vein, down
  the Drain Stair to Gauge Yard.

**East side: Taiping Ward**

- **Water Gate:** shopfronts both sides, under the arch of South Bridge.
- **Dentist Row:** signs and shutters. It ends in the lights of Noodle Court.
- **Noodle Court:** the stall in the middle, kitchens all round, homes above.
- **Laundry Street:** climbs through the slot, then along the foot of the wall
  the Square looks at.
- **Laundry Stair:** up the west wall of the canyon to the Square's corner.
- **Middle Lane:** back doors both sides. It joins the Long Landing to Laundry
  Street.

**West side: Dragon Vein**

- **Pipe Gate:** pipe walls and workshops.
- **Warm Row:** steam vents and bathhouses both sides.
- **Valve Floor:** a works street under the Market's 65 m wall, and the bottom
  of the Ramp.
- **The Ramp:** now an outdoor street up the Market's west side, with four
  bends and a 30% slope. It climbs from Valve Floor (206) past the food floor's
  door (228) to Gate Hall (247). The engine can say a sloping street. It cannot
  say a ramp inside a building.
- **Herbalists' Court and Hall Lane:** on real roofs, into the food floor.
- **Gauge Yard:** a works street. Pump houses, the Red Main overhead at 212.
  **Two ways out:** the Yard Stair at the west end, to Pipe Gate, and the new
  Drain Stair at the east end, to the Foot. The houses south of it are now low
  workshops, so sun reaches 20% of the floor. It was 1%.

**Two things that cross the streets**

- **South Bridge:** a street on the roofs of a row of houses, 250 m. Shops
  line it where it arches over Middle Lane and Water Gate. The toll at z 205
  closes it in the slice.
- **The railway:** a loop at 261 around the edge of the real city. It stands on
  pairs of posts 16 m apart, 17 m over the roofs in most places.

**The roof route:** noodle house roof (259), Pigeon Roofs, then Kite Ledge on
the lip of the 274 shelf. It follows Halfway Street, so it needs no map.

---

## 4. The kit of legal pieces

| Piece            | Under it                | Beside it             |
| ---------------- | ----------------------- | --------------------- |
| Street on rock   | Shelf, retaining wall   | Wall uphill, wall or  |
| or fill          | 24 m high at most       | one rail downhill     |
| Roof street      | A real building, 12 m   | Its own front, seen   |
|                  | deep or more            | from the street below |
| Stair street     | Solid hill, or houses   | Buildings stepping    |
|                  | that step with it       | down on both sides    |
| Covered road     | Ground                  | Building walls; both  |
|                  |                         | ends seen; sky gaps   |
|                  |                         | 8 m; 60 m at most     |
| Podium building  | Lower street            | Doors on lower and    |
|                  |                         | upper street, public  |
|                  |                         | stair inside          |
| Stacked hall     | The floor below it, in  | Each floor has its    |
|                  | one solid building      | own street door       |
| Arcade           | Ground, under a square  | A street door at each |
|                  | or a roof street        | end                   |
| Sun slot         | A low house, never an   | Taller houses, 7 m    |
|                  | empty plot              | wide or more          |
| Foot bridge      | Street or roof, 24 m    | A door at each end;   |
|                  | below at most           | 30 m long, 4 m wide   |
|                  |                         | at most               |
| Bridge house     | A street                | Taller building at    |
|                  |                         | each end, 28 m span   |
| Viaduct          | Posts to ground through | One constant width,   |
|                  | the roofs, 16 m apart   | rail both sides       |
| Pipe walk        | Saddles on walls or     | Wall or pipe          |
|                  | piers                   |                       |
| Chamber          | Rock floor              | Rock, piles 18 m or   |
|                  |                         | vaults 24 m apart     |

Below any edge there is something to land on within 24 m. Any wall face over
24 m has a ledge, gallery or podium.

### Banned

- A deck with no building, wall or pier under it.
- An open deck used to add a level.
- A fenced hole in a floor.
- A stair that starts or ends in the air.
- Paving seen from below, except a named bridge.
- Any building stepping outward as it rises. Caged balconies may stick out
  1.5 m in total, the engine report's limit.
- Rails on three or more sides of a place, except bridges and roof courts.
- A public street over a public street, except by a named bridge or as a named
  floor inside solid building or ground.
- A bridge that turns, forks or lands on another bridge.
- Blocks added only to make a check pass.

### Can the engine's model say each piece?

The engine plan gives a building a street, frontage, depth and storeys, but no
height. A bridge must name two ends. Checked against that:

| Piece               | Fits? | What it needs                         |
| ------------------- | ----- | ------------------------------------- |
| Street, stair, Ramp | Yes   | -                                     |
| Podium building     | Yes   | A door may name a second street       |
| Stacked hall,       | Yes   | Rooms in one host, each with its own  |
| arcade              |       | door                                  |
| Foot bridge, viaduct| Yes   | -                                     |
| Covered road        | Partly| Three bridge houses in a row          |
| Pipe walk           | Yes   | A bridge with saddles as decoration   |
| Sun slot            | Partly| Split the plot in two, or add a       |
|                     |       | "storeys at the back" number          |
| **Roof street**     | No    | Say "this roof meets that street", so |
|                     |       | the storeys are solved from it        |
| **Bridge house**    | No    | A bridge that can carry storeys       |
| **Lift**            | No    | One building, two doors at two        |
|                     |       | heights. Tower Garden needs it        |
| **Undercity**       | Partly| A room in the slope; add floor        |
| **chamber**         |       | height, clear height and pillar grid  |

The Ramp inside a building, the ring hall and the folded wall stair were "No"
in the last pass. The new layout does not use them.

**The roof street matters most.** South Bridge, Hall Lane, Herbalists' Court,
the Tower Garden, the noodle roof and six of the alleys use it. If the engine
cannot say it, those places go and the stacked share falls.

---

## 5. The far view, and what the phone must draw

### Real city, edge and backdrop [model]

| Part            | Where                              | What it is       |
| --------------- | ---------------------------------- | ---------------- |
| Real city       | x -175 to 110, z -112 to 208       | Every wall solid,|
|                 | (about 90,000 m², 399 buildings)   | every roof open  |
| Edge strip      | 22 m all round                     | Low solid roofs; |
|                 |                                    | the train runs   |
|                 |                                    | here             |
| Edge wall       | Behind the strip                   | Smooth fronts,   |
|                 |                                    | no hooks         |
| Backdrop        | All beyond it, about 570 buildings | Shells, no       |
|                 |                                    | collision        |

That is the engine report's 300 x 300 m and 400 buildings, near enough.

**The line is something you can see and explain.** On the north it is a
catchwater, a stepped stone channel 22 m wide on the 298 shelf. Hong Kong's
hills have them. On the other three sides it is a strip of low roofs under the
railway, then a wall of smooth house fronts that starts at 288 m.

I tested every real roof, street, strip and track cell against a 14.7 m hook,
a 10.4 m climb and a 21 m running fall. **None reaches the backdrop.** The rule
to keep: a 22 m gap, and a smooth face at least 24 m high behind it.

### The seven views on the sheet

All use the game's 52 degree lens at eye height, 1.7 m, on a 16:10 screen.

| View                | Streets | Real bldg | Backdrop | Sky   |
| ------------------- | ------- | --------- | -------- | ----- |
| The whole city from | 14      | 132       | 160      | 18%   |
| the south railway   |         |           |          |       |
| Arrival             | 4       | 16        | 0        | 0%    |
| Square rail         | 3       | 19        | 2        | 0%    |
| Up the Steps from   | 6       | 17        | 6        | 1%    |
| the Foot            |         |           |          |       |
| Gate Hall           | 2       | 9         | 5        | 1%    |
| Noodle Court        | 3       | 8         | 0        | 0%    |
| Gauge Yard          | 2       | 9         | 0        | 0%    |

Every view but the first has an approved picture of the same place beside it.
No approved picture shows the whole city, so none is claimed.

**Walls and bends hide most of the city.** I sampled 3,276 frames from every
street in 12 directions. The middle frame shows 1 street and 3 real buildings.
95% of frames show at most 4 streets and 17 real buildings.

### The three widest views, for the phone test

1. **The train on the south viaduct**, looking back over the city: 132 real
   buildings and 160 backdrop.
2. **The highest climbable roofs**, up to 91 real buildings.
3. **South Bridge**, up to 63. The Kite Loft, which every player can reach,
   shows 36.

These count buildings, not draws or triangles. I cannot say from here whether
they fit 200 draws and 0.8M triangles. If the train fails, screen that stretch
with house fronts and leave two windows.

### Long views

The engine report suggests 60 m as the limit. **36 of my 41 streets and courts
break it.** Most run 65 to 105 m, and stairs need that length to look like
stairs. I propose: detail stops at 60 m, streets may see 110 m, and only named
views go further.

Nine go further now. The longest are the Tower Garden (399 m), the Kite Loft
(300 m), Ginger Stair (274 m), Temple Row (232 m) and South Bridge (215 m).
Ginger Stair and Temple Row should be bent or closed.

### The Spire

You see its mast from 36% of the Square, 22% of the Covered Road and almost
nowhere else at the start level. Halfway Street and the Steps do the guiding.
It shows best from the south railway.

### Stacked floors

**23%** of the public floor plan has two or more levels: 5,645 of 24,327 m²
[model]. Today's city has 48%, and the engine's cap is 25%. The last pass had
15%, part of it guessed. This count uses named places only:

| Where                     | Levels you can walk                    |
| ------------------------- | -------------------------------------- |
| Market Hall               | Fish floor 206, food floor 228,        |
|                           | lantern loft 247                       |
| Station                   | Concourse 256, upper hall 274, garden  |
|                           | 322                                    |
| Square                    | Underdeck arcade 244, Square 250       |
| Noodle house              | Hall 250, roof 259                     |
| Hall Lane, Herbalists' Ct.| Boiler Arcade 206, street 228          |
| Cut Flats, in the Ward    | Lower lane 211 to 214, gallery 218     |
| Steps, lanes, Water Gate  | Bridge houses, foot bridges and South  |
|                           | Bridge above                           |

Each indoor floor has 4 m or more of building or ground over it, and at least
one door on a named street or ledge. **The sketch counts these floors and draws
their street doors. It does not draw their insides or their inner stairs.** I
left out 2,080 m² of Kite Ledge that only roofs reach.

---

## 6. The lower half: the equal-content rule, shown

The city's own floor budgets [file] give 136,400 m² above and 155,531 m²
below. The difference is 14%, inside the 20% rule. This is where the lower
floor goes:

| Lower part                        | Districts | Floor m² |
| --------------------------------- | --------- | -------- |
| Slice slope: Steps, Ward, Vein    | 3         | 49,241   |
| Valley: Pear Garden 9,000;        | 5         | 47,440   |
| Sparrow Town 9,500; Coffin Row    |           |          |
| 9,520; Black Lotus 9,520; Temple  |           |          |
| Street 9,900                      |           |          |
| Six chambers, below               | 6         | 58,850   |
| **Total**                         | **14**    | **155,531** |

### The six chambers [my sizes, budgets from file]

| Chamber        | Height  | Rooms and rough floor            | Total  |
| -------------- | ------- | -------------------------------- | ------ |
| Ghost Station  | 60-108  | Two platform tunnels 4,320;      | 9,350  |
| (under Square) |         | concourse 2,160; market          |        |
|                |         | galleries 1,920; passages 950    |        |
| Furnace Ward   | 45-108  | Two casting halls 4,800; slag    | 9,900  |
| (under Market) |         | streets 2,000; bunks 2,400;      |        |
|                |         | fuel store 700                   |        |
| Pump Cathedral | 50-112  | Nave 2,304; two aisles 2,688;    | 9,500  |
| (east hill)    |         | galleries 2,304; flywheel hall   |        |
|                |         | 960; valve rooms 1,244           |        |
| Throat's Foot  | 0-45    | Flooded vault 6,912; ring walk   | 9,500  |
| (under the     |         | 2,000; drain mouths 588          |        |
| Vein)          |         |                                  |        |
| Pile Forest    | 0-45    | One floor, 105 x 95 m, piles     | 9,975  |
| (under Ward)   |         | 18 m apart                       |        |
| Fort Ward      | 0-45    | Old streets and court 8,000;     | 10,625 |
| (east)         |         | wall walk, upper houses 2,625    |        |

Each has at least 69 m of rock or fill over its roof [model]. Throat's Foot
needs a new name and idea, since there is no throat. I suggest the place where
all the city's drains meet.

### Where all 31 districts stand [judgement]

| Place                      | Districts                             |
| -------------------------- | ------------------------------------- |
| Start, 242 to 274          | Dragon Gate Square, Through-Tower     |
|                            | Station, West Market                  |
| Slope below, 190 to 250    | Eighteen Steps, Taiping Ward, Dragon  |
|                            | Vein                                  |
| Valley, 112 to 182         | Pear Garden, Temple Street, Sparrow   |
|                            | Town, Coffin Row, Black Lotus         |
| Chambers, 0 to 112         | The six above                         |
| Far bank, 262 to 340       | Hanging Wall, Rooftop Town            |
| Middle hill, 300 to 395    | Cable Cross, Kite Village, Water      |
|                            | Tower Village, Rain Works, Studio     |
|                            | Nine, Sky Docks                       |
| Crown, 350 to 455          | Tea Terraces, Glass Market, Visor     |
|                            | Barracks, The Balance, Cloud Terrace  |
| Peak, 450 to 500           | Spire Foot                            |

**One gap to settle.** The six slice districts have old budgets of 79,461 m².
What I have placed so far is about 32,000 m², counting every level: streets,
bridges and named rooms. That is meant to be small on foot. The rest must come
from rooms behind doors and from roofs. Or the budgets should come down on both
halves together. This is a question for the owner, not a settled point.

---

## 7. The places, judged on their own worth

I did not fit the city to the eight missions, since the story will be
rewritten. The owner said he likes the small districts in general. He has never
named which ones. **Every choice below is my judgement, not his.**

From the pictures [file], I think the strongest are Cloth Way, the cobbler's
stall, the tea room, the night desk and the neon alley. All have walls close on
both sides and one thing to look at. I think the weakest are wide empty floors:
the Dry Channel, the heron wall, the operating theatre and the boiler yard.

### Keep, and set into the new streets

| Place                        | New home            | Offers a story     |
| ---------------------------- | ------------------- | ------------------ |
| Noodle House and gallery     | Square, uphill side | A home base        |
| Second Latch tea room        | Temple Row          | A quiet talk       |
| Underdeck shops              | Under the Square    | A secret door      |
| Pigeon Roofs, Kite Ledge     | Roof route          | A chase, a lookout |
| Station concourse, platform  | Through-tower       | An arrival, a loss |
| Freight Hall, Car Shed       | Station, uphill     | A moving fight     |
| Cloth Way, Goldfish Steps    | Top street, west    | Losing a follower  |
| Food Deck                    | Market food floor   | A fight in stalls  |
| Lantern Loft, darkroom       | Market loft         | A reveal           |
| Barber's Landing, Bridge     | Upper Flights       | A home over the    |
| House                        |                     | street             |
| Herbalists' Court            | West of Landing     | A debt, a cure     |
| Dentist Row, Noodle Court    | Ward                | A crowd that hides |
|                              |                     | you                |
| Shared Kitchen, Coffin Homes | Ward, the Cut Flats | A family, a home   |
| Surgery                      | Off Noodle Court    | A reveal           |
| Warm Row, night desk         | Vein                | A hiding place     |
| Red Main, Condensers         | Over Gauge Yard     | A high crossing    |

### Keep the idea, build it again

| Place              | What changes                                      |
| ------------------ | ------------------------------------------------- |
| Dragon Gate Square | One rail, three walls; you arrive from the east   |
| The Open Middle    | Three plain halls on top of each other, no round  |
|                    | opening. The engine cannot say the round one      |
| The Ramp           | An outdoor street, not a road inside the Market   |
| Operating theatre  | Half the size, seats and galleries on the walls   |
| Gauge Yard         | Broken up by pumps, tanks and sheds               |
| Valve Floor        | A works street, not a hall                        |
| Heron wall         | The end wall of a lane, not of a plaza            |
| Moving laundry     | Lines and racks over Laundry Street, wall to wall |

### Cannot survive

- The Square's own train platform deck. The Station serves the Square.
- The Laundry Deck as an open plaza with fenced holes.
- The Dry Channel, its trunk bridges and the catwalk stack above it.
- The kite scaffold stairs and the free ramp beside the Square.
- Track Edge, a ledge beside nothing.

Any mission that needs one of these loses its setting. That is acceptable.

### New places, and what each offers

| New place        | What it is                       | Offers             |
| ---------------- | -------------------------------- | ------------------ |
| Stair Head tree  | The meeting point of the city    | A meeting, a       |
|                  |                                  | funeral            |
| The Rail View    | The canyon under the Square      | A reveal, repeated |
|                  |                                  | each level         |
| The opera stage  | At the foot of the wall across   | A show that hides  |
|                  |                                  | a meeting          |
| Kite Loft        | A kite-maker's court above the   | A lookout, a       |
|                  | Square                           | friend             |
| Tower Garden     | A tea garden on the Station      | An early way up    |
| The Joint        | A crack across the Lower Flights | A clue, then a     |
|                  | where rock meets fill            | danger             |
| The Ramp         | A steep cart street with bends   | A chase on wheels  |
| Gully drain      | The old stream under the Steps   | A secret way down  |
| South Bridge     | A closed gate with a view of the | A border, a        |
| toll             | hill                             | stand-off          |
| The catchwater   | A stone channel you cannot cross | A line someone     |
|                  |                                  | else can           |
| Back doors of    | The working side of the city     | A stealth route    |
| Middle Lane      |                                  |                    |

---

## 8. The city as the main character

**What it wants.** To stay standing, and to make room for one more family.
These two wants fight each other. Every new home adds weight to ground that is
already sinking. That is its flaw, and it needs no villain to explain it.

**Its body.** Rock and piles are its bones. Pipes are its veins. Steam and
fans are its breath. The train chime is its voice. You should hear or feel one
of these in every street.

**What it does to people.**

- It sorts them. Rock is dear and made ground is cheap. An address is a class.
- It makes neighbours. A wall, a kitchen and a pipe are always shared.
- It taxes them in stairs. Everyone knows the price of living low.
- It hides them, feeds them and slowly bends their doors.

**How the player sees it change.** The same view from the Square's rail, once
per level. The wall across is 32 m away, so single windows and people read.

| Level | District | What changes in the Rail View, and nearby       |
| ----- | -------- | ----------------------------------------------- |
| 1     | Square   | Full, loud, every window lit, a show on stage   |
| 2     | Station  | Dust falls when the train passes; a first crack |
| 3     | Market   | One row goes dark; limits painted on doors      |
| 4     | Steps    | The handrail bends where rock meets fill        |
| 5     | Ward     | Power cuts; families move up onto the roofs     |
| 6     | Vein     | One house settles 3 m; by morning, neighbours   |
|       |          | have tied new bridges to it                     |

Level 6 is the point of the slice. The city is hurt, and its people mend it
overnight. The player then walks home across a bridge that was not there
before. The settled house stays full and standing, so it opens no hole.

These changes touch a few dozen windows, roofs and one house. They work with
any plot, which is why I would fix them before the story is written.

---

## 9. Two other forms I considered

**A. Repair the present stack.** It saves the most work. It loses because it
still has no ground line, so each repair needs another repair. It is also the
method that has already been rejected.

**B. A single peak with one spiral street.** It has the best silhouette and is
easy to remember. It loses because every street faces outward to open sky, so
there is no wall across the way and no canyon.

**The hill and filled gorge wins:** everything stands on something, streets
face walls, the sun reaches the start, and a player can draw it from memory.

---

## 10. The biggest risk

**It becomes a wall of the same window.** The review showed this at the game's
lens: the rail view was two blank cliffs. Varied fronts fix it in the sketch,
and they also show how much it depends on them. About 29,000 small parts do
that work here, placed at random. If they are thin in the game, or cut to fit
the phone, the owner will see blank blocks again. The engine report's 60 m detail
limit makes this sharper.

What I would do about it:

- Build one canyon first, the Square and its rail, on a real phone.
- Put the detail budget on the lowest three storeys and the roofs below you.
- Give each house its own colour, storey height and ground floor.
- Do no art anywhere until the owner accepts all seven views and the film.

### My own failure list, one by one [model]

| Problem                 | First sketch     | Now                       |
| ----------------------- | ---------------- | ------------------------- |
| South Bridge too high   | 10% over 25 m,   | Fixed. Stands on houses.  |
|                         | 39 m at worst    | 1 m of edge to close      |
| East railway too high   | 3% over 25 m,    | Fixed. 19 m at worst      |
|                         | 147 m at worst   |                           |
| Rock faces over 25 m,   | Present          | Fixed. 23 m at worst      |
| in the real city        |                  |                           |
| The same, in backdrop   | 72 m at worst    | **Remains**, 74 m at the  |
|                         |                  | peak and south-east crag  |
| West Road without sun   | 0%               | 46%                       |
| Hall Lane without sun   | 0%               | 10%, still dim            |
| Gauge Yard without sun  | 2%               | Fixed. 20%                |
| Gauge Yard, one way out | One stair        | Fixed. Two stairs         |
| Rail view foot bridge   | 31 m of air, no  | Fixed. 23 m, a porch at   |
| (last pass)             | doors            | each end                  |
| Too much sky from the   | 22%              | 18% in the sheet's view   |
| train                   |                  |                           |
| Lower half too thin     | 4.7 to 2.6       | 5.7 to 4.8 million m³,    |
|                         | million m³       | before any chamber        |

### Also still open

- **Dim streets.** Laundry Stair gets 8% sun, Cloth Way and Hall Lane 10%,
  Pipe Gate and Valve Floor 14%, the Lower Flights and the Foot 15%. Six of the
  eight alleys get 7% or less. They need lamps.
- **Rule 2, a street has walls, fails in places.** Neither side has a wall on
  half of the Foot and a third of Long Landing, both crossroads. The same is
  true of 16% of Hall Lane, 11% of the Kite Stair, 10% of South Bridge and 8%
  of Laundry Stair.
- **Two backdrop cliffs** still reach 74 m.
- **A bare retaining wall** about 20 m high shows behind the noodle house. It
  needs doors, shops or planting.
- **Steep streets.** The Ramp is 30% and Laundry Street 27%. The hero jams on
  gentler slopes than that until the engine fix lands.
- **Climbing is not tested.** Walls over 24 m need ledges. The sketch has
  balconies, not a checked route.
- **Phone cost is not known.** I count buildings and parts, not draws.

---

## 11. What the owner loses, and what only the owner can decide

### Losses, in plain words

| Loss                            | Today      | New city              |
| ------------------------------- | ---------- | --------------------- |
| Street area                     | 46,000 m²  | 18,000 m²             |
| Floors stacked above each other | 48%        | 23%                   |
| Climb and land anywhere         | Promised   | Not on the smooth     |
|                                 | everywhere | walls at the edge     |
| The Market's round middle       | Built      | Plain stacked halls   |
| Laundry Deck, Dry Channel, the  | Built      | Gone                  |
| Square's train deck             |            |                       |

The two street figures come from different counts, so the ratio is rough.

### Decisions

1. **Turn the arrival round.** You enter the Square from the east, so the rail
   is on your left. The approved arrival picture has it on the right.
2. **Move the Square's train stop** into the Station, one short street away.
3. **Make the railway a loop** around the real city. The cheaper choice is a
   shuttle along the north side only.
4. **Let the city visibly change** by level, ending with one house settling.
5. **Drop the places** listed under "Cannot survive".
6. **Is tighter right?** The streets add up to much less floor than today, and
   fewer of them sit above each other.

My recommendation is yes to all six.

## Pictures and the sketch

All in (scratch, not kept) design-look/

- look-1b.png: the corrected sheet
- look-1.mp4: the film
- b-plan.png, b-section.png, v1.ppm to v7.ppm: the sheet's parts
- city3.py (layout), detail3.py (fronts and people), look3.c (drawing),
  check3.py (measurements), film3.py and film_run.py (film), sheet3.py:
  throwaway, not a generator
- look-1.png, city2.py and their helpers: the second pass
- hill.py, d-plan.png, d-sections.png, d-views.png: the first sketch

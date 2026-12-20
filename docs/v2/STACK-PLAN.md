# The stack plan

> **Current V2 plans** · [City Megabuild](astra/CITY-MEGABUILD.md) · [Levels 1–6](astra/LEVELS-1-6.md) · [Graphics Maxx](astra/GRAPHICS-MAXX.md)
>
> Obsolete well layout and drawings. Do not build from these. See [the fault inventory](astra/RECOVERY.md).

One walled city, stood on end. The six places of levels 1 to 6 lie round one
well, over and under each other, and the way winds down it. Over them hangs an
upper city as large as the undercity.

Every number on this page comes from `stack-plan.data.mjs`. The checker walks
it, looks along its sight lines, runs the train and lets the sun in:

```
node docs/v2/stack-plan.check.mjs --write   check, and fill city-plan.json
node docs/v2/stack-plan.draw.mjs            draw docs/v2/stack/*.png
node docs/v2/stack-plan.tables.mjs          fill the tables on this page
```

Nothing is built from it yet. The grey starts when Jake has picked.

## 1. The pictures

The slice from the side, rolled out as if you stood in the Well and turned
round once:

![The slice from the side](stack/1-side.png)

The main way from above:

![The main way from above](stack/2-top.png)

The whole city, above and below 250 m:

![The balance of the city](stack/9-city-balance.png)

Plans floor by floor: [Square](stack/3-square.png),
[Station](stack/4-station.png), [Market](stack/5-market.png),
[Steps](stack/6-steps.png), [Ward](stack/7-ward.png),
[Vein](stack/8-vein.png). The city with its names:
[three rows](stack/10-city-rows.png).

## 2. How it is laid

- **One well, 38 x 28 m, 62 m deep in the slice.** All six places look into
  it. From any rail you see where you came from and where you are going.
- **Round and down.** Square north at 0, Station east at +5 and +11, Market
  west at +5 to -12, Steps south from 0 to -22, Ward north-east at -22 and
  -32, Vein west, south and at the bottom, -32 to -62.
- **Solid first.** The city is a block of homes 38 to 52 m high over the
  Square, and the streets are cut out of it. To light a place we cut a slot
  along the sun's line. We never thin the city out.
- **The sun** stands at bearing 225, 60 degrees up. The long streets face 65,
  20 degrees off its line, so that its light runs along them.
- **Heights** are metres over the Square's floor, which is 250 m in the city.
  x points to bearing 65, z to bearing 155.
- **One main way**, 8 m wide or more but for two galleries, a stair and the
  red main, in 27 legs. Each leg ends at something you can name. Camps, dens,
  shops and roofs lie beside, over and under it.

## 3. The whole city: 31 places

<!-- table:sums -->

| Part  | Places | Hubs | Ground, m2 | Camps | Height, m |
|-------|--------|------|------------|-------|-----------|
| Above | 14     | 7    | 136,400    | 42    | 690       |
| Start | 3      | 2    | 19,052     | 9     | 95        |
| Below | 14     | 7    | 133,182    | 42    | 672       |

<!-- /table -->

The check counts places, ground and camps: above must have at least 80% of
what is below. It has more than all of it. Ground is the footprint of a place.
130,000 m2 each way fits inside the cube of 500 m with air to spare, so no
place was cut or merged. Each has three camps. The start has 19,000 m2, not
30,000: its three places are small and stacked.

<!-- table:city -->

| Place                 | Kind | Part  | Levels | Floor to top | Ground |
|-----------------------|------|-------|--------|--------------|--------|
| Spire Foot            | set  | above | 19-20  | 450-500 m    | 9,900  |
| Visor Barracks        | set  | above | 17-18  | 405-450 m    | 9,500  |
| The Balance           | set  | above | 18     | 400-455 m    | 9,500  |
| Glass Market          | hub  | above | 17     | 405-440 m    | 9,750  |
| Cloud Terrace         | hub  | above | 18-19  | 400-450 m    | 9,900  |
| Tea Terraces          | set  | above | 16     | 350-415 m    | 9,900  |
| Sky Docks             | set  | above | 15-16  | 350-395 m    | 9,775  |
| Studio Nine           | hub  | above | 16-17  | 350-395 m    | 9,900  |
| Rain Works            | set  | above | 14-15  | 345-395 m    | 9,500  |
| Water Tower Village   | hub  | above | 14     | 340-385 m    | 9,500  |
| Kite Village          | hub  | above | 15     | 330-380 m    | 9,975  |
| Cable Cross           | hub  | above | 13     | 300-342 m    | 9,900  |
| Rooftop Town          | hub  | above | 13-14  | 300-335 m    | 9,900  |
| Hanging Wall          | set  | above | 12-13  | 262-340 m    | 9,500  |
| Through-Tower Station | set  | start | 1-2    | 243-274 m    | 5,856  |
| Dragon Gate Square    | hub  | start | 1-2    | 242-272 m    | 7,424  |
| West Market           | hub  | start | 2-3    | 238-272 m    | 5,772  |
| Eighteen Steps        | set  | below | 3-4    | 228-258 m    | 7,440  |
| Taiping Ward          | hub  | below | 4-5    | 218-236 m    | 10,908 |
| Dragon Vein           | set  | below | 5-6    | 188-226 m    | 8,584  |
| Pear Garden           | set  | below | 6-7    | 140-182 m    | 9,000  |
| Sparrow Town          | hub  | below | 8      | 125-180 m    | 9,500  |
| Coffin Row            | hub  | below | 8-9    | 115-178 m    | 9,500  |
| Black Lotus           | hub  | below | 9      | 112-172 m    | 9,500  |
| Temple Street         | hub  | below | 7-8    | 112-170 m    | 9,900  |
| Ghost Station         | hub  | below | 9-10   | 60-108 m     | 9,350  |
| Pump Cathedral        | set  | below | 10-11  | 50-112 m     | 9,500  |
| Furnace Ward          | set  | below | 10     | 45-108 m     | 9,900  |
| Throat’s Foot         | set  | below | 7      | 0-45 m       | 9,500  |
| Pile Forest           | set  | below | 11     | 0-45 m       | 9,975  |
| Fort Ward             | hub  | below | 11-12  | 0-45 m       | 10,625 |

<!-- /table -->

Hanging Wall now starts at 262 m, so it is truly above. Eighteen Steps hangs
between 228 and 258 m with most of its ground below 250, so it is truly below.

### How they hang together

Every place can be walked to from the Square, and has a way up and a way down.

<!-- table:links -->

**Below:**

- Dragon Vein: stair to Pear Garden (6 m), stair to Temple Street (18 m).
- Pear Garden: fall to Throat’s Foot (95 m), bridge to Sparrow Town (5 m),
  bridge to Temple Street (5 m), bridge to Black Lotus (10 m).
- Throat’s Foot: gate to Fort Ward (5 m), gate to Pile Forest (5 m), ladders
  to Ghost Station (16 m).
- Sparrow Town: stair to Coffin Row (10 m).
- Black Lotus: bridge to Coffin Row (10 m), well to Fort Ward (67 m).
- Ghost Station: stair to Temple Street (6 m), tunnel to Furnace Ward (11 m).
- Furnace Ward: hoist to Temple Street (4 m), slag stair to Throat’s Foot (10
  m).
- Pump Cathedral: stair to Sparrow Town (13 m), stair to Pile Forest (5 m).
- Fort Ward: gate to Pile Forest (5 m).
- Coffin Row: well to Pump Cathedral (3 m).
- Taiping Ward: stair to Sparrow Town (38 m).
- Eighteen Steps: canyon stair to Hanging Wall (35 m).

**Above:**

- Eighteen Steps: canyon stair to Hanging Wall (35 m).
- West Market: roof stair to Rooftop Town (29 m).
- Dragon Gate Square: cable car to Cable Cross (42 m), scaffold to Kite
  Village (58 m).
- Hanging Wall: cable car to Rain Works (7 m).
- Rooftop Town: stair to Water Tower Village (11 m), lift to The Balance (65
  m).
- Cable Cross: stair to Tea Terraces (8 m), cable car to Kite Village (10 m).
- Water Tower Village: lift to Cloud Terrace (15 m).
- Kite Village: bridge to Rain Works (15 m).
- Sky Docks: gangway to Kite Village (15 m), bridge to Tea Terraces (10 m),
  bridge to Studio Nine (25 m), stair to Glass Market (10 m).
- Studio Nine: bridge to Rain Works (25 m), cable car to Hanging Wall (36 m),
  stair to Glass Market (14 m).
- Rain Works: stair to Visor Barracks (10 m).
- Glass Market: bridge to Visor Barracks (15 m), bridge to The Balance (20 m),
  stair to Spire Foot (10 m).
- The Balance: bridge to Cloud Terrace (15 m), sky bridge to Spire Foot (35
  m).
- Visor Barracks: guarded bridge to Spire Foot (20 m).
- Tea Terraces: stair to Glass Market (35 m).
- Cloud Terrace: sky bridge to Spire Foot (35 m).

<!-- /table -->

The **Well of the slice is the Throat**: one shaft from the fort to the Spire.
Until the fall at level 7 the gauge yard is a deck across it.

### The three early looks at the upper city

- **Siu's Roof, level 3**, belongs to slice 1: a kite-maker's roof, 20 x 24 m
  at 330 m, a corner of Kite Village. Up from the Kite Pocket by a scaffold of
  eight flights on the tower's face, or by the kite hoist in 12 s. Down the
  same way, or by umbrella, 80 m into the Square.
- **Lu's Teahouse, level 7**, a corner of Tea Terraces: the tea hoist, 88 m,
  from the roof over the noodle house. Up and down.
- **The Valet Garden, level 10**, a corner of Cloud Terrace: the valets' lift,
  136 m, from the west roofs over the Market. Up and down.

### The upper city seen from the slice

Wherever the slice has sky, the upper city fills more than half of it. The
first number is how much of the view over 20 degrees is open at all.

<!-- table:up -->

| From               | Sky open | Of it upper city | Whose                     |
|--------------------|----------|------------------|---------------------------|
| The Square         | 8%       | 57%              | Sky Docks, Studio Nine    |
| Kite Pocket        | 14%      | 78%              | Sky Docks, Kite Village   |
| Train Street       | 8%       | 75%              | Sky Docks, Glass Market   |
| Tower Yard         | 12%      | 67%              | Rain Works, Glass Market  |
| Food Deck          | 7%       | 86%              | Sky Docks, Visor Barracks |
| Lantern Loft       | 13%      | 53%              | Sky Docks, Glass Market   |
| Head of the Stairs | 3%       | 55%              | Glass Market, Spire Foot  |
| Upper Flights      | 3%       | 64%              | Spire Foot, Cloud Terrace |
| Herbalists’ Court  | under 1% | 56%              | Cloud Terrace             |
| Noodle Court       | 3%       | 74%              | Sky Docks, Glass Market   |
| Gauge Yard         | 2%       | 98%              | Sky Docks, Glass Market   |

<!-- /table -->

- **Over the Square and the Well: Sky Docks**, 100 m up. Lit undersides,
  cranes, landing craft that come down past the slot.
- **Over the Tower Yard: Rain Works.** Pipes as thick as a street, drips, a
  flash inside now and then.
- **Over the Market: The Balance**, its gold beam moving slowly.
- **Over the Steps: Cloud Terrace.** Gardens spill over its edge.
- **Over the Kite Pocket: Kite Village**, with the scaffold up to it.

### The sun goes through it

Each patch of sun in the slice has a slot where its line meets the upper city.
x and z say where the middle of the shaft comes through the underside.

<!-- table:shafts -->

| Patch in              | Size    | The shaft comes through (x, z there)       |
|-----------------------|---------|--------------------------------------------|
| S1 Covered Road       | 5 x 3   | The Balance -133, 5                        |
| S1 Covered Road       | 5 x 3   | The Balance -117, 5                        |
| S1 Covered Road       | 6 x 3   | The Balance -106, 4                        |
| S2 The Square         | 9 x 7   | Sky Docks -60, -2                          |
| S2 The Square         | 7 x 5   | Sky Docks -48, 0                           |
| S3 Noodle House Galle | 5 x 3   | Sky Docks -37, -20; Glass Market -67, -9   |
| S4 Temple Court       | 6 x 4   | Sky Docks -23, 1; Glass Market -53, 12     |
| S5 The Kite Ledge     | 22 x 7  | Sky Docks -17, -33; Glass Market -47, -22  |
| T2 Concourse          | 3 x 6   | Studio Nine -29, 53                        |
| T4 The Platform       | 3 x 6   | Studio Nine -10, 51                        |
| T4 The Platform       | 4 x 6   | free air                                   |
| K1 Gate Hall          | 6 x 3   | The Balance -132, 29                       |
| K2 The Ramp           | 6 x 2   | free air                                   |
| K3 Food Deck          | 4 x 5   | The Balance -102, 24                       |
| K4 Goldfish Steps     | 3 x 4   | Cloud Terrace -100, 58                     |
| K5 Cloth Way          | 4 x 5   | Cloud Terrace -136, 44                     |
| E1 Head of the Stairs | 7 x 6   | Cloud Terrace -136, 67                     |
| E2 Upper Flights      | 6 x 4   | Cloud Terrace -118, 65                     |
| E3 Long Landing       | 4 x 5   | Cloud Terrace -105, 67                     |
| E4 Lower Flights      | 6 x 4   | Studio Nine -52, 57                        |
| E5 The Foot           | 5 x 5   | Studio Nine -42, 58                        |
| W1 Water Gate         | 4 x 3   | free air                                   |
| W2 Dentist Row        | 4 x 5   | Sky Docks -44, 6                           |
| W3 Laundry Deck       | 8 x 3   | Sky Docks -56, 10                          |
| W3 Laundry Deck       | 6 x 3   | The Balance -94, 20                        |
| V1 Pipe Gate          | 3 x 3   | Cloud Terrace -130, 48                     |
| V3 Valve Floor        | 5 x 3   | Cloud Terrace -113, 58                     |
| V4 The Red Main       | 2 x 12  | free air                                   |
| V5 Gauge Yard         | 5 x 10  | free air                                   |
| S-a Underdeck         | 8 x 4   | The Balance -94, 8                         |
| S-c Pigeon Roofs      | 14 x 12 | The Balance -117, -9                       |
| T-hall Tower Yard     | 14 x 12 | Studio Nine 14, 45                         |
| T-b Inner Balconies   | 8 x 5   | Glass Market -13, 30; Spire Foot -38, 39   |
| K-hall The Open Middl | 8 x 2.5 | The Balance -143, 11                       |
| K-b Chop Shop         | 6 x 4   | Rooftop Town -113, 1; The Balance -168, 20 |
| K-c Lantern Loft      | 14 x 12 | The Balance -115, 22                       |
| E-hall Herbalists’ Co | 10 x 8  | Cloud Terrace -95, 92                      |
| W-hall The Surgery    | 4 x 3.5 | Sky Docks -53, -46                         |
| W-hall The Surgery    | 4 x 3.5 | Sky Docks -43, -46                         |
| W-hall The Surgery    | 4 x 3.5 | Sky Docks -33, -46; Glass Market -62, -35  |
| W-y Noodle Court      | 6 x 10  | free air                                   |
| V-hall Pipe Works     | 4 x 5   | Studio Nine -51, 46                        |

<!-- /table -->

<!-- table:slots -->

In all 32 slots, 6,264 m2. Of its ground each gives up: Water Tower Village
2%, Sky Docks 15%, Studio Nine 8%, Glass Market 10%, The Balance 17%, Cloud
Terrace 11%, Spire Foot 3%.

<!-- /table -->

Build them as real gaps: between two decks, round a crane, through a garden's
edge. They move nothing in the upper places, which are only volumes today.

## 4. The walk of the eight missions

Seconds on foot are at 5.2 m/s: a run of 6.3 with its corners. Fights and
talks are what Dead Drop asks for, and a goal until they are played.

<!-- table:walk -->

**Dead Drop**, 4.9 minutes: 216 m, 41 s on foot, 150 s of fights, 100 s of
talk.

S1 Covered Road, S2 The Square (39 m, 8 s), Noodle house door (16 m, 3 s),
Noodle House (14 m, 3 s), Kitchen (22 m, 4 s), Kitchen stair (13 m, 2 s),
Kitchen stair, up (14 m, 3 s), S5 The Kite Ledge (11 m, 2 s), Kite Pocket (24
m, 5 s), Kite stair (19 m, 4 s), Lift Hall (19 m, 4 s), Clock Yard (27 m, 5
s).

**Price on Your Arm**, 6.1 minutes: 200 m, 38 s on foot, 250 s of fights, 75 s
of talk.

Clock Yard, T1 Train Street (29 m, 5 s), T2 Concourse (31 m, 6 s), Under the
trains (21 m, 4 s), Tower Yard (26 m, 5 s), Under the trains (26 m, 5 s), T2
Concourse (21 m, 4 s), T3 Stair to the trains (19 m, 4 s), T4 The Platform (28
m, 5 s).

**Red Pole**, 5.4 minutes: 110 m, 21 s on foot, 230 s of fights, 70 s of talk.

Train stop, K1 Gate Hall (7 m, 1 s), K2 The Ramp (20 m, 4 s), K3 Food Deck (15
m, 3 s), The loud way (25 m, 5 s), its foot (18 m, 3 s), The Open Middle (26
m, 5 s).

**Eighteen Floors Down**, 4.9 minutes: 195 m, 37 s on foot, 210 s of fights,
45 s of talk.

The Open Middle, its foot (26 m, 5 s), Car Deck (18 m, 3 s), Drain tunnel (24
m, 5 s), E3 Long Landing (27 m, 5 s), Herbalists’ Court (31 m, 6 s), E3 Long
Landing (31 m, 6 s), E4 Lower Flights (21 m, 4 s), E5 The Foot (19 m, 4 s).

**The Surgeon**, 5.3 minutes: 132 m, 25 s on foot, 200 s of fights, 90 s of
talk.

E5 The Foot, W1 Water Gate (17 m, 3 s), Court stair (32 m, 6 s), Noodle Court
(27 m, 5 s), W2 Dentist Row (27 m, 5 s), The Surgery (30 m, 6 s).

**Hawk**, 6.3 minutes: 292 m, 56 s on foot, 275 s of fights, 45 s of talk.

The Surgery, W2 Dentist Row (30 m, 6 s), W3 Laundry Deck (33 m, 6 s), Edge to
the Vein (28 m, 5 s), V1 Pipe Gate (20 m, 4 s), V2 Warm Row (20 m, 4 s), V3
Valve Floor (23 m, 4 s), Pipe Works (40 m, 8 s), Upper ring (45 m, 9 s), V4
The Red Main (54 m, 10 s).

**The Engineer**, 4.4 minutes: 12 m, 2 s on foot, 150 s of fights, 110 s of
talk.

V4 The Red Main, V5 Gauge Yard (12 m, 2 s).

**Forty Thousand**, 6.5 minutes: 620 m, 119 s on foot, 210 s of fights, 60 s
of talk.

V5 Gauge Yard, Yard tunnel (35 m, 7 s), Repair stair (24 m, 5 s), V3 Valve
Floor (34 m, 7 s), V2 Warm Row (23 m, 4 s), V1 Pipe Gate (20 m, 4 s), Edge to
the Vein (20 m, 4 s), W3 Laundry Deck (28 m, 5 s), Noodle Court (34 m, 6 s),
Court stair (27 m, 5 s), W1 Water Gate (32 m, 6 s), E5 The Foot (17 m, 3 s),
E4 Lower Flights (19 m, 4 s), E3 Long Landing (21 m, 4 s), E2 Upper Flights
(21 m, 4 s), E1 Head of the Stairs (23 m, 4 s), K5 Cloth Way (21 m, 4 s), K1
Gate Hall (18 m, 3 s), Gate stair (16 m, 3 s), S1 Covered Road (18 m, 3 s), S2
The Square (39 m, 8 s), S4 Temple Court (33 m, 6 s), T1 Train Street (24 m, 5
s), T2 Concourse (31 m, 6 s), T3 Stair to the trains (19 m, 4 s), T4 The
Platform (28 m, 5 s).

<!-- /table -->

- **Between missions 2 and 3** one rides, 25 s from the Station to the Market.
- **Red Pole, the quiet way:** Food Deck, back door, tanks and cages, and into
  the Open Middle from behind Iron Han.
- **Forty Thousand** is the whole slice again, upwards, with streets that fall:
  the Laundry Deck, the lower flights and the Cloth Way each close behind you.

### The train

<!-- table:train -->

| From    | To     | Metres | Seconds |
|---------|--------|--------|---------|
| Station | Square | 78     | 12      |
| Square  | Market | 94     | 13      |
| Market  | Steps  | 84     | 12      |

<!-- /table -->

It leaves the Station through the hole in the tower, bends over the clock yard
and stops 11 m over the Square. Then it drops past the Covered Road's windows
to the Market's gate hall, and past the Cloth Way's to the head of the stairs.
No stretch is longer than 15 s, and each ends in open air.

### Down, and up again

| Down                       | Up again                           |
|----------------------------|------------------------------------|
| Steps, 0 to -22            | The same stairs; goods trolley     |
| Court stair, -22 to -32    | The same; fire stair from the Row  |
| Pipe Gate, -32 to -46      | The same street                    |
| Repair stair, -46 to -62   | The same                           |
| Off the red main, 26 m     | Steam from the gauge yard, 60 m    |
| Off the roofs, 12 to 14 m  | Kitchen stair, kite stair, hooks   |
| Loud way, -2 to -12        | Hoist stair, back lane             |
| Off Siu's Roof, 80 m       | Kite scaffold, kite hoist          |

**The roofs are the second way round**, 12 to 16 m up: Kite Pocket, over the
noodle house, Pigeon Roofs, west roofs past the Lantern Loft, south roofs, and
down to the concourse; and from the Kite Pocket over the east roofs to the
Inner Balconies. The Market joins them by the goldfish stair.

## 5. The six places

Faces: the compass bearing one walks. Sun: how much of the floor is lit at the
one hour. Every camp is 16 m or more each way with two ways in, and each hall
for a set piece is 25 m or more one way and 22 m or more the other.

### Dragon Gate Square, levels 1 and 2

Mission 1, Dead Drop. In by the gate, the body at the noodle counter, out
through the kitchen, up its stair, over the roof, and the last ambush under
the kite frame. Down by the lift hall to the note in the clock yard.

<!-- table:legs-square -->

| Leg | Name                 | Long x wide x high | Floor | Faces | Sun |
|-----|----------------------|--------------------|-------|-------|-----|
| S1  | Covered Road         | 42 x 9 x 5.5 m     | 0     | 65    | 9%  |
| S2  | The Square           | 36 x 22 x 10 m     | 0     | 65    | 20% |
| S3  | Noodle House Gallery | 36 x 6 x 4.3 m     | +5    | 65    | 4%  |
| S4  | Temple Court         | 24 x 10 x 8 m      | 0     | 65    | 17% |
| S5  | The Kite Ledge       | 30 x 8 x 30 m      | +12   | 65    | 68% |

- **S1** must look like `dragon-gate-square/01-covered-road`. At its end: the
  gate and its screen, red. The sun falls at x -52, z -25 (5 x 3 m); x -36, z
  -25 (5 x 3 m); x -25, z -26 (6 x 3 m).
- **S2** must look like `dragon-gate-square/02-the-square`. At its end: the
  little temple between two towers. Overhead: foot bridge at 8 m, foot bridge
  with homes at 26 m. Open right: the rail over the Well. A slit of sky 12 m
  wide. The sun falls at x -6, z -22 (9 x 7 m); x 6, z -20 (7 x 5 m).
- **S3** must look like `dragon-gate-square/04-teahouse-gallery`. At its end:
  the lit counter. Open right: the Square below. The sun falls at x 15, z -39
  (5 x 3 m).
- **S4** must look like `dragon-gate-square/03-temple-court`. At its end: the
  broken clock. Overhead: slab with homes at 6 m. Open right: the Well. The
  sun falls at x 31, z -19 (6 x 4 m).
- **S5** must look like `dragon-gate-square/09-kite-ledge`. At its end: the
  kite frame against the sky. A slit of sky 8 m wide. The sun falls at x 31, z
  -50 (22 x 7 m).

<!-- /table -->

<!-- table:rooms-square -->

| Beside the way | What | Size, floor  | Ways | The high place          |
|----------------|------|--------------|------|-------------------------|
| Noodle House   | hall | 28 x 22, 0   | 3    | the gallery, +5         |
| Underdeck      | camp | 26 x 20, -8  | 2    | crates and the duct, +3 |
| Goods Yard     | camp | 18 x 17, 0   | 3    | the loading deck, +4    |
| Pigeon Roofs   | camp | 18 x 16, +14 | 3    | the lofts, +3           |
| Lift Hall      | den  | 18 x 16, 0   | 3    | the lift truss, +5      |

- Also: Clock Yard (yard, 16 x 16, 0); Kite Pocket (yard, 18 x 16, +12);
  contract board: by the gate; shop: Auntie Seven’s counter; rares: the temple
  roof, the foot of the rim stair, the kite frame.
- Hook from S2 The Square to S3 Noodle House Gallery: over the rail of the
  gallery, 5 m.
- Hook from Kitchen to S5 The Kite Ledge: out of the kitchen on to the roof,
  12 m.
- Drop from Pigeon Roofs to Goods Yard: off the lofts into the yard, 14 m, by
  umbrella.
- Hoist from Kite Pocket to Siu’s Roof: the kite hoist, 68 m, 12 s.
- From S2 one sees the Market’s lantern and food deck, across the Well.
- From S2 one sees the hole in the tower, and the train in it.
- From S2 one sees the laundry of Taiping, far down.
- From S4 one sees the stair up to the station.

<!-- /table -->

### Through-Tower Station, levels 1 and 2

Mission 2, Price on Your Arm. The yard is the fight: the ground with the old
car, the yard stair, and the roof walk round it. Then the platform, and the
train is boarded while it moves.

<!-- table:legs-station -->

| Leg | Name                | Long x wide x high | Floor     | Faces | Sun |
|-----|---------------------|--------------------|-----------|-------|-----|
| T1  | Train Street        | 36 x 10 x 8 m      | 0 to +5   | 155   | 38% |
| T2  | Concourse           | 26 x 12 x 5 m      | +5        | 155   | 6%  |
| T3  | Stair to the trains | 17 x 6 x 4.4 m     | +5 to +11 | 65    | 0%  |
| T4  | The Platform        | 26 x 9.8 x 5 m     | +11       | 335   | 13% |

- **T1** must look like `through-tower-station/07-hole-from-below`. At its
  end: the lit hall under the sign, the hole with the train over it. Open
  right: the Well. A slit of sky 8 m wide. The sun falls through that slit.
- **T2** must look like `through-tower-station/03-concourse`. At its end: the
  stair up to the trains. Open right: the great stair below. The sun falls at
  x 23, z 34 (3 x 6 m).
- **T3** must look like `through-tower-station/10-roof-stair`. At its end:
  daylight at its head. No sun: lamps.
- **T4** must look like `through-tower-station/01-platform`. At its end: the
  mouth of the hole, full of day. Open left: the train; right: the yard. The
  sun falls at x 38, z 33 (3 x 6 m); x 39, z 19 (4 x 6 m).

<!-- /table -->

<!-- table:rooms-station -->

| Beside the way  | What | Size, floor  | Ways | The high place             |
|-----------------|------|--------------|------|----------------------------|
| Tower Yard      | hall | 26 x 28, +5  | 3    | old car, +4; roof walk, +6 |
| Freight Hall    | camp | 18 x 18, +5  | 2    | the crane rail, +4         |
| Inner Balconies | camp | 18 x 16, +16 | 3    | the upper ring, +4         |
| Car Shed        | camp | 18 x 18, -7  | 2    | the pit bridge, +3         |
| Signal Works    | den  | 18 x 16, +5  | 1    | the cable gallery, +4      |

- Also: contract board: by the ticket window; shop: the repair stall; rares:
  on the roof of the train, the end of the back passage.
- Hook from Tower Yard to Inner Balconies: up the crane to the balconies, 11
  m.
- From T1 one sees the food deck, below and across.
- From T4 one sees the roofs and foot bridges of the Square, through the hole.

<!-- /table -->

### West Market, levels 2 and 3

Mission 3, Red Pole. Loud: down the ramp through the stalls. Quiet: over the
tanks and cages. Both end in the Open Middle with Iron Han.

<!-- table:legs-market -->

| Leg | Name           | Long x wide x high | Floor      | Faces | Sun |
|-----|----------------|--------------------|------------|-------|-----|
| K1  | Gate Hall      | 22 x 12 x 6 m      | +5.5       | 65    | 4%  |
| K2  | The Ramp       | 18 x 10 x 7.5 m    | +5.5 to -2 | 65    | 7%  |
| K3  | Food Deck      | 26 x 10 x 11 m     | -2         | 155   | 5%  |
| K4  | Goldfish Steps | 20 x 8 x 7 m       | -2 to +6   | 155   | 8%  |
| K5  | Cloth Way      | 21 x 8 x 5 m       | +5.5 to 0  | 155   | 8%  |

- **K1** must look like `west-market/01-gate-hall`. At its end: the great
  lantern, hung in the Well. The sun falls at x -54, z 0 (6 x 3 m).
- **K2** must look like `west-market/02-the-ramp`. At its end: the great
  lantern, hung in the Well. The sun falls at x -38, z 3 (6 x 2 m).
- **K3** must look like `west-market/03-food-deck`. At its end: the goldfish
  over its steps. Open left: the Well. The sun falls at x -20, z -6 (4 x 5 m).
- **K4** must look like `west-market/07-goldfish-steps`. At its end: the
  goldfish on its landing. The sun falls at x -21, z 29 (3 x 4 m).
- **K5** must look like `west-market/08-cloth-way`. At its end: the gate at
  the head of the stair. The sun falls at x -56, z 15 (4 x 5 m).

<!-- /table -->

<!-- table:rooms-market -->

| Beside the way  | What | Size, floor  | Ways | The high place       |
|-----------------|------|--------------|------|----------------------|
| The Open Middle | hall | 28 x 28, -12 | 4    | the ring deck, +4.5  |
| Car Deck        | camp | 18 x 18, -12 | 2    | the half deck, +3    |
| Chop Shop       | camp | 16 x 18, -4  | 2    | car hoists, +3       |
| Lantern Loft    | camp | 18 x 18, +14 | 2    | the drying racks, +3 |
| Cold Store      | den  | 16 x 18, -4  | 1    | the meat rails, +3   |

- Also: Goldfish Landing (yard, 14 x 12, +6); contract board: in the gate
  hall; shop: the smith on the food deck; rares: under the goldfish, the drain
  tunnel, the loft racks.
- Drop from Lantern Loft to K2 The Ramp: through the loft’s hatch on to the
  ramp, 14 m.
- Drop from K3 Food Deck to The Open Middle: down the lift hole on to the
  stalls, 10 m.
- From K3 one sees the rail of the Square, and Train Street.
- From K3 one sees the gauge, at the bottom of the Well.

<!-- /table -->

### Eighteen Steps, levels 3 and 4

Mission 4, Eighteen Floors Down. Shields come up the stair, guns stand on the
bridges over it. Hook up to the Bridge House and the guns are yours.

<!-- table:legs-steps -->

| Leg | Name               | Long x wide x high | Floor      | Faces | Sun |
|-----|--------------------|--------------------|------------|-------|-----|
| E1  | Head of the Stairs | 18 x 21 x 10 m     | 0          | 65    | 12% |
| E2  | Upper Flights      | 24 x 10 x 9 m      | 0 to -11   | 65    | 16% |
| E3  | Long Landing       | 18 x 16 x 8 m      | -11        | 65    | 7%  |
| E4  | Lower Flights      | 24 x 10 x 9 m      | -11 to -22 | 65    | 10% |
| E5  | The Foot           | 14 x 14 x 9 m      | -22        | 65    | 10% |

- **E1** must look like `eighteen-steps/01-head-of-stairs`. At its end: the
  slit of the great stair. Overhead: bridge with homes at 14 m. A slit of sky
  10 m wide. The sun falls at x -55, z 37 (7 x 6 m).
- **E2** must look like `eighteen-steps/02-barbers-landing`. At its end: the
  lit front of the bridge house. Overhead: bridge with gunners at 6 m, bridge
  with homes at 14 m. A slit of sky 7 m wide. The sun falls at x -34, z 34 (6
  x 4 m).
- **E3** must look like `eighteen-steps/04-long-landing`. At its end: the
  cracked wall and its glass. The sun falls at x -18, z 36 (4 x 5 m, through a
  grating).
- **E4** must look like `eighteen-steps/05-rain-river`. At its end: the water
  tank on its legs. Overhead: bridge with gunners at 9 m. A slit of sky 7 m
  wide. The sun falls at x 12, z 34 (6 x 4 m).
- **E5** must look like `eighteen-steps/10-the-foot`. At its end: the white
  tooth over the gate. The sun falls at x 24, z 34 (5 x 5 m).

<!-- /table -->

<!-- table:rooms-steps -->

| Beside the way    | What | Size, floor  | Ways | The high place          |
|-------------------|------|--------------|------|-------------------------|
| Herbalists’ Court | hall | 28 x 28, -11 | 3    | three galleries, +4, +8 |
| Bridge House      | camp | 18 x 24, -2  | 4    | the house itself        |
| Funicular Yard    | camp | 18 x 18, -17 | 2    | the trolley way, +4     |
| Rain Drains       | camp | 16 x 16, -7  | 2    | the pipe bridge, +3     |
| Tank Works        | den  | 18 x 16, -22 | 1    | round the tank, +5      |

- Also: contract board: at the head; shop: the barber’s landing; rares: the
  drains, the top gallery of the court.
- Drop from Bridge House to E3 Long Landing: from the bridge on to the
  landing, 9 m.
- Hook from E3 Long Landing to Bridge House: up to the guns, 9 m.
- From E5 one sees the Well and the Market’s lights.

<!-- /table -->

### Taiping Ward, levels 4 and 5

Mission 5, The Surgeon. The row goes dark, the tooth last of all. Inside the
surgery three shafts of sun are the only light: step in and you are seen, stay
out and you see Red Mask cross them.

<!-- table:legs-ward -->

| Leg | Name         | Long x wide x high | Floor | Faces | Sun |
|-----|--------------|--------------------|-------|-------|-----|
| W1  | Water Gate   | 19 x 10 x 6 m      | -22   | 335   | 6%  |
| W2  | Dentist Row  | 32 x 8 x 9 m       | -32   | 335   | 6%  |
| W3  | Laundry Deck | 43 x 9 x 7 m       | -32   | 245   | 6%  |

- **W1** must look like `taiping-ward/01-water-gate`. At its end: the lamp
  over the plank. Open left: the Well. The sun falls at x 23, z 10 (4 x 3 m).
- **W2** must look like `taiping-ward/02-dentist-row`. At its end: the white
  glass front of the surgery. Overhead: slab bridge with homes at 11 m, slab
  bridge at 23 m. The sun falls at x 28, z -20 (4 x 5 m, through a grating).
- **W3** must look like `taiping-ward/06-laundry-deck`. At its end: the three
  red trunks. Open left: the Well. The sun falls at x 16, z -16 (8 x 3 m); x
  5, z -16 (6 x 3 m).

<!-- /table -->

<!-- table:rooms-ward -->

| Beside the way | What | Size, floor  | Ways | The high place            |
|----------------|------|--------------|------|---------------------------|
| The Surgery    | hall | 28 x 28, -32 | 3    | the glass gallery, +4.5   |
| Cut Flats      | camp | 18 x 16, -32 | 3    | the cut floor above, +3.5 |
| Shared Kitchen | camp | 18 x 16, -32 | 2    | the store deck, +3.5      |
| Over the Row   | camp | 16 x 20, -22 | 3    | water tanks, +3           |
| Coffin Homes   | den  | 16 x 16, -22 | 1    | the upper bunks, +3       |

- Also: Noodle Court (yard, 18 x 22, -32); contract board: at the Water Gate;
  shop: the noodle pot; rares: the tank lane, the edge to the Vein.
- Drop from W1 Water Gate to Noodle Court: off the plank over the red pot, 10
  m, by umbrella.
- Drop from Over the Row to W2 Dentist Row: into the row, 10 m.
- From W1 one sees the red pot of the court.
- From W3 one sees the gauge yard and its steam.
- From W3 one sees the red trunks and the gate of the Vein.

<!-- /table -->

### Dragon Vein, levels 5 and 6

Mission 6, Hawk: up through his crew in the pipe works, two rings, and out on
the red main as it bursts. Mission 7, The Engineer: off the main by umbrella
and hold the gauge yard, 38 x 28 m.

<!-- table:legs-vein -->

| Leg | Name         | Long x wide x high | Floor      | Faces | Sun |
|-----|--------------|--------------------|------------|-------|-----|
| V1  | Pipe Gate    | 28 x 9 x 7 m       | -32 to -46 | 155   | 2%  |
| V2  | Warm Row     | 12 x 9 x 7 m       | -46        | 155   | 0%  |
| V3  | Valve Floor  | 38 x 12 x 8.5 m    | -46        | 65    | 2%  |
| V4  | The Red Main | 28 x 5 x 12 m      | -36        | 335   | 11% |
| V5  | Gauge Yard   | 38 x 28 x 20 m     | -62        | 65    | 4%  |

- **V1** must look like `dragon-vein/01-pipe-gate`. At its end: the red gate
  between two trunks. Open left: the Well. The sun falls at x -25, z 10 (3 x 3
  m).
- **V2** must look like `dragon-vein/04-warm-row`. At its end: the first red
  wheel. No sun: lamps.
- **V3** must look like `dragon-vein/05-valve-floor`. At its end: the fire in
  the pipe works. Open left: the Well. The sun falls at x -7, z 19 (5 x 3 m).
- **V4** must look like `dragon-vein/06-on-the-pipe`. At its end: the burst
  joint, steaming. Open both: it crosses the Well. The sun falls at x 17, z -2
  (2 x 12 m).
- **V5** must look like `dragon-vein/08-gauge-yard`. At its end: the great
  gauge on the cracked wall. A slit of sky 28 m wide. The sun falls at x 18, z
  -4 (5 x 10 m).

<!-- /table -->

<!-- table:rooms-vein -->

| Beside the way | What | Size, floor  | Ways | The high place        |
|----------------|------|--------------|------|-----------------------|
| Pipe Works     | hall | 28 x 28, -46 | 2    | two rings, +5 and +10 |
| Condensers     | camp | 18 x 18, -46 | 2    | the hot pipes, +3     |
| Family Ledge   | camp | 17 x 16, -39 | 2    | the bunks, +3         |
| The Sump       | camp | 16 x 18, -62 | 2    | the sluice, +4        |
| Boiler Room    | den  | 18 x 18, -62 | 1    | the boiler tops, +5   |

- Also: contract board: at the first wheel; shop: the repair stair; rares: the
  sluice, the hot pipes, the red main.
- Drop from V4 The Red Main to V5 Gauge Yard: off the red main into the yard,
  26 m, by umbrella.
- Steam from V5 Gauge Yard to K3 Food Deck: up the Well on its steam, 60 m, by
  umbrella.
- From V1 one sees the Square’s rail, 46 m up.
- From V5 one sees the great lantern, and the sky.
- From V4 one sees the court one ate in, over one’s head.

<!-- /table -->

### Minutes of play

<!-- table:play -->

| Place                 | Story once | Rest once | Contracts | An evening |
|-----------------------|------------|-----------|-----------|------------|
| Dragon Gate Square    | 5 min      | 10 min    | 12 min    | 66 min     |
| Through-Tower Station | 6 min      | 9 min     | 10 min    | 60 min     |
| West Market           | 5 min      | 9 min     | 11 min    | 61 min     |
| Eighteen Steps        | 5 min      | 9 min     | 10 min    | 60 min     |
| Taiping Ward          | 5 min      | 9 min     | 10 min    | 58 min     |
| Dragon Vein           | 11 min     | 9 min     | 11 min    | 66 min     |

<!-- /table -->

Rest once: one lap of the three camps, the den, the rares, the shop and the
legs at a stroll. Contracts: the board's four, done once. An evening adds six
more laps, the den three times, three events in the street and the bag. A lap
of three camps takes 165 to 225 s and a camp is back after 60 to 90 s, so it is
always full again when you come round. These are sums, not played times.

## 6. Dragon Gate Square, ready for grey

The frame is in metres: x to bearing 65, z to bearing 155, floor 0 at the gate.
H is the clear height. Everything that is not in the table is solid.

<!-- table:boxes-square -->

| Id     | Piece             | x            | z              | Floor     | H   |
|--------|-------------------|--------------|----------------|-----------|-----|
| S1     | Covered Road      | -64 to -22   | -29.5 to -20.5 | 0         | 5.5 |
| S2     | The Square        | -22 to 14    | -36 to -14     | 0         | 10  |
| S3     | Noodle House Gall | -18 to 18    | -42 to -36     | +5        | 4.3 |
| S4     | Temple Court      | 14 to 38     | -24 to -14     | 0         | 8   |
| S5     | The Kite Ledge    | 16 to 46     | -54 to -46     | +12       | 30  |
| S-hall | Noodle House      | -14 to 14    | -64 to -42     | 0         | 10  |
| S-a    | Underdeck         | -22 to 4     | -34 to -14     | -8        | 6.5 |
| S-b    | Goods Yard        | -54 to -36   | -50 to -33     | 0         | 8   |
| S-c    | Pigeon Roofs      | -52 to -34   | -44 to -28     | +14       | 20  |
| S-e    | Lift Hall         | 44 to 62     | -22 to -6      | 0         | 8   |
| S-y    | Clock Yard        | 22 to 38     | -30 to -14     | 0         | 8   |
| S-k    | Kite Pocket       | 46 to 64     | -58 to -42     | +12       | 30  |
| s1     | Red stair         | -18 to -8    | -36 to -32     | 0 to +5   | 4.8 |
| s2     | its head          | -22 to -18   | -42 to -32     | +5        | 4   |
| s3     | Noodle house door | -3 to 3      | -42 to -36     | 0         | 4   |
| s4     | Goods door        | -48 to -42   | -33 to -29     | 0         | 4   |
| s5     | Side door         | -36 to -14   | -49 to -45     | 0         | 4   |
| s6     | Kitchen           | 14 to 25     | -61 to -51     | 0         | 4.5 |
| s7     | Kitchen stair     | 25 to 36     | -61 to -57.6   | 0 to +6   | 4   |
| s18    | its turn          | 36 to 40     | -61 to -54.3   | +6        | 4.5 |
| s19    | Kitchen stair, up | 25 to 36     | -57.5 to -54.3 | +6 to +12 | 4.5 |
| s20    | its head          | 21 to 25     | -57.5 to -54   | +12       | 20  |
| s8     | Kite stair        | 51.5 to 56.5 | -42 to -22     | +12 to 0  | 4.5 |
| s9     | Lift door         | 38 to 44     | -21 to -17     | 0         | 4   |
| s10    | Rim stair         | -12 to 6     | -13.5 to -9.5  | 0 to -8   | 5   |
| s11    | its foot          | -16 to -12   | -14 to -9      | -8        | 4   |
| s12    | its head          | 6 to 10      | -14 to -9      | 0         | 4   |
| s13    | Train stop        | -20 to 8     | -37 to -31.7   | +11       | 5   |
| s14    | Stop stair        | -32 to -20   | -37 to -33     | +11 to +5 | 4   |
| s15    | its foot          | -36 to -32   | -42 to -33     | +5        | 4   |
| s16    | to the gallery    | -36 to -22   | -42 to -38     | +5        | 4   |
| s17    | Roof door         | 12 to 20     | -56 to -54     | +12       | 20  |

<!-- /table -->

**What to set in it:**

- **Covered Road.** A slab with homes over all of it. Shutters and six shop
  fronts left, crates and a tea stove right, red pipes at both edges. Three
  slots in the slab, the last just inside the gate.
- **The Square.** Two rows of stalls, one along z -34 to -31 and one along
  z -18 to -16, 13 m clear between them. The rail over the Well runs along
  z -14 from x -18 to 14. Two foot bridges cross at +16.5 and +17. Cover for a
  fight: the stalls, the gate's two posts, the board.
- **The temple** fills x 14 to 22, z -36 to -24, its front to the west, five
  steps up, with two lions. It is the landmark of the Square.
- **Noodle house.** Counter in the middle, gallery at +5 on three sides,
  kitchen at the east end. The gallery's open front is leg S3, over the
  Square, a hook or the red stair up from it.
- **Temple Court.** Temple wall left, rail of the Well right, the broken clock
  at its end. The clock yard is its bay to the left.
- **Kite Ledge.** Roof of the noodle house. Open sky, a kite frame at its end,
  the foot of the scaffold beyond it. The drop to the Square is on the right.
- **Underdeck.** Columns every 6 m, crates, the duct at +3. Daylight comes
  through a grating in the Square's floor, 8 x 4 m.
- **The train** stands on a trestle over the Square's north side, posts at
  x -18, -6 and 6, against the stalls and never in the way.

**Test before it is dressed:** from the start of S1 one sees the temple 75 m
off; from S2 one sees the Market's lantern over the Well, the train in the
hole, and the Ward's laundry far down; the sun lies on a fifth of the Square.

### The Station with it

<!-- table:boxes-station -->

| Id     | Piece             | x            | z            | Floor      | H   |
|--------|-------------------|--------------|--------------|------------|-----|
| T1     | Train Street      | 20 to 30     | -14 to 22    | 0 to +5    | 8   |
| T2     | Concourse         | 19 to 31     | 22 to 48     | +5         | 5   |
| T3     | Stair to the trai | 31 to 48     | 40 to 46     | +5 to +11  | 4.4 |
| T4     | The Platform      | 34.7 to 44.5 | 14 to 40     | +11        | 5   |
| T-hall | Tower Yard        | 54 to 80     | 12 to 40     | +5         | 30  |
| T-a    | Freight Hall      | 54 to 72     | 44 to 62     | +5         | 8   |
| T-b    | Inner Balconies   | 54 to 72     | -5 to 11     | +16        | 20  |
| T-c    | Car Shed          | 36 to 54     | -12 to 6     | -7         | 6   |
| T-e    | Signal Works      | 56 to 74     | 66 to 82     | +5         | 8   |
| t1     | Stair head        | 48 to 52.5   | 34 to 46     | +11        | 4   |
| t2     | on to the platfor | 44 to 48     | 34 to 39     | +11        | 4   |
| t3     | Under the trains  | 31 to 54     | 26 to 32     | +5         | 4.6 |
| t4     | Back passage      | 19 to 54     | 48 to 53     | +5         | 4   |
| t5     | Yard to Freight   | 60 to 66     | 40 to 44     | +5         | 4   |
| t6     | Balcony stair     | 45 to 49     | 10 to 24     | +11 to +16 | 4   |
| t7     | its head          | 45 to 54     | 5 to 10      | +16        | 4   |
| t8     | its foot          | 44 to 49     | 24 to 27     | +11        | 4   |
| t9     | Shed stair        | 31 to 35     | -6 to 7      | 0 to -7    | 4   |
| t10    | its head          | 30 to 35     | 7 to 11      | 0          | 4   |
| t11    | its foot          | 31 to 36     | -10 to -6    | -7         | 4   |
| t12    | Lift pit stair    | 56 to 60     | -6 to 6      | 0 to -7    | 4   |
| t13    | its foot          | 54 to 60     | 6 to 9       | -7         | 4   |
| t14    | shed back door    | 50 to 54     | 5 to 9       | -7         | 4   |
| t15    | to the Signals    | 62 to 66     | 62 to 66     | +5         | 4   |
| t17    | Conductor’s offic | 49 to 54     | 27 to 34     | +11        | 3.5 |
| t18    | its window        | 44 to 49     | 27 to 34     | +11        | 4   |
| t16    | Yard stair        | 56 to 68     | 12.5 to 15.5 | +5 to +11  | 4   |

<!-- /table -->

## 7. Triangles, under 1.0 million

In thousands, the most from any spot of a leg on a phone.

<!-- table:purse -->

| Leg                     | People | Street | Next | Far | Mirror | All |
|-------------------------|--------|--------|------|-----|--------|-----|
| S1 Covered Road         | 200    | 101    | 157  | 25  | 75     | 558 |
| S2 The Square           | 200    | 157    | 80   | 195 | 89     | 721 |
| S3 Noodle House Gallery | 200    | 90     | 157  | 85  | 72     | 604 |
| S4 Temple Court         | 200    | 80     | 133  | 195 | 70     | 678 |
| S5 The Kite Ledge       | 200    | 115    | 90   | 85  | 79     | 569 |
| T1 Train Street         | 200    | 133    | 72   | 195 | 83     | 683 |
| T2 Concourse            | 200    | 72     | 56   | 25  | 68     | 420 |
| T3 Stair to the trains  | 200    | 56     | 72   | 25  | 64     | 416 |
| T4 The Platform         | 200    | 72     | 80   | 85  | 68     | 505 |
| K1 Gate Hall            | 200    | 65     | 57   | 85  | 66     | 473 |
| K2 The Ramp             | 200    | 57     | 87   | 135 | 64     | 544 |
| K3 Food Deck            | 200    | 87     | 61   | 135 | 72     | 555 |
| K4 Goldfish Steps       | 200    | 61     | 87   | 25  | 65     | 439 |
| K5 Cloth Way            | 200    | 63     | 91   | 25  | 66     | 445 |
| E1 Head of the Stairs   | 200    | 91     | 121  | 145 | 73     | 630 |
| E2 Upper Flights        | 200    | 121    | 57   | 85  | 80     | 544 |
| E3 Long Landing         | 200    | 57     | 109  | 25  | 64     | 456 |
| E4 Lower Flights        | 200    | 109    | 59   | 85  | 77     | 530 |
| E5 The Foot             | 200    | 59     | 59   | 135 | 65     | 517 |
| W1 Water Gate           | 200    | 59     | 126  | 135 | 65     | 585 |
| W2 Dentist Row          | 200    | 126    | 102  | 25  | 81     | 535 |
| W3 Laundry Deck         | 200    | 102    | 75   | 135 | 76     | 588 |
| V1 Pipe Gate            | 200    | 75     | 47   | 135 | 69     | 526 |
| V2 Warm Row             | 200    | 47     | 116  | 25  | 62     | 449 |
| V3 Valve Floor          | 200    | 116    | 139  | 135 | 79     | 669 |
| V4 The Red Main         | 200    | 92     | 139  | 135 | 73     | 639 |
| V5 Gauge Yard           | 200    | 139    | 92   | 135 | 85     | 651 |

<!-- /table -->

- **People are measured** by the maker of the town's people: ten near 65,
  thirty far 35, the Courier and two of the story 48, a den of foes 46. Sum 194,
  planned as 200. About 80 draws.
- **The street is a purse, not a measure**: 9 for 10 m of one side up to 8 m
  high with its shops, stalls and signs; 3 for each 8 m over that; 12 for a
  bridge with homes; 25 for a landmark; 110 for the four walls of the Well; 60
  for the train; a quarter again for the wet floor's mirror. The maker of the
  streets has been asked for real numbers.
- **The fullest leg is the Square.** What is left to 1.0 million is for
  shadows, steam and what we forgot. The old worst view had 1.31 million.
- **Solid helps:** from most legs one sees one street, the next, and the Well.

## 8. The sixty paintings, and where each one stands

The hero stands at the spot, the camera 5 m behind and 2.4 m up. The strangers'
test and the screenshot beside the painting both use it. The checker proves
that he stands on that floor, sees what he should, and that the camera has
room.

<!-- table:shotsum -->

42 of the 60 can stand as they are painted; 18 must be painted again from the
grey.

<!-- /table -->

<!-- table:shots -->

**dragon-gate-square**

| Painting            | Stand in             | x, floor, z  | Faces | OK  |
|---------------------|----------------------|--------------|-------|-----|
| 01-covered-road     | Covered Road         | -56, 0, -25  | 61    | yes |
| 02-the-square       | The Square           | -14, 0, -24  | 57    | no  |
| 03-temple-court     | The Square           | 5, 0, -20    | 57    | yes |
| 04-teahouse-gallery | Noodle House Gallery | -11, 5, -39  | 65    | yes |
| 05-the-rim          | The Square           | 1, 0, -19    | 160   | yes |
| 06-lift-hall        | Lift Hall            | 50, 0, -14   | 65    | no  |
| 07-underdeck        | Underdeck            | -15, -8, -24 | 65    | no  |
| 08-stair-to-roofs   | Lift Hall            | 54, 0, -15   | 335   | no  |
| 09-kite-ledge       | The Kite Ledge       | 22, 12, -50  | 65    | no  |
| 10-quiet-hour       | The Square           | 8, 0, -22    | 251   | yes |

- `02-the-square`: the rail over the Well runs down the whole right side; the
  temple stands straight ahead, not at one’s elbow.
- `06-lift-hall`: it is a hall inside the tower: no rail and no open air at
  the left.
- `07-underdeck`: no ramp at its end: one comes and goes by a stair at each
  side.
- `08-stair-to-roofs`: the stair leaves the Lift Hall, 5 m wide and 12 m up;
  walls at both sides, the sky in its head.
- `09-kite-ledge`: the drop to the Square is at the right hand; the scaffold
  to Siu’s Roof climbs the tower at its end.

**through-tower-station**

| Painting             | Stand in            | x, floor, z    | Faces | OK  |
|----------------------|---------------------|----------------|-------|-----|
| 01-platform          | The Platform        | 39.6, 11, 35   | 328   | yes |
| 02-train-arrives     | The Platform        | 39.6, 11, 19   | 168   | yes |
| 03-concourse         | Concourse           | 25, 5, 28      | 141   | no  |
| 04-inner-balconies   | Inner Balconies     | 60, 16, 8      | 132   | no  |
| 05-tower-yard        | Tower Yard          | 59, 5, 29      | 45    | yes |
| 06-track-edge        | Train stop          | -13, 11, -33.5 | 81    | yes |
| 07-hole-from-below   | Train Street        | 25, 0, -8      | 155   | yes |
| 08-on-the-train-roof | the train’s roof    | 17, 14.3, -16  | 121   | yes |
| 09-conductors-office | Conductor’s office  | 52, 11, 30.5   | 247   | yes |
| 10-roof-stair        | Stair to the trains | 33.5, 5, 43    | 65    | yes |

- `03-concourse`: the stair up to the trains goes off to the left at the end,
  not straight on.
- `04-inner-balconies`: below the rail lies the Tower Yard with its old car,
  not a running line.

**west-market**

| Painting               | Stand in       | x, floor, z     | Faces | OK  |
|------------------------|----------------|-----------------|-------|-----|
| 01-gate-hall           | Gate Hall      | -62, 5.5, 0     | 65    | yes |
| 02-the-ramp            | The Ramp       | -44, 4.8, 0     | 65    | no  |
| 03-food-deck           | Food Deck      | -23, -2, 8      | 338   | yes |
| 04-open-middle         | Food Deck      | -23, -2, 0      | 65    | yes |
| 05-lantern-loft        | Lantern Loft   | -45, 14, -6     | 70    | yes |
| 06-chop-shop           | Chop Shop      | -82.5, -4, -10  | 245   | yes |
| 07-goldfish-steps      | Goldfish Steps | -23, -1.2, 16   | 155   | no  |
| 08-cloth-way           | Cloth Way      | -56, 5, 9       | 155   | no  |
| 09-delivery-chase      | The loud way   | -33, -3.8, 10.5 | 245   | no  |
| 10-from-the-train-stop | Train stop     | -64, 5.5, 9     | 9     | no  |

- `02-the-ramp`: the ramp goes straight and down; the great lantern hangs over
  the Well at its end.
- `07-goldfish-steps`: shops on both sides: there is no open side here.
- `08-cloth-way`: a closed street between two rows of cloth, falling 5.5 m; no
  canal and no pipes at the right.
- `09-delivery-chase`: the ramp is straight and goes down, 7 m wide.
- `10-from-the-train-stop`: one looks along the Gate Hall to the lantern, not
  into a round yard.

**eighteen-steps**

| Painting            | Stand in           | x, floor, z   | Faces | OK  |
|---------------------|--------------------|---------------|-------|-----|
| 01-head-of-stairs   | Head of the Stairs | -58, 0, 35    | 62    | yes |
| 02-barbers-landing  | Upper Flights      | -34, -5, 34   | 65    | yes |
| 03-bridge-house     | Upper Flights      | -33, -5, 36   | 65    | yes |
| 04-long-landing     | Long Landing       | -18, -11, 34  | 65    | yes |
| 05-rain-river       | Lower Flights      | -3, -11.3, 34 | 65    | yes |
| 06-goods-funicular  | Funicular Yard     | 30, -17, 58   | 239   | yes |
| 07-herbalists-court | Herbalists’ Court  | -12, -11, 54  | 128   | yes |
| 08-look-back-up     | The Foot           | 23, -22, 34   | 245   | yes |
| 09-over-the-stair   | Over the stair     | -25, -1.6, 45 | 263   | yes |
| 10-the-foot         | The Foot           | 22, -22, 33   | 23    | yes |

**taiping-ward**

| Painting            | Stand in      | x, floor, z    | Faces | OK  |
|---------------------|---------------|----------------|-------|-----|
| 01-water-gate       | Water Gate    | 25, -22, 22    | 335   | yes |
| 02-dentist-row      | Dentist Row   | 29, -32, -17   | 335   | yes |
| 03-noodle-court     | Noodle Court  | 29, -32, 2     | 335   | yes |
| 04-court-from-above | Court balcony | 31.5, -22, 8.8 | 19    | yes |
| 05-cut-flats        | Cut Flats     | 6, -32, -38    | 245   | yes |
| 06-laundry-deck     | Laundry Deck  | 20, -32, -18.5 | 245   | yes |
| 07-light-shaft-down | Laundry Deck  | 3, -32, -14.6  | 146   | yes |
| 08-light-shaft-up   | Noodle Court  | 29, -32, -10   | 128   | yes |
| 09-blackout         | Noodle Court  | 29, -32, -10   | 158   | yes |
| 10-edge-to-the-vein | Laundry Deck  | -13, -32, -18  | 239   | no  |

- `10-edge-to-the-vein`: walking out of the Ward the Well and its trunks are
  at the left hand, the tea stall at the right.

**dragon-vein**

| Painting            | Stand in     | x, floor, z      | Faces | OK  |
|---------------------|--------------|------------------|-------|-----|
| 01-pipe-gate        | Pipe Gate    | -22.5, -33, -12  | 156   | no  |
| 02-trunk-shaft-up   | Pipe Gate    | -21, -45, 12     | 340   | no  |
| 03-trunk-shaft-down | Pipe Gate    | -18.5, -38, -2   | 98    | no  |
| 04-warm-row         | Warm Row     | -22.5, -46, 16.5 | 155   | no  |
| 05-valve-floor      | Valve Floor  | -13, -46, 20     | 65    | yes |
| 06-on-the-pipe      | The Red Main | 17, -36, -9      | 155   | yes |
| 07-repair-shop      | Condensers   | -50, -46, 19     | 245   | yes |
| 08-gauge-yard       | Gauge Yard   | -12, -62, 2      | 58    | yes |
| 09-rats-climbing    | The Red Main | 14.8, -36, 2     | 312   | no  |
| 10-neon-hawk        | Pipe Works   | 29, -46, 34      | 18    | yes |

- `01-pipe-gate`: the street goes down 14 m to the gate; one sees the gate
  from above, at its foot.
- `02-trunk-shaft-up`: the same without the rats.
- `03-trunk-shaft-down`: the Well is at the left hand, the trunk at the right.
- `04-warm-row`: homes on both sides; the pipe runs overhead, and the Well is
  behind one.
- `09-rats-climbing`: out, with its quest; instead: the jump off the red main,
  the umbrella opening, the gauge yard 26 m below.

<!-- /table -->

The Surgery itself has no painting, nor have the Tower Yard's roof walk, the
Bridge House from inside, or Siu's Roof. They are wanted.

## 9. To decide

1. **The frame.** Built straight on x and z, the site is turned 25 degrees from
   north. Then the sun in the engine is one constant, [-0.470, 0.866, 0.171],
   and the compass and map turn by 25 degrees. I advise it: every wall stays
   on the grid.
2. **Gratings in floors.** Two in the Square's floor: one lights the Underdeck,
   one by the rail lights Dentist Row, 32 m below. One in the Goldfish Landing
   lights the Long Landing. One can walk on all three.
3. **`city-plan.json` holds both cities.** Its new part `stack` has the 31
   places with their links, slots and early looks. `districts` is still the
   old layout, because the game stands on it. When Jake picks the new one, the
   old part goes. `gone` is empty.
4. **The mission lengths** are 4 to 7 minutes each, 45 in all. Dead Drop speaks
   of an hour: the rest is camps on the way.

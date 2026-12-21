# Nine Dragon City · the stack plan

> **State:** in progress, 2026-12-21: 353 floor rectangles in six districts.
> The next check is an unmarked walk through the intersections.

[All plans](../README.md)
· [City Megabuild](2026-12-19-astra-city-megabuild-master-PLAN.md)
· [Levels 1–6](2026-12-19-astra-levels-1-6-PLAN.md)
· [Graphics Maxx](2026-12-19-astra-graphics-maxx-PLAN.md)

Walk east from the Covered Road into Dragon Gate Square. The opposite street
is a storey below. At the market ramp the canyon turns south, then east again
under the railway. Crossings and inhabited decks interrupt the fall. The next
turn hides the bottom until you descend to the works.

The six starting districts and the surrounding city share one coordinate
model. The three starter reservations cover Square, Station and Market. The
first three lower reservations continue the playable route through Steps, Ward
and Vein. The other twenty-five preserve space for later content.

## Progress

| Row | Work | State |
| --- | --- | --- |
| ST1 | Check the six districts against the 31 reservations | Done |
| ST2 | Generate the section, plans and route tables | Done |
| ST3 | Check the drop samples against the 25 m limit | Done |
| ST4 | Test ten turns without markers with a new player | Open |
| ST5 | Check the marked routes at stacked doors after a reload | Open |

Sections 1 and 2 record the offline checks. For ST4 aim for nine correct
turns. For ST5 compare the stair on the map to the street and test the
reverse route.
Keep the [street inspection](2026-12-21-codex-city-structure-PLAN.md)
with its matched views.

## 1. Checked layout

<!-- table:summary -->

| Checked quantity                        | Result        |
|-----------------------------------------|---------------|
| Main legs, rooms and connecting ways    | 27 / 41 / 270 |
| Named pieces and split floor rectangles | 338 / 353     |
| Openings and exposed edge spans         | 419 / 1,473   |
| Named anchors                           | 87            |
| Drop samples and distinct landing cells | 8,454 / 5,914 |
| Deepest open drop                       | 25 m off T2   |
| Packed background solids                | 4,090         |
| Volume occupied by those solids         | 77.59%        |
| Least building in a 5 × 5 m column      | 165 m         |

<!-- /table -->

These are plan checks. The checker walks metre cells, tests the actual slopes
and verifies shared-height openings and named anchors through each district
unlock. It samples drops at exposed edges and checks a visible way up from
every distinct landing cell. The deepest permitted fall is 25 m. Individual
models, animation and character movement still require in-game checks.

<!-- table:stages -->

| Through               | Pieces | Openings | Anchors |
|-----------------------|--------|----------|---------|
| Dragon Gate Square    | 45     | 49       | 22      |
| Through-Tower Station | 78     | 87       | 33      |
| West Market           | 157    | 183      | 46      |
| Eighteen Steps        | 207    | 251      | 61      |
| Taiping Ward          | 259    | 322      | 74      |
| Dragon Vein           | 338    | 419      | 87      |

<!-- /table -->

Read the rows cumulatively. Every piece assigned to the Square must be
reachable from S1 before the Station opens. Later gates cannot be used to
prove the earlier districts connected.

![The three reaches in section](../../v2/stack/1-side.png)

![The six places in plan](../../v2/stack/2-top.png)

### Coordinates and source files

Lengths are in metres. In the slice, y = 0 lies on Dragon Gate Square and +y
points up. The +x axis bears 65° and +z bears 155°. The game keeps x and z and
adds 250 m to y. For the city reservations apply the horizontal offset of −60
m on x and +45 m on z. The full cube is 500 m on each side. Four road mouths
enter at 250 m.

The centre of the West Reach runs from (−62, −1) to (−1, −1) in plan. The
Middle Reach turns to (−1, 53), then the East Reach runs to (56, 53). Gauge
Yard lies at y = −60. No empty column spans the city.

- [Authored geometry and routes](../../v2/stack-plan.data.mjs)
- [Slope segments, named anchors and gates](../../v2/stack-plan.model.mjs)
- [Floors, edges, landings and mass](../../v2/stack-plan.slice.mjs)
- [Checked reservations](../../v2/city-plan.json) in the `stack` field
- [Original fault inventory](../../v2/astra/RECOVERY.md) for historical context

After editing the source, rebuild the geometry, drawings and tables from the
repository root. The drawing tool also needs rsvg-convert.

```sh
node docs/v2/stack-plan.check.mjs --write
node docs/v2/stack-plan.draw.mjs
node docs/v2/stack-plan.tables.mjs
```

Run the read-only checks to catch physical faults and stale outputs.

```sh
node docs/v2/stack-plan.check.mjs
node docs/v2/stack-plan.draw.mjs --check
node docs/v2/stack-plan.tables.mjs --check
```

## 2. City reservations

![Upper, starter and lower space](../../v2/stack/9-city-balance.png)

![District names and adjacency](../../v2/stack/10-city-rows.png)

<!-- table:sums -->

| Band  | Places | Hubs | Set pieces | Ground m² | Camps |
|-------|--------|------|------------|-----------|-------|
| Above | 14     | 7    | 7          | 136,400   | 42    |
| Start | 3      | 2    | 1          | 30,220    | 9     |
| Below | 14     | 7    | 7          | 155,531   | 42    |

<!-- /table -->

Ground is the walkable area budget in square metres. A height range runs from
the bottom of a reservation to its top, measured from the city base. Area,
camps, missions, shops and active play time are separate budgets. The fourteen
upper and fourteen lower reservations each retain seven hubs and seven set
pieces.

<!-- table:city -->

| Place                 | Kind | Band  | Levels | Height m    | Ground m² |
|-----------------------|------|-------|--------|-------------|-----------|
| Spire Foot            | set  | above | 19…20  | 450…500     | 9,900     |
| Visor Barracks        | set  | above | 17…18  | 405…450     | 9,500     |
| The Balance           | set  | above | 18     | 400…455     | 9,500     |
| Glass Market          | hub  | above | 17     | 405…440     | 9,750     |
| Cloud Terrace         | hub  | above | 18…19  | 400…450     | 9,900     |
| Tea Terraces          | set  | above | 16     | 350…415     | 9,900     |
| Sky Docks             | set  | above | 15…16  | 350…395     | 9,775     |
| Studio Nine           | hub  | above | 16…17  | 350…395     | 9,900     |
| Rain Works            | set  | above | 14…15  | 345…395     | 9,500     |
| Water Tower Village   | hub  | above | 14     | 340…385     | 9,500     |
| Kite Village          | hub  | above | 15     | 330…380     | 9,975     |
| Cable Cross           | hub  | above | 13     | 300…342     | 9,900     |
| Rooftop Town          | hub  | above | 13…14  | 302…337     | 9,900     |
| Hanging Wall          | set  | above | 12…13  | 262…340     | 9,500     |
| Through-Tower Station | set  | start | 1…2    | 243…274     | 9,328     |
| Dragon Gate Square    | hub  | start | 1…2    | 242…272     | 11,484    |
| West Market           | hub  | start | 2…3    | 238…272     | 9,408     |
| Eighteen Steps        | set  | below | 3…4    | 230…258     | 10,006    |
| Taiping Ward          | hub  | below | 4…5    | 212…238     | 16,756    |
| Dragon Vein           | set  | below | 5…6    | 190…227.825 | 22,479    |
| Pear Garden           | set  | below | 6…7    | 140…182     | 9,000     |
| Sparrow Town          | hub  | below | 8      | 125…180     | 9,500     |
| Coffin Row            | hub  | below | 8…9    | 115…178     | 9,520     |
| Black Lotus           | hub  | below | 9      | 112…172     | 9,520     |
| Temple Street         | hub  | below | 7…8    | 112…170     | 9,900     |
| Ghost Station         | hub  | below | 9…10   | 60…108      | 9,350     |
| Pump Cathedral        | set  | below | 10…11  | 50…112      | 9,500     |
| Furnace Ward          | set  | below | 10     | 45…108      | 9,900     |
| Throat’s Foot         | set  | below | 7      | 0…45        | 9,500     |
| Pile Forest           | set  | below | 11     | 0…45        | 9,975     |
| Fort Ward             | hub  | below | 11…12  | 0…45        | 10,625    |

<!-- /table -->

### Connections between reservations

The lengths are straight distances between planned connection points. Detailed
streets, lifts and vehicle paths are authored separately.

<!-- table:links -->

| From                | To                  | Route          | m      |
|---------------------|---------------------|----------------|--------|
| Dragon Vein         | Pear Garden         | stair          | 42.76  |
| Dragon Vein         | Temple Street       | stair          | 20     |
| Pear Garden         | Throat’s Foot       | fall           | 95     |
| Throat’s Foot       | Pear Garden         | hoist          | 95     |
| Throat’s Foot       | Fort Ward           | gate           | 35     |
| Throat’s Foot       | Pile Forest         | gate           | 20     |
| Throat’s Foot       | Ghost Station       | ladders        | 126.19 |
| Pear Garden         | Sparrow Town        | bridge         | 30     |
| Pear Garden         | Temple Street       | bridge         | 10     |
| Pear Garden         | Black Lotus         | bridge         | 5      |
| Sparrow Town        | Coffin Row          | stair          | 20     |
| Black Lotus         | Coffin Row          | bridge         | 13     |
| Ghost Station       | Temple Street       | stair          | 25.32  |
| Furnace Ward        | Temple Street       | hoist          | 20.4   |
| Ghost Station       | Furnace Ward        | tunnel         | 10     |
| Furnace Ward        | Fort Ward           | slag stair     | 36.06  |
| Pump Cathedral      | Sparrow Town        | stair          | 13     |
| Pump Cathedral      | Pile Forest         | stair          | 5      |
| Fort Ward           | Pile Forest         | gate           | 21.21  |
| Black Lotus         | Fort Ward           | stair          | 67     |
| Coffin Row          | Pump Cathedral      | stair          | 3      |
| Taiping Ward        | Sparrow Town        | stair          | 54.41  |
| Eighteen Steps      | Hanging Wall        | canyon stair   | 74.11  |
| West Market         | Rooftop Town        | roof stair     | 30.59  |
| Dragon Gate Square  | Cable Cross         | cable car      | 101.92 |
| Dragon Gate Square  | Kite Village        | scaffold       | 58.08  |
| Hanging Wall        | Rain Works          | cable car      | 25.5   |
| Rooftop Town        | Water Tower Village | stair          | 25.18  |
| Cable Cross         | Tea Terraces        | stair          | 8      |
| Cable Cross         | Kite Village        | cable car      | 25     |
| Water Tower Village | Cloud Terrace       | lift           | 15     |
| Rooftop Town        | The Balance         | lift           | 63     |
| Kite Village        | Rain Works          | bridge         | 20     |
| Sky Docks           | Water Tower Village | gangway        | 25     |
| Sky Docks           | Tea Terraces        | bridge         | 95     |
| Sky Docks           | Studio Nine         | bridge         | 10     |
| Studio Nine         | Kite Village        | gangway        | 50     |
| Sky Docks           | Cloud Terrace       | stair          | 5      |
| Studio Nine         | Rain Works          | bridge         | 20     |
| Studio Nine         | Hanging Wall        | cable car      | 10     |
| Studio Nine         | Glass Market        | stair          | 31.62  |
| Rain Works          | Visor Barracks      | stair          | 10     |
| Glass Market        | Visor Barracks      | bridge         | 10     |
| Glass Market        | The Balance         | bridge         | 135    |
| The Balance         | Cloud Terrace       | bridge         | 35     |
| Glass Market        | Spire Foot          | stair          | 18.03  |
| Visor Barracks      | Spire Foot          | guarded bridge | 80.16  |
| The Balance         | Spire Foot          | sky bridge     | 85.15  |
| Tea Terraces        | Glass Market        | stair          | 5      |
| Cloud Terrace       | Spire Foot          | sky bridge     | 40     |

<!-- /table -->

### Early visits to the upper city

These small escorted visits have their own return journeys. They leave the
upper network closed. The first lookout is included in the slice.

<!-- table:pockets -->

- **Siu’s Roof** at level 3 in Kite Village. Travel up and back by the kite
  hoist from the Kite Pocket.
- **Lu’s Teahouse** at level 7 in Tea Terraces. Travel up and down in the tea
  hoist, 88 m, from the roof over the noodle house.
- **The Valet Garden** at level 10 in Cloud Terrace. Travel up and down in the
  valets’ lift, 136 m, from the west roofs over the Market.

<!-- /table -->

## 3. Light and long views

The daylight calculation projects the street cuts towards a sun at bearing
225°, 60° up. It traces the cut through upper reservations. At a shared grate
the rays for adjacent light patches use one physical opening.

<!-- table:grates -->

| Floor | x     | y   | z     | Size m |
|-------|-------|-----|-------|--------|
| T-c   | 24.5  | -7  | -4.5  | 5 × 7  |
| S2    | -13.5 | 0   | -12   | 7 × 4  |
| S2    | -31.5 | 0   | -25.5 | 9 × 5  |

<!-- /table -->

### Sun shafts

<!-- table:shafts -->

| Patch  | Size m  | Upper crossing      | x       | z      |
|--------|---------|---------------------|---------|--------|
| S1     | 6 × 4   | Open                | —       | —      |
| S1     | 6 × 4   | Open                | —       | —      |
| S1     | 6 × 4   | Open                | —       | —      |
| S2     | 12 × 6  | Open                | —       | —      |
| S2     | 10 × 6  | Open                | —       | —      |
| S3     | 6 × 4   | Open                | —       | —      |
| S4     | 6 × 4   | Cloud Terrace       | -57.38  | 14.62  |
| S5     | 30 × 7  | Open                | —       | —      |
| T2     | 6 × 4   | Sky Docks           | -17.54  | 57.76  |
| T2     | 6 × 4   | Cloud Terrace       | -44.67  | 67.63  |
| T4     | 6 × 5   | Sky Docks           | 1.71    | 29.47  |
| T4     | 6 × 5   | Sky Docks           | -16.29  | 29.47  |
| T4     | 6 × 5   | Cloud Terrace       | -43.41  | 39.35  |
| K1     | 6 × 4   | Water Tower Village | -117.62 | 33.28  |
| K2     | 6 × 4   | Cloud Terrace       | -120.47 | 43.29  |
| K3     | 5 × 5   | Cloud Terrace       | -95.46  | 52.01  |
| K3     | 5 × 5   | Cloud Terrace       | -95.46  | 72.01  |
| K4     | 6 × 4   | Cloud Terrace       | -116.73 | 85.38  |
| K5     | 5 × 5   | Water Tower Village | -134.87 | 51.06  |
| K5     | 5 × 5   | Water Tower Village | -135.81 | 73.4   |
| E1     | 8 × 6   | Open                | —       | —      |
| E2     | 6 × 4   | Open                | —       | —      |
| E3     | 6 × 5   | Sky Docks           | -58.68  | 91.72  |
| E3     | 6 × 5   | Cloud Terrace       | -85.81  | 101.59 |
| E4     | 6 × 4   | Sky Docks           | -38.12  | 91.61  |
| E4     | 6 × 4   | Cloud Terrace       | -65.25  | 101.48 |
| E5     | 6 × 5   | Sky Docks           | -13.1   | 95.7   |
| E5     | 6 × 5   | Cloud Terrace       | -40.23  | 105.57 |
| W1     | 5 × 5   | Sky Docks           | -13.1   | 82.7   |
| W1     | 5 × 5   | Cloud Terrace       | -40.23  | 92.57  |
| W1     | 4 × 4   | Sky Docks           | -13.1   | 65.7   |
| W1     | 4 × 4   | Cloud Terrace       | -40.23  | 75.57  |
| W2     | 4 × 4   | Open                | —       | —      |
| W2     | 4 × 4   | Open                | —       | —      |
| W3     | 4 × 4   | Sky Docks           | -34.53  | 13.67  |
| W3     | 4 × 4   | Cloud Terrace       | -61.66  | 23.54  |
| W3     | 6 × 4   | Cloud Terrace       | -95.66  | 18.54  |
| V1     | 6 × 4   | Water Tower Village | -115.07 | 8.32   |
| V2     | 4 × 5   | Water Tower Village | -141.7  | 43.96  |
| V3     | 8 × 4   | Water Tower Village | -124.7  | 42.46  |
| V4     | 6 × 4   | Sky Docks           | -47.24  | 78.66  |
| V4     | 6 × 4   | Cloud Terrace       | -74.37  | 88.53  |
| V5     | 6 × 6   | Water Tower Village | -88.38  | 80.62  |
| V5     | 6 × 6   | Cloud Terrace       | -120.93 | 92.47  |
| V5     | 6 × 4   | Cloud Terrace       | -117.93 | 102.47 |
| S-a    | 8 × 5   | Open                | —       | —      |
| S-b    | 7 × 6   | Rooftop Town        | -108.21 | -41.73 |
| S-b    | 7 × 6   | The Balance         | -161.38 | -22.38 |
| S-c    | 14 × 12 | Open                | —       | —      |
| T-hall | 16 × 12 | Sky Docks           | 24.46   | 58.76  |
| T-b    | 8 × 6   | Sky Docks           | 27.43   | 33.59  |
| K-b    | 6 × 5   | Water Tower Village | -129    | 13.56  |
| K-c    | 14 × 12 | Water Tower Village | -88.23  | 46.01  |
| K-c    | 14 × 12 | Cloud Terrace       | -120.78 | 57.86  |
| E-hall | 10 × 6  | Open                | —       | —      |
| W-hall | 4 × 4   | Open                | —       | —      |
| W-hall | 4 × 4   | Open                | —       | —      |
| W-hall | 4 × 4   | Open                | —       | —      |
| W-y    | 4 × 4   | Sky Docks           | -34.53  | 17.67  |
| W-y    | 4 × 4   | Cloud Terrace       | -61.66  | 27.54  |

<!-- /table -->

<!-- table:slots -->

The 48 cuts reserve 7,156 m² in aggregate across upper sites. The largest share
within any single reservation is 27.07%.

<!-- /table -->

### Looking up

The first percentage gives the clear directions sampled above 20° elevation at
each viewpoint. The second gives the fraction of those directions that
encounter an upper reservation. These are measures of the layout before the
final building detail.

<!-- table:up -->

| Leg    | Open   | Upper share | Reservations in view       |
|--------|--------|-------------|----------------------------|
| S2     | 7.27%  | 20.63%      | The Balance, Spire Foot    |
| S4     | 0.42%  | 36.36%      | Cloud Terrace              |
| S-k    | 13.27% | 44.64%      | Kite Village, Glass Market |
| T1     | 8.19%  | 53.52%      | Sky Docks, Spire Foot      |
| T-hall | 14.88% | 86.05%      | Studio Nine, Sky Docks     |
| K3     | 2.88%  | 58.67%      | Sky Docks, Cloud Terrace   |
| K-c    | 14.46% | 70.74%      | Sky Docks, Cloud Terrace   |
| E1     | 4.46%  | 83.62%      | Cloud Terrace, Sky Docks   |
| E2     | 3.27%  | 71.76%      | Sky Docks, Cloud Terrace   |
| E-hall | 6.69%  | 41.95%      | Sky Docks, Cloud Terrace   |
| W1     | 1.73%  | 91.11%      | Spire Foot, Sky Docks      |
| V5     | 0.23%  | 100%        | Sky Docks, Cloud Terrace   |

<!-- /table -->

## 4. Districts

In each plan the floor range follows the direction of travel. Lit is the share
of floor samples with a direct path to the sun in the checked layout. A way
count measures the room entrances. The notes describe the intended view and
shortcuts. Anchor coordinates are exact local standing points.

### Dragon Gate Square · levels 1–2

The Covered Road is a 60 m street. The Goods Yard leads to the fuse cupboard
stair and the Switch House below it. The two elevated lift landings and the
vent route are built inside the reserved feeder vault and breaker hall.

![Dragon Gate Square by level](../../v2/stack/3-square.png)

<!-- table:legs-square -->

| Leg | Name                 | L × W × H m  | Floor | Facing | Lit    |
|-----|----------------------|--------------|-------|--------|--------|
| S1  | Covered Road         | 60 × 9 × 5.5 | 0     | 65°    | 6.67%  |
| S2  | The Square           | 50 × 32 × 10 | 0     | 65°    | 18.06% |
| S3  | Noodle House Gallery | 48 × 6 × 4.3 | 5     | 65°    | 6.94%  |
| S4  | Temple Court         | 44 × 10 × 8  | 0     | 65°    | 7.27%  |
| S5  | The Kite Ledge       | 52 × 8 × 30  | 12    | 65°    | 59.13% |

<!-- /table -->

<!-- table:notes-square -->

- **S1** frames the gate and its screen, red.
- **S2** frames the little temple between two towers. Overhead structures
  include foot bridge at 12 m, foot bridge with homes at 38 m.
- **S3** frames the lit counter.
- **S4** frames the broken clock. Overhead structures include slab with homes at
  14 m.
- **S5** frames the kite frame against the sky.
- **Hook · S2 → S3** — over the rail of the gallery, 5 m.
- **Hook · s6 → S5** — out of the kitchen on to the roof, 12 m.
- **Drop · S-c → S-b** — off the lofts into the yard, 14 m, by umbrella.
- **Hoist · S-k → P1** — the kite hoist, 68 m, 12 s.
- At S2 (-30, 0, -11.5), look for the Market’s ramp across the canyon, and the
  great lantern at the bend.
- At S2 (-12, 0, -11.5), look for the great lantern at the bend.
- At S2 (-14, 0, -20), look for the hole in the tower, with the train in it.
- At S2 (-38, 0, -10.3), look for the Cage bridge and the red trunks under it.
- At S4 (12, 0, -16), look for Train Street, going up into the tower.

<!-- /table -->

<!-- table:rooms-square -->

| ID       | Room             | Kind  | Size m  | Floor | Ways |
|----------|------------------|-------|---------|-------|------|
| S-hall   | Noodle House     | hall  | 32 × 24 | 0     | 3    |
| S-a      | Underdeck        | camp  | 26 × 20 | -8    | 6    |
| S-b      | Goods Yard       | camp  | 18 × 18 | 0     | 6    |
| S-c      | Pigeon Roofs     | camp  | 18 × 16 | 14    | 3    |
| S-e      | Lift Hall        | elite | 18 × 18 | 0     | 3    |
| S-y      | Clock Yard       | yard  | 20 × 18 | 0     | 0    |
| S-k      | Kite Pocket      | yard  | 18 × 16 | 12    | 0    |
| S-temple | Temple roof      | yard  | 12 × 19 | 6     | 0    |
| S-tea    | The Second Latch | yard  | 12 × 4  | 0     | 0    |
| S-switch | Switch House     | yard  | 17 × 22 | -8    | 0    |
| S-relay  | Feeder vault     | yard  | 21 × 13 | -8    | 0    |

<!-- /table -->

<!-- table:anchors-square -->

| ID            | Use      | Floor    | x, y, z        |
|---------------|----------|----------|----------------|
| spawn         | start    | S1       | -104, 0, -28.5 |
| mei           | resident | S1       | -89.5, 0, -32  |
| rack          | activity | S-b      | -89, 0, -41    |
| radio         | signal   | S-c      | -88, 14, -32   |
| ladder        | shortcut | S-c      | -83, 14, -37   |
| fuse          | puzzle   | S-b      | -74.8, 0, -43  |
| switch-house  | dungeon  | S-switch | -55, -8, -43   |
| feeder        | puzzle   | S-relay  | -73, -8, -33   |
| dimming-sun   | boss     | S-switch | -49, -8, -32   |
| qiao          | story    | S-hall   | -26, 0, -58    |
| kitchen       | story    | s6       | -5, 0, -63     |
| clock         | story    | S-y      | 24, 0, -28     |
| kite          | story    | S-k      | 49, 12, -57    |
| square-board  | board    | S2       | -49, 0, -36    |
| square-shop   | shop     | S3       | -20, 5, -46    |
| square-rare-1 | rare     | S-temple | 2, 6, -30      |
| square-rare-2 | rare     | S-a      | -37, -8, -27   |
| square-rare-3 | rare     | S-k      | 58, 12, -62    |
| square-den-1  | den      | S-a      | -27, -8, -20   |
| square-den-2  | den      | S-b      | -83, 0, -47    |
| square-den-3  | den      | S-c      | -81, 14, -30   |
| square-elite  | elite    | S-e      | 51, 0, -17     |

<!-- /table -->

### Through-Tower Station · levels 1–2

Train Street climbs to a concourse at +5 m. Take the next stair up to the +11
m platform or cross into the Tower Yard.

![Through-Tower Station by level](../../v2/stack/4-station.png)

<!-- table:legs-station -->

| Leg | Name                | L × W × H m  | Floor | Facing | Lit    |
|-----|---------------------|--------------|-------|--------|--------|
| T1  | Train Street        | 44 × 10 × 8  | 0…5   | 155°   | 25.68% |
| T2  | Concourse           | 48 × 10 × 5  | 5     | 65°    | 12.5%  |
| T3  | Stair to the trains | 14 × 6 × 4.4 | 5…11  | 335°   | 0%     |
| T4  | The Platform        | 42 × 9.8 × 5 | 11    | 245°   | 9.52%  |

<!-- /table -->

<!-- table:notes-station -->

- **T1** frames the lit hall under the sign, the hole with the train over it.
- **T2** frames the stair up to the trains.
- **T3** frames daylight at its head.
- **T4** frames the mouth of the hole, full of day.
- **Hook · T-hall → T-b** — up the crane to the balconies, 11 m.
- At T1 (9, 0, 10), look for the food deck, across and below.
- At T2 (50, 5, 43.7), look for the Water Gate on its bridge, 25 m down.
- At T2 (12, 5, 43), look for the stairs, across the canyon.
- At T4 (24, 11, 10), look for the roofs and foot bridges of the Square, through
  the hole.

<!-- /table -->

<!-- table:rooms-station -->

| ID     | Room            | Kind  | Size m  | Floor | Ways |
|--------|-----------------|-------|---------|-------|------|
| T-hall | Tower Yard      | hall  | 30 × 28 | 5     | 2    |
| T-a    | Freight Hall    | camp  | 18 × 18 | 5     | 2    |
| T-b    | Inner Balconies | camp  | 18 × 16 | 16    | 4    |
| T-c    | Car Shed        | camp  | 18 × 18 | -7    | 3    |
| T-e    | Signal Works    | elite | 16 × 18 | 5     | 1    |

<!-- /table -->

<!-- table:anchors-station -->

| ID             | Use      | Floor  | x, y, z    |
|----------------|----------|--------|------------|
| station        | story    | T1     | 13, 0, 6   |
| pang           | resident | T4     | 46, 11, 11 |
| dispatch       | activity | T-hall | 72, 5, 44  |
| station-board  | board    | T2     | 16, 5, 36  |
| station-shop   | shop     | T1     | 16, 0, 2   |
| station-rare-1 | rare     | t18    | 52, 16, 18 |
| station-rare-2 | rare     | t4     | 84, 5, 68  |
| station-den-1  | den      | T-a    | 71, 5, 69  |
| station-den-2  | den      | T-b    | 73, 16, 18 |
| station-den-3  | den      | T-c    | 31, -7, 1  |
| station-elite  | elite    | T-e    | 106, 5, 39 |

<!-- /table -->

### West Market · levels 2–3

Food Deck and the ramp face the Square across the West Reach. Cloth Way turns
the route towards the main staircase.

![West Market by level](../../v2/stack/5-market.png)

<!-- table:legs-market -->

| Leg | Name           | L × W × H m   | Floor | Facing | Lit   |
|-----|----------------|---------------|-------|--------|-------|
| K1  | Gate Hall      | 37 × 12 × 6   | 5     | 65°    | 4.05% |
| K2  | The Ramp       | 38 × 10 × 7.5 | 5…-2  | 65°    | 6.84% |
| K3  | Food Deck      | 54 × 10 × 8   | -2    | 155°   | 7.41% |
| K4  | Goldfish Steps | 40 × 8 × 7    | -2…6  | 245°   | 7.5%  |
| K5  | Cloth Way      | 52 × 8 × 5    | 5…0   | 155°   | 9.62% |

<!-- /table -->

<!-- table:notes-market -->

- **K1** frames the great lantern, hung at the canyon’s bend.
- **K2** frames the great lantern, hung at the canyon’s bend.
- **K3** frames the back door and its green lamp.
- **K4** frames the goldfish on its landing.
- **K5** frames the gate at the head of the stair.
- **Drop · K3 → b3** — over the rail on to the Lantern bridge, 18 m.
- At K2 (-36, 1, 9), look for the Square’s rail, across the canyon.
- At K3 (-11, -2, 26), look for Train Street, where one was.
- At K3 (-11, -2, 40), look for the Drying deck and the Long Landing, where one
  goes.

<!-- /table -->

<!-- table:rooms-market -->

| ID     | Room             | Kind  | Size m  | Floor | Ways |
|--------|------------------|-------|---------|-------|------|
| K-hall | The Open Middle  | hall  | 28 × 28 | -12   | 7    |
| K-a    | Car Deck         | camp  | 18 × 18 | -12   | 2    |
| K-b    | Chop Shop        | camp  | 18 × 18 | -4    | 2    |
| K-c    | Lantern Loft     | camp  | 18 × 18 | 14    | 2    |
| K-e    | Cold Store       | elite | 18 × 18 | -4    | 1    |
| K-y    | Goldfish Landing | yard  | 16 × 14 | 6     | 0    |

<!-- /table -->

<!-- table:anchors-market -->

| ID            | Use      | Floor  | x, y, z      |
|---------------|----------|--------|--------------|
| ling          | story    | K3     | -15, -2, 51  |
| han           | boss     | K-hall | -48, -12, 21 |
| scales        | activity | K-y    | -68, 6, 54   |
| siu           | vista    | P1     | 78, 80, -65  |
| market-board  | board    | K1     | -70, 5, 18   |
| market-shop   | shop     | K3     | -18, -2, 30  |
| market-rare-1 | rare     | K-y    | -72, 6, 58   |
| market-rare-2 | rare     | k10    | -34, -11, 66 |
| market-rare-3 | rare     | K-c    | -54, 14, 24  |
| market-den-1  | den      | K-a    | -51, -12, 61 |
| market-den-2  | den      | K-b    | -77, -4, -5  |
| market-den-3  | den      | K-c    | -47, 14, 31  |
| market-elite  | elite    | K-e    | -99, -4, -5  |

<!-- /table -->

### Eighteen Steps · levels 3–4

The stair descends in two runs broken by landings. The chase route has
separate start, turn and finish anchors.

![Eighteen Steps by level](../../v2/stack/6-steps.png)

<!-- table:legs-steps -->

| Leg | Name               | L × W × H m  | Floor   | Facing | Lit   |
|-----|--------------------|--------------|---------|--------|-------|
| E1  | Head of the Stairs | 30 × 21 × 10 | 0       | 65°    | 7.3%  |
| E2  | Upper Flights      | 40 × 10 × 9  | 0…-10   | 65°    | 9.75% |
| E3  | Long Landing       | 30 × 16 × 7  | -10     | 65°    | 4.17% |
| E4  | Lower Flights      | 40 × 10 × 9  | -10…-20 | 65°    | 5%    |
| E5  | The Foot           | 20 × 16 × 9  | -20     | 65°    | 6.25% |

<!-- /table -->

<!-- table:notes-steps -->

- **E1** frames the slit of the great stair. Overhead structures include bridge
  with homes at 22 m.
- **E2** frames the lit front of the bridge house. Overhead structures include
  bridge with gunners at 8 m, bridge with homes at 26 m.
- **E3** frames the cracked wall and its glass.
- **E4** frames the water tank on its legs. Overhead structures include bridge
  with gunners at 10 m, bridge with homes at 30 m.
- **E5** frames the white tooth over the gate.
- **Drop · E-a → E3** — from the bridge house on to the landing, 8 m.
- **Hook · E3 → E-a** — up to the guns, 8 m.
- At E3 (-4, -10, 63), look for the concourse, where one was.
- At E3 (-5, -10, 64), look for the Food Deck’s lights over one’s head.
- At E5 (50, -20, 68), look for the Water Gate on its bridge.

<!-- /table -->

<!-- table:rooms-steps -->

| ID     | Room              | Kind  | Size m  | Floor | Ways |
|--------|-------------------|-------|---------|-------|------|
| E-hall | Herbalists’ Court | hall  | 28 × 28 | -10   | 3    |
| E-a    | Bridge House      | camp  | 18 × 24 | -2    | 4    |
| E-b    | Funicular Yard    | camp  | 18 × 18 | -14.5 | 2    |
| E-c    | Rain Drains       | camp  | 16 × 16 | -5    | 2    |
| E-e    | Tank Works        | elite | 18 × 16 | -20   | 1    |

<!-- /table -->

<!-- table:anchors-steps -->

| ID           | Use      | Floor | x, y, z        |
|--------------|----------|-------|----------------|
| fei          | resident | E1    | -86, 0, 85.8   |
| chase-1      | chase    | E1    | -80, 0, 79     |
| chase-2      | chase    | E2    | -46, -4.5, 79  |
| chase-3      | chase    | E2    | -28, -9.31, 76 |
| chase-4      | chase    | E3    | -20, -10, 70   |
| chase-5      | chase    | E4    | 24, -14.5, 69  |
| chase-6      | chase    | E5    | 49, -20, 69    |
| steps-board  | board    | E1    | -70, 0, 74     |
| steps-shop   | shop     | E2    | -46, -4.5, 82  |
| steps-rare-1 | rare     | E-c   | -50, -5, 102   |
| steps-rare-2 | rare     | e12   | 2, -2, 112     |
| steps-den-1  | den      | E-a   | -15, -2, 74    |
| steps-den-2  | den      | E-b   | 23, -14.5, 87  |
| steps-den-3  | den      | E-c   | -52, -5, 98    |
| steps-elite  | elite    | E-e   | 77, -20, 70    |

<!-- /table -->

### Taiping Ward · levels 4–5

Look out across the occupied decks from the clinic level. The lower route
returns towards the works under the first crossing.

![Taiping Ward by level](../../v2/stack/7-ward.png)

<!-- table:legs-ward -->

| Leg | Name         | L × W × H m | Floor | Facing | Lit   |
|-----|--------------|-------------|-------|--------|-------|
| W1  | Water Gate   | 50 × 10 × 6 | -20   | 335°   | 9.2%  |
| W2  | Dentist Row  | 42 × 8 × 9  | -30   | 335°   | 7.14% |
| W3  | Laundry Deck | 60 × 9 × 7  | -30   | 245°   | 5.93% |

<!-- /table -->

<!-- table:notes-ward -->

- **W1** frames the lamp over the court.
- **W2** frames the white glass front of the surgery. Overhead structures
  include slab bridge with homes at 14 m, slab bridge at 30 m.
- **W3** frames the three red trunks.
- **Drop · W1 → W-y** — off the balcony over the red pot, 10 m, by umbrella.
- **Drop · W-c → W2** — into the row, 10 m.
- At W1 (47, -20, 46), look for the stairs one came down.
- At W1 (46.5, -20, 13), look for the red pot of the court.
- At W3 (-15.5, -30, -10.25), look for the dry channel and the Trunk bridge.
- At W3 (-18, -30, -14.5), look for the gate of the Vein.

<!-- /table -->

<!-- table:rooms-ward -->

| ID        | Room              | Kind  | Size m  | Floor | Ways |
|-----------|-------------------|-------|---------|-------|------|
| W-hall    | The Surgery       | hall  | 28 × 28 | -30   | 4    |
| W-y       | Noodle Court      | yard  | 22 × 22 | -30   | 0    |
| W-a       | Cut Flats         | camp  | 18 × 16 | -30   | 3    |
| W-b       | Shared Kitchen    | camp  | 18 × 16 | -30   | 3    |
| W-c       | Over the Row      | camp  | 16 × 20 | -20   | 3    |
| W-e       | Coffin Homes      | elite | 16 × 16 | -20   | 1    |
| W-archive | Flood Archive     | yard  | 18 × 16 | -30   | 0    |
| W-records | Submerged records | yard  | 18 × 16 | -38   | 0    |

<!-- /table -->

<!-- table:anchors-ward -->

| ID            | Use      | Floor     | x, y, z            |
|---------------|----------|-----------|--------------------|
| flood-archive | dungeon  | W-archive | 18, -30, -71       |
| crank         | puzzle   | W-records | 9, -38, -68        |
| clinic        | story    | W-hall    | 41.64, -30, -57.84 |
| red-mask      | boss     | W-hall    | 42, -30, -70       |
| battery       | activity | W-y       | 44, -30, 5         |
| ward-board    | board    | W1        | 54, -20, 40        |
| ward-shop     | shop     | W-y       | 37, -30, 0         |
| ward-rare-1   | rare     | w9        | 57, -20, -10       |
| ward-rare-2   | rare     | W3        | -20, -30, -17      |
| ward-den-1    | den      | W-a       | 9, -30, -36        |
| ward-den-2    | den      | W-b       | -23, -30, -36      |
| ward-den-3    | den      | W-c       | 64, -20, -30       |
| ward-elite    | elite    | W-e       | 78, -20, 2         |

<!-- /table -->

### Dragon Vein · levels 5–6

The final reach opens onto Gauge Yard. Its floor sits below the first street
by 60 m, reached by successive descents.

![Dragon Vein by level](../../v2/stack/8-vein.png)

<!-- table:legs-vein -->

| Leg | Name         | L × W × H m   | Floor   | Facing | Lit   |
|-----|--------------|---------------|---------|--------|-------|
| V1  | Pipe Gate    | 40 × 9 × 7    | -30…-44 | 245°   | 4.17% |
| V2  | Warm Row     | 39 × 9 × 7    | -44     | 155°   | 4.27% |
| V3  | Valve Floor  | 52 × 12 × 8.5 | -44     | 65°    | 4.49% |
| V4  | The Red Main | 56 × 6 × 12   | -35     | 65°    | 5.95% |
| V5  | Gauge Yard   | 66 × 22 × 18  | -60     | 65°    | 3.44% |

<!-- /table -->

<!-- table:notes-vein -->

- **V1** frames the red gate between two trunks.
- **V2** frames the first red wheel.
- **V3** frames the bend, and the light in it.
- **V4** frames the burst joint, steaming.
- **V5** frames the great gauge on the cracked wall.
- **Drop · V4 → V5** — off the red main into the yard, 25 m, by umbrella.
- **Steam · V5 → V4** — back up on the burst joint’s steam, 25 m, by umbrella.
- At V1 (-36, -34.9, -11), look for the Laundry bridge, where one was.
- At V3 (-30, -44, 10), look for the Valve floor’s way out — the bend.
- At V4 (30, -35, 53), look for the Main’s head and the works it came from.
- At V5 (20, -60, 48), look for the burst joint, and the steam up to it.

<!-- /table -->

<!-- table:rooms-vein -->

| ID     | Room         | Kind  | Size m  | Floor | Ways |
|--------|--------------|-------|---------|-------|------|
| V-hall | Pipe Works   | hall  | 28 × 28 | -44   | 2    |
| V-a    | Condensers   | camp  | 18 × 18 | -44   | 2    |
| V-b    | Family Ledge | camp  | 16 × 16 | -37   | 2    |
| V-c    | The Sump     | camp  | 16 × 17 | -60   | 2    |
| V-e    | Boiler Room  | elite | 18 × 18 | -60   | 1    |

<!-- /table -->

<!-- table:anchors-vein -->

| ID          | Use      | Floor  | x, y, z          |
|-------------|----------|--------|------------------|
| hawk        | boss     | V-hall | -30, -44, 34     |
| joint       | story    | V4     | 42, -35, 53      |
| ma          | story    | V5     | 46, -60, 48      |
| return-line | activity | V3     | -46.8, -44, 16.5 |
| vein-board  | board    | V2     | -70, -44, 16     |
| vein-shop   | shop     | V3     | -13, -44, 18     |
| vein-rare-1 | rare     | V-c    | 75, -60, 48      |
| vein-rare-2 | rare     | V-a    | -69, -44, 48     |
| vein-rare-3 | rare     | V4     | 42, -35, 52      |
| vein-den-1  | den      | V-a    | -63, -44, 43     |
| vein-den-2  | den      | V-b    | -42, -37, -31    |
| vein-den-3  | den      | V-c    | 70, -60, 52.5    |
| vein-elite  | elite    | V-e    | 19, -60, 79      |

<!-- /table -->

## 5. Route estimates

A run averages 5.2 m/s in this estimate. The route lengths follow the plan,
including scripted shortcuts. Fight and conversation durations come from the
mission budgets. These figures omit player decisions, optional activities and
time waiting for a ride. Use a timed playthrough to assess actual duration.

<!-- table:walk -->

| Mission              | Route m | Run s | Fight s | Talk s | Total min |
|----------------------|---------|-------|---------|--------|-----------|
| Dead Drop            | 279     | 54    | 150     | 100    | 5.06      |
| Price on Your Arm    | 231     | 44    | 250     | 75     | 6.16      |
| Red Pole             | 165     | 32    | 230     | 70     | 5.53      |
| Eighteen Floors Down | 223     | 43    | 210     | 45     | 4.96      |
| The Surgeon          | 164     | 31    | 200     | 90     | 5.36      |
| Hawk                 | 323     | 62    | 275     | 45     | 6.37      |
| The Engineer         | 12      | 2     | 150     | 110    | 4.37      |
| Forty Thousand       | 939     | 180   | 210     | 60     | 7.51      |

- **Dead Drop** passes through S1 → S2 → s3 → S-hall → s6 → s7 → s19 → S5 → S-k
  → s8 → S-e → S-y.
- **Price on Your Arm** passes through S-y → S4 → T1 → T2 → t3 → T-hall → t3 →
  T2 → T3 → T4.
- **Red Pole** passes through k1 → K1 → K2 → K3 → k3 → k4 → K-hall.
- **Eighteen Floors Down** passes through K-hall → k4 → K-a → k10 → E3 → E-hall
  → E3 → E4 → E5.
- **The Surgeon** passes through E5 → W1 → w2 → W-y → W2 → W-hall.
- **Hawk** passes through W-hall → W2 → W3 → V1 → V2 → V3 → V-hall → v3 → V4.
- **The Engineer** passes through V4 → V5.
- **Forty Thousand** passes through V5 → v7 → V3 → V2 → V1 → W3 → W-y → w2 → W1
  → E5 → E4 → E3 → E2 → E1 → K5 → K1 → K2 → K3 → k2 → S-a → s10 → S2 → S4 → T1 →
  T2 → T3 → T4.

<!-- /table -->

### Four railway stops

The service runs through Station, Square, Market and Steps, reversing at the
ends. The table uses the plan polyline and a conservative acceleration and
braking allowance at 20 m/s and 2.5 m/s². Dwell time is separate. The game
rounds bends and drives both the car positions and the door leaves.

<!-- table:train -->

| From                  | To                 | Plan m | Bound s |
|-----------------------|--------------------|--------|---------|
| Through-Tower Station | Dragon Gate Square | 78.81  | 11.94   |
| Dragon Gate Square    | West Market        | 92.9   | 12.64   |
| West Market           | Eighteen Steps     | 70.31  | 11.52   |

<!-- /table -->

### Local activities

A loop visits three camps and allows 40 seconds for each encounter. The elite
distance starts at the first camp.

<!-- table:laps -->

| District              | Camp loop m | Loop s | Camp to elite m |
|-----------------------|-------------|--------|-----------------|
| Dragon Gate Square    | 255         | 169.04 | 127.5           |
| Through-Tower Station | 309         | 179.42 | 56.5            |
| West Market           | 393.5       | 195.67 | 112             |
| Eighteen Steps        | 243         | 166.73 | 111.5           |
| Taiping Ward          | 262         | 170.38 | 111             |
| Dragon Vein           | 478.5       | 212.02 | 141.5           |

<!-- /table -->

All durations below are minutes. Side is one pass through local activities,
Board is a set of four contracts, and Repeat session adds further camp laps,
elites, events and time in town. Repeated activity contributes no extra unique
story time.

<!-- table:play -->

| District              | Story | Side  | Board | Repeat session |
|-----------------------|-------|-------|-------|----------------|
| Dragon Gate Square    | 5.06  | 9.67  | 11.33 | 61.19          |
| Through-Tower Station | 6.16  | 8.91  | 10.56 | 61.11          |
| West Market           | 5.53  | 9.84  | 11.89 | 64.9           |
| Eighteen Steps        | 4.96  | 8.95  | 10.42 | 59.08          |
| Taiping Ward          | 5.36  | 8.96  | 10.47 | 59.89          |
| Dragon Vein           | 10.74 | 10.42 | 12.8  | 73.52          |

<!-- /table -->

## 6. Geometry at the opening

Intervals are in ascending x and z. A slope gives the axis along which the
floor changes from its first height to the second. Split rectangles share the
same piece ID. H is the reserved height above the floor.

### Square

<!-- table:boxes-square -->

| ID       | x           | z                       | Slope | y     | H   |
|----------|-------------|-------------------------|-------|-------|-----|
| S1       | -112…-52    | -33…-24                 | —     | 0     | 5.5 |
| S2       | -52…-2      | -42…-10                 | —     | 0     | 10  |
| S3       | -50…-2      | -48…-42                 | —     | 5     | 4.3 |
| S4       | -2…42       | -20…-10                 | —     | 0     | 8   |
| S5       | -8…44       | -62…-54                 | —     | 12    | 30  |
| S-hall   | -42…-10     | -72…-48                 | —     | 0     | 10  |
| S-a      | -40…-14     | -30…-10                 | —     | -8    | 6.5 |
| S-b      | -92…-74     | -56…-38                 | —     | 0     | 26  |
| S-c      | -90…-72     | -38…-22                 | —     | 14    | 20  |
| S-e      | 42…60       | -26…-8                  | —     | 0     | 8   |
| S-y      | 14…34       | -38…-20                 | —     | 0     | 8   |
| S-k      | 44…62       | -66…-50                 | —     | 12    | 30  |
| S-temple | -2…10       | -39…-20                 | —     | 6     | 14  |
| S-tea    | -74…-62     | -41…-37                 | —     | 0     | 3.9 |
| S-switch | -57…-40     | -46…-24                 | —     | -8    | 7   |
| S-relay  | -78…-57     | -37…-24                 | —     | -8    | 7   |
| s1       | -20…-10     | -42…-38                 | x     | 0…5   | 4.8 |
| s2       | -10…-6      | -42…-38                 | —     | 5     | 4   |
| s3       | -29…-23     | -48…-42                 | —     | 0     | 4   |
| s4       | -86…-80     | -38…-33                 | —     | 0     | 4   |
| s5       | -74…-42     | -54…-50                 | —     | 0     | 4   |
| s6       | -10…3       | -66…-54                 | —     | 0     | 4.5 |
| s7       | 3…14        | -66…-62.599999999999994 | x     | 0…6   | 4   |
| s18      | 14…18       | -70…-62.6               | —     | 6     | 4.5 |
| s19      | 3…14        | -69.6…-66.4             | x     | 12…6  | 4.5 |
| s20      | -1…3        | -70…-62                 | —     | 12    | 20  |
| s8       | 51.5…56.5   | -50…-26                 | z     | 12…0  | 4.5 |
| s10      | -48…-33     | -10…-6                  | x     | 0…-8  | 5   |
| s12      | -52…-48     | -10…-6                  | —     | 0     | 4   |
| s13      | -46…-18     | -20.6…-15.7             | —     | 11    | 5   |
| s14      | -66…-46     | -20…-16                 | x     | 0…11  | 4   |
| s15      | -70…-66     | -24…-16                 | —     | 0     | 4   |
| s16      | -33…-29     | -10…-6                  | —     | -8    | 4   |
| s21      | -105…-92    | -53…-49                 | x     | 7…0   | 4   |
| s22      | -109…-105   | -53…-42                 | —     | 7     | 4   |
| s23      | -105…-92    | -46…-42                 | x     | 7…14  | 4   |
| s24      | -92…-86     | -46…-38                 | —     | 14    | 4   |
| s25      | -74…-57     | -45…-41                 | x     | 0…-8  | 4   |
| s26      | -2…5        | -48…-42                 | —     | 5     | 4   |
| s27      | 1…5         | -42…-39                 | z     | 5…6   | 4   |
| s28      | -18.5…-15.5 | -58…-48                 | z     | 0…5   | 4   |
| r1       | -72…-8      | -62…-54                 | —     | 12    | 30  |
| r2       | -72…-68     | -54…-38                 | z     | 12…14 | 30  |
| r3       | -72…-60     | -38…-28                 | —     | 14    | 30  |
| r8a      | 62…66       | -56…-50                 | —     | 12    | 30  |

<!-- /table -->

### Station

<!-- table:boxes-station -->

| ID     | x           | z         | Slope | y     | H   |
|--------|-------------|-----------|-------|-------|-----|
| T1     | 8…18        | -10…19    | —     | 0     | 8   |
| T1     | 8…18        | 19…30     | z     | 0…5   | 8   |
| T1     | 8…18        | 30…34     | —     | 5     | 8   |
| T2     | 8…56        | 34…44     | —     | 5     | 5   |
| T3     | 50…56       | 32…34     | —     | 5     | 4.4 |
| T3     | 50…56       | 20…32     | z     | 11…5  | 4.4 |
| T4     | 18…60       | 7…16.8    | —     | 11    | 5   |
| T-hall | 62…92       | 26…54     | —     | 5     | 30  |
| T-a    | 62…80       | 60…78     | —     | 5     | 8   |
| T-b    | 64…82       | 10…26     | —     | 16    | 20  |
| T-c    | 22…40       | -8…10     | —     | -7    | 6   |
| T-e    | 98…114      | 30…48     | —     | 5     | 8   |
| t1     | 50…56       | 16.8…20   | —     | 11    | 4   |
| t3     | 56…62       | 35…43     | —     | 5     | 4.6 |
| t5     | 66…72       | 54…60     | —     | 5     | 4   |
| t4     | 82…86       | 54…70     | —     | 5     | 4   |
| t2     | 80…82       | 64…70     | —     | 5     | 4   |
| t8     | 60…64       | 8…14      | —     | 11    | 4   |
| t6     | 60…64       | 14…24     | z     | 11…16 | 4   |
| t7     | 60…64       | 24…26     | —     | 16    | 4   |
| t9     | 18…22       | 1…14      | z     | -7…0  | 4   |
| t11    | 18…22       | -4…1      | —     | -7    | 4   |
| t12    | 44…48       | -8…5      | z     | 0…-7  | 4   |
| t14    | 40…48       | 5…9       | —     | -7    | 4   |
| t15    | 92…98       | 34…40     | —     | 5     | 4   |
| t17    | 30…37       | 16.8…22   | —     | 11    | 3.5 |
| t16    | 64…76       | 26.5…29.5 | x     | 5…11  | 4   |
| t18    | 40…60       | 16…20     | —     | 16    | 6   |
| t19    | 56…60       | 20…26     | —     | 16    | 4   |
| t23    | 56.25…59.75 | 16.8…22   | —     | 11    | 4   |
| t23    | 56.25…59.75 | 22…33     | z     | 11…5  | 4   |
| t23    | 56.25…59.75 | 33…35     | —     | 5     | 4   |
| t22    | 18…22       | 26…34     | —     | 5     | 4   |
| t20    | 22…34       | 26…29     | x     | 5…11  | 4   |
| t21    | 34…38       | 22…29     | —     | 11    | 4   |
| r6     | 18…34       | 29…33     | x     | 14…5  | 5   |
| r7     | 34…38       | 29…34     | —     | 5     | 4   |
| r8     | 62…66       | -50…10    | z     | 12…16 | 30  |

<!-- /table -->

## 7. Rendering estimates

The following is the original planning model in thousands of triangles,
including people, the street, its neighbour, distant surfaces and reflections.
Check an actual camera in the game for frame cost. Geometry estimates alone
cannot establish mobile performance.

<!-- table:purse -->

| Leg | People | Street | Next | Far | Mirror | All |
|-----|--------|--------|------|-----|--------|-----|
| S1  | 200    | 96     | 183  | 25  | 50     | 554 |
| S2  | 200    | 183    | 77   | 205 | 50     | 715 |
| S3  | 200    | 79     | 183  | 85  | 50     | 597 |
| S4  | 200    | 77     | 157  | 205 | 50     | 689 |
| S5  | 200    | 184    | 79   | 85  | 50     | 598 |
| T1  | 200    | 157    | 79   | 205 | 50     | 691 |
| T2  | 200    | 79     | 32   | 145 | 50     | 506 |
| T3  | 200    | 32     | 71   | 25  | 50     | 377 |
| T4  | 200    | 71     | 77   | 85  | 50     | 482 |
| K1  | 200    | 64     | 65   | 85  | 50     | 464 |
| K2  | 200    | 65     | 88   | 145 | 50     | 548 |
| K3  | 200    | 88     | 68   | 145 | 50     | 551 |
| K4  | 200    | 68     | 88   | 25  | 50     | 431 |
| K5  | 200    | 85     | 114  | 25  | 50     | 474 |
| E1  | 200    | 114    | 150  | 145 | 50     | 659 |
| E2  | 200    | 150    | 54   | 85  | 50     | 539 |
| E3  | 200    | 54     | 150  | 145 | 50     | 599 |
| E4  | 200    | 150    | 41   | 85  | 50     | 526 |
| E5  | 200    | 41     | 82   | 145 | 50     | 518 |
| W1  | 200    | 82     | 80   | 145 | 50     | 557 |
| W2  | 200    | 80     | 96   | 25  | 50     | 451 |
| W3  | 200    | 96     | 68   | 145 | 50     | 559 |
| V1  | 200    | 68     | 67   | 145 | 50     | 530 |
| V2  | 200    | 67     | 87   | 25  | 50     | 428 |
| V3  | 200    | 87     | 152  | 145 | 50     | 634 |
| V4  | 200    | 107    | 152  | 145 | 50     | 654 |
| V5  | 200    | 152    | 107  | 145 | 50     | 654 |

<!-- /table -->

## 8. Camera placements

<!-- table:shotsum -->

23 of the 60 art references carry a redraw note in the source. The flag records
a change of composition. Visual approval requires a game capture.

<!-- /table -->

All positions are local x, floor height and z. Read the bearing clockwise from
compass north. The full targets and requested changes are recorded beside each
camera in the authored geometry.

<!-- table:shots -->

**dragon-gate-square**

| Painting            | Stand | x, y, z        | Facing  | Redraw |
|---------------------|-------|----------------|---------|--------|
| 01-covered-road     | S1    | -104, 0, -27.5 | 64.15°  | —      |
| 02-the-square       | S2    | -46, 0, -24    | 59.92°  | yes    |
| 03-temple-court     | S4    | 4, 0, -14.5    | 64.23°  | yes    |
| 04-teahouse-gallery | S3    | -44, 5, -45    | 65°     | —      |
| 05-the-rim          | S2    | -20, 0, -13    | 178.96° | yes    |
| 06-lift-hall        | S-e   | 48, 0, -17     | 65°     | yes    |
| 07-underdeck        | S-a   | -34, -8, -20   | 65°     | yes    |
| 08-stair-to-roofs   | S-e   | 54, 0, -19     | 335°    | yes    |
| 09-kite-ledge       | S5    | -2, 12, -58    | 65°     | yes    |
| 10-quiet-hour       | S2    | -10, 0, -30    | 238.48° | —      |

**through-tower-station**

| Painting             | Stand  | x, y, z        | Facing  | Redraw |
|----------------------|--------|----------------|---------|--------|
| 01-platform          | T4     | 54, 11, 13     | 248.01° | —      |
| 02-train-arrives     | T4     | 40, 11, 14     | 266.8°  | —      |
| 03-concourse         | T2     | 14, 5, 39      | 62.14°  | yes    |
| 04-inner-balconies   | T-b    | 73, 16, 21     | 151.99° | yes    |
| 05-tower-yard        | T-hall | 68, 5, 40      | 65°     | —      |
| 06-track-edge        | s13    | -40, 11, -17.5 | 73.97°  | yes    |
| 07-hole-from-below   | T1     | 13, 0, -6      | 155°    | —      |
| 08-on-the-train-roof | rail   | 10, 14.2, 3    | 270.35° | —      |
| 09-conductors-office | t17    | 32.8, 11, 18.5 | 281.87° | —      |
| 10-roof-stair        | T3     | 53, 5, 33.5    | 335°    | —      |

**west-market**

| Painting               | Stand | x, y, z        | Facing  | Redraw |
|------------------------|-------|----------------|---------|--------|
| 01-gate-hall           | K1    | -92, 5, 14     | 64.37°  | —      |
| 02-the-ramp            | K2    | -54, 4.3, 13   | 65°     | yes    |
| 03-food-deck           | K3    | -15, -2, 14    | 155°    | —      |
| 04-open-middle         | K3    | -13, -2, 22    | 28.13°  | —      |
| 05-lantern-loft        | K-c   | -50, 14, 31    | 65°     | —      |
| 06-chop-shop           | K-b   | -76, -4, -5    | 245°    | —      |
| 07-goldfish-steps      | K4    | -22, -1.6, 56  | 246.43° | yes    |
| 08-cloth-way           | K5    | -88, 4.4, 26   | 155°    | yes    |
| 09-delivery-chase      | k3    | -26, -3.71, 47 | 245°    | yes    |
| 10-from-the-train-stop | k1    | -96, 5, 12     | 68.18°  | yes    |

**eighteen-steps**

| Painting            | Stand  | x, y, z         | Facing  | Redraw |
|---------------------|--------|-----------------|---------|--------|
| 01-head-of-stairs   | E1     | -90, 0, 81      | 61.19°  | —      |
| 02-barbers-landing  | E2     | -44, -4.5, 80   | 61.99°  | —      |
| 03-bridge-house     | E2     | -44, -4.5, 78   | 67.86°  | —      |
| 04-long-landing     | E3     | -20, -10, 70    | 62.51°  | —      |
| 05-rain-river       | E4     | 8, -11.1, 69    | 65°     | —      |
| 06-goods-funicular  | E-b    | 26, -14.5, 90   | 281.03° | —      |
| 07-herbalists-court | E-hall | -8, -10, 94     | 155°    | —      |
| 08-look-back-up     | E5     | 48, -20, 69     | 245°    | —      |
| 09-over-the-stair   | e2     | -36, -1.4, 85.5 | 263.97° | —      |
| 10-the-foot         | E5     | 48, -20, 72     | 347.53° | —      |

**taiping-ward**

| Painting            | Stand  | x, y, z        | Facing  | Redraw |
|---------------------|--------|----------------|---------|--------|
| 01-water-gate       | W1     | 50, -20, 58    | 335°    | yes    |
| 02-dentist-row      | W2     | 42, -30, -12   | 335°    | —      |
| 03-noodle-court     | W-y    | 30, -30, 5     | 26.84°  | —      |
| 04-court-from-above | W1     | 46.5, -20, 13  | 301.82° | —      |
| 05-cut-flats        | W-a    | 12, -30, -36   | 245°    | —      |
| 06-laundry-deck     | W3     | 32, -30, -14.5 | 245°    | —      |
| 07-light-shaft-down | a8b    | -20, -30, -2.2 | 155°    | yes    |
| 08-light-shaft-up   | W-y    | 34, -30, -2    | 128.43° | —      |
| 09-blackout         | W-hall | 42, -30, -59   | 335°    | —      |
| 10-edge-to-the-vein | W3     | -12, -30, -14  | 247.39° | yes    |

**dragon-vein**

| Painting            | Stand  | x, y, z           | Facing | Redraw |
|---------------------|--------|-------------------|--------|--------|
| 01-pipe-gate        | V1     | -26, -31.4, -14.5 | 245°   | yes    |
| 02-trunk-shaft-up   | a6     | -45, -40, -1      | 65°    | yes    |
| 03-trunk-shaft-down | a6b    | -37, -40, -4.4    | 155°   | yes    |
| 04-warm-row         | V2     | -66.5, -44, -14   | 155°   | yes    |
| 05-valve-floor      | V3     | -56, -44, 14      | 67.12° | —      |
| 06-on-the-pipe      | V4     | -4, -35, 53       | 65°    | —      |
| 07-repair-shop      | V-a    | -60, -44, 43      | 245°   | —      |
| 08-gauge-yard       | V5     | -4, -60, 53       | 64.03° | —      |
| 09-rats-climbing    | V4     | 34, -35, 55.8     | 155°   | yes    |
| 10-neon-hawk        | V-hall | -36, -44, 28      | 110°   | —      |

<!-- /table -->

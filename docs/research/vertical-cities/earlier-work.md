# Earlier work on this city: what exists, what to keep, what failed

> **State:** research, 2026-12-21. It collects every earlier design, drawing,
> measurement and rejected city that the other studies in this folder do not
> cover. It decides nothing.

**How facts are marked**

- **[file]** an earlier document of this project says it. Not re-measured.
- **[measured]** an earlier pass measured it in the built game or a model.
- **[sourced]** an outside source says it, with a link.
- **[derived]** worked out here from the numbers shown.
- **[judgement]** an opinion, here or in the earlier document.

Heights are metres from the floor of the cube, 0 to 500. The four roads
arrive at 250. North is uphill in the hill drawing.

## 1. The short answer

1. **Five cities have been turned down,** after one prototype that was never
   finished. The four that were built failed for one reason: nobody started
   from the ground. The fifth, a hill, was only drawn. It looked real and was
   far too tame.
2. **The hill's rules for what stands on what are the best earlier work.**
   Keep them and add height. They are in section 4.
3. **The best content is the list of 24 districts.** Each has one vertical
   machine and one landmark. But seven of the 24 hang on a full-height shaft
   that has since been banned, so their links must be redrawn (section 5).
4. **Nobody has ever worked out a load.** Every earlier "support" check asked
   only whether pieces touch. No document gives a weight, a beam size, a pile
   size or a collapse rule. This is the largest hole (section 9).
5. **The story already runs on structure.** The city is too heavy, an old fort
   holds it up on jacks, and one house sinks 3 m. Collapse is the plot, so the
   structure should be designed for it from the start.
6. **Twenty-four districts need only about one footprint of floor.** At the
   earlier average of 10,400 m² each, that is 249,000 m², against 250,000 m²
   for one 500 x 500 m level [derived, section 7]. The rest of the cube is
   homes, rock and air. Stacking is a choice of where to put that floor.

## 2. What exists and where

### 2.1 Corrections to what was believed lost

- `CITY-LESSONS.md` was never deleted. It is
  [in docs/v2](../../v2/CITY-LESSONS.md).
- `CITY-PLAN.md` moved to the
  [archive](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/CITY-PLAN.md).
- `CITY-MEGABUILD.md` is a stub. The text is the
  [megabuild plan](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md).
- The [cloud city post](../../reference/posts/2127102138211876910-cloud-city.md)
  is on disk. It is notes on one full-screen shader: a cloud sea, a marble
  bridge, a palace. It teaches haze and cloud, and nothing about building.

### 2.2 On disk in this repo

**What governs now**

- [The current plan](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-21-opus-v2-for-real-PLAN.md).
  Its top section overrides everything older, including the rest of itself.
- [The zone brief](../../ZONE-DESCRIPTION.md),
  [the glossary](../../GLOSSARY.md),
  [one mass, not nine slabs](../../adr/0001-one-mass-not-nine-slabs.md) and
  [realistic, not ink](../../adr/0002-realistic-look-not-ink.md).

**City designs**

- [The hill](../v2-for-real/city-design.md): section, streets, building kit,
  bans, six chambers under the city. Its
  [picture sheet](../v2-for-real/look-1.jpg) and
  [scripts](../v2-for-real/sketch/).
- [The 24 districts](../../v2/DISTRICTS.md): people, machines, nine small
  wells and a table of links between every pair of height bands.
- [The rules for a good district](../../v2/CITY-DESIGN.md).
- [The walled-city look](../../v2/SQUARE-ONE.md): density, light, the reset.
- [The master plan](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/MASTER-PLAN.md): 31 districts.
- [The sunny city](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/CITY-PLAN.md) and
  [its data](../../v2/city-plan.json).
- [The stack plan](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-opus-stack-PLAN.md),
  [its drawings](../../v2/stack/) and
  [the later support pass](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-21-codex-city-structure-PLAN.md).
- [The first V2 plan and log](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/V2-PLAN.md): the
  movement numbers.

**Lessons and measurements**

- [Why the generated maze failed](../../v2/CITY-LESSONS.md).
- [Audit of all four built cities](../../../project/AUDIT-2026-12-21-SESSIONS.md).
- [Engine report](../v2-for-real/engine.md): the air under today's streets.
- [Review of the first version](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v1/REVIEW-R1.md) and
  [of the sunny city](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/reviews/r1-first-slice.md).
- [Recovery ledger](../../v2/astra/RECOVERY.md): the 764 faults in the first
  canyon draft, by kind.
- [Visual research](../../v2/astra/VISUAL-RESEARCH.md): what to take from each
  of the twelve games in this folder.

**Story that shapes the structure**

- [What the Fort Holds](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/STORY-PITCHES.md), pitch 3.
- [Three newer stories](../v2-for-real/story-pitches.md), one not yet chosen.
- [How another game drops a district](../story/ff7-remake.md).

**Pictures and props**

- [Sixty daytime paintings](../../mockups/day/), ten for each of six
  districts, seven of the upper city, and
  [their prompts](../../mockups/day/prompts/), which describe each place in
  plain words with sizes.
- [Four night originals](../../mockups/) and
  [grey views with fixes](../../mockups/slice/massing/).
- [A list of 1,535 props](../../v2/astra/FOUNDRY-TARGETS.csv), sorted by
  district. It covers all 31 names. 1,429 are not reviewed.

**Building method**

- [Procedural authoring](../../reference/procedural-authoring.md): facade
  grammar, road growth, and why generated cities look cheap.
- [Blade Runner street notes](../../reference/posts/2127692460398727294-blade-runner-street.md):
  one dense street, many small lamps, wet litter on the ground.

### 2.3 Only in git history

Read with `git show <commit>:<path>`.

| Commit   | Path                       | What it holds            |
|----------|----------------------------|--------------------------|
| c25a35ed | ZONE-DESCRIPTION.md        | First brief, nine slabs  |
| ace62765 | docs/v2/CITY-DESIGN.md     | First nine design rules  |
| ff19735f | docs/v2/DISTRICTS.md       | First 24, with a gorge   |
| 0bd357e8 | docs/board/city.mjs        | Ten whole-city shapes    |
| fdf606d8 | docs/v2/NIGHT-RUN.md       | Overnight build of maze  |
| 368a9556 | docs/v2/STACK-PLAN.md      | Six places on one well   |
| 615cd49b | tools/mockup/brief.txt     | First picture brief      |
| dfe2d970~1 | v2/src/city/strata/      | The maze generator       |

### 2.4 Older repos, which may be private

- **An earlier single-player prototype** has a plan
  (`docs/plans/NINE-DRAGON-STACK.md`), three technique papers
  (`docs/design/nine-dragon-stack/`), nine concept pictures
  (`art/nine-dragon-stack/round-1-concept/`) and a playable fragment
  (`src/shards/nine-dragon-stack/`).
- **A port of that fragment** adds layout data (`src/data/layoutPlan.json`).
  Its product and design notes say nothing more about the city.
- **An older copy of the zone brief** matches the first brief above.

Only design ideas are carried over here.

## 3. The cities already turned down

| # | City                    | Why it failed                       |
|---|-------------------------|-------------------------------------|
| 0 | Prototype, nine strata  | Never finished. Drawn as slabs      |
| 1 | Nine slabs, round hole  | Flat decks and an empty middle      |
| 2 | Generated maze          | Rules made streets. No one designed |
| 3 | Sunny city              | Light won by removing the buildings |
| 4 | Solid block, carved     | Towers and streets left in the air  |
| 5 | Hill, first drawing     | Real, but far too tame              |

### City 0, the prototype

A 500 m cube of nine strata: a flooded sump, a market in old air-raid
shelters, a rail cut, an old street, stepped terraces, a lantern square, a
cable deck, an aerial forest and a roof garden. About 12 floors of homes sat
between strata, about 120 in all. One well 40 m wide ran the full 500 m
[file]. Its section picture shows the fault that came back later: nine flat
floors, each with a painted sky above it.

It left three good ideas.

- **The ground test.** From standing height on any street, in any direction,
  at least 70% of the lower half of the picture must be floor, walls or street
  furniture. The true drop shows only within 15 m of an edge made for it
  [file].
- **A street never ends at a rail over nothing.** It ends at a wall, a turn, a
  door or a stair.
- **Fog in bands.** Even mist turned the well into a white slab. Thin layers
  that stay clear near the eye read as depth [file].

### City 1, nine slabs

Nine 500 m floors, 54 m apart, round a 40 m hole [file]. The review found the
drama was all in the wells. A street on any level read as a wide plaza ringed
by boxes from one shared kit.

**Lesson:** 54 m between floors is more than three pulls of a 15 m hook. Small
steps between levels beat a few huge ones.

### City 2, the generated maze

| Measured in the maze                       | Value       |
|--------------------------------------------|-------------|
| Street you can see ahead, on average       | 25 m        |
| To the next district                       | 200 m       |
| Turns on the way, average and worst        | 4.4 and 15  |
| Junctions on the way                       | 3.2         |
| A junction every                           | 88 m        |
| A climb every                              | 73 m        |
| Streets 4 m wide or less                   | half        |
| Streets 8 m wide or more                   | 14 of 322   |

All [measured] in [the lessons file](../../v2/CITY-LESSONS.md). Hand-drawn
streets then scored almost the same: 4.5 turns and 28 m of view.

**Lesson:** drawing by hand is not the cure. The cure is a street you can see
down, that ends at something you recognise. The tests asked "can you get
out?" and never "do you know where you are?".

### City 3, the sunny city

Three districts on one level at 262 m, roads 8 m or wider, wide terraces. The
target was 40% of open ground in the sun. It hit the light target by lowering,
thinning and spacing the buildings. The result was a clean old town.

**Lesson:** keep every wall at full height. Let light in through slots,
cracks, bounce and lamps.

### City 4, the carved block

It began as solid mass, 77.6% full, and cut 353 floors out of it [measured].

| Air under a street              | Share of 46,051 m² |
|---------------------------------|--------------------|
| None, it rests on something     | 4.9%               |
| Under 3 m                       | 5.7%               |
| 3 to 6 m                        | 42.3%              |
| 6 to 12 m                       | 14.5%              |
| 12 to 25 m                      | 21.7%              |
| Over 25 m                       | 10.8%              |

[Measured] in [the engine report](../v2-for-real/engine.md). So 89% of the
street had 3 m of air or more under it.

Two small rules made this:

- **Carving cleared 2 m under each floor as well as 7 m above it.** Every
  floor lost its own support, and a thin ceiling hid the cut.
- **The support rule could repeat.** A 5 m block could rest on a neighbour one
  block to the side. The next storey could do it again. Of 762,600 blocks,
  23,269 were carried 10 m or more sideways and 6,110 were carried 25 m or
  more. The longest path was 100 m [measured].

The layout checker reported no faults over 8,454 sampled drops. Towers hanging
in the air were seen in the next playtest. A repair pass then added supports
until the whole block was one connected piece, down from 12. Large blocks still
stepped out over empty air [file].

**Lessons**

- Connected is not the same as held up.
- A test that repeats the builder's rule cannot find the builder's mistake.
- The section drawing already showed it: floors as thin lines with nothing
  between them, and blocks of homes floating above. Read the section first.

### City 5, the first hill

It stood on ground, had walls with doors on its streets, and far rows of
homes. Those are the parts to keep. It was too tame because it banned streets
above streets, and cut floor-over-floor from 48% to 23% [measured]. It used
only a band of about 190 to 274 m for its six districts, in a 500 m cube.

### Lessons about working

- **Look early.** 361 changes landed before one city was looked at, and 507
  before another.
- **Do not over-apply a short remark.** A request for light removed the
  buildings. A request for density had become night everywhere.
- **Put every ban in every brief.** The central hole came back when one brief
  left it out.
- **Do not paint or generate the whole city.** Ten whole-city paintings could
  not be built from. Paintings of one place could.
- **Say what was merged or dropped.** Six districts once vanished and only the
  new total was reported.
- **The small places worked every time.** The view across the city failed
  every time. Judge the far view first.

## 4. Ideas worth using: how it stands

### 4.1 The ground

Rock fills the north and climbs in shelves. A gorge crosses the south. People
roofed the gorge, built on the roof, and roofed it again, until the street
stood on **115 to 155 m of made ground** over a riverbed and an old fort
[file]. A cliff of homes closes the far side.

**Rock holds and made ground sinks.** You can see which you are on:

- **Rock:** raw stone, old stone walls, doors that shut. Dear to live on.
- **Made ground:** concrete piles, cracks, packed joints, load limits painted
  on doors. Cheap to live on.

The crack where the two meet runs through the city and moves the plot. This
is the best structural idea in the earlier work [judgement].

### 4.2 The building kit

| Piece          | Under it              | Limit                     |
|----------------|-----------------------|---------------------------|
| Street         | Rock or fill          | Retaining wall 24 m high  |
| Roof street    | One real building     | Building 12 m deep, least |
| Stair street   | Solid hill            | Houses step with it       |
| Covered road   | Ground                | 60 m long, 8 m sky gaps   |
| Stacked hall   | The hall below it     | Each floor has a door     |
| Foot bridge    | Two buildings         | 30 m long, 4 m wide       |
| Bridge house   | A taller house at     | 28 m span                 |
|                | each end              |                           |
| Viaduct        | Posts to the ground   | A post every 16 m         |
| Deep chamber   | Rock floor            | Piles at 18 m, or vaults  |
|                |                       | 24 m apart                |
| Balcony, cage  | Its own wall          | 1.5 m out, in total       |

These sizes are [file, judgement]. No engineer or load sum is behind them.

**Bans worth keeping**

- No stair that starts or ends in the air.
- No fenced hole in a floor.
- No bridge that turns, forks or lands on another bridge.
- No building that steps further out at every storey.
- No block added only to make a check pass.

**The ban to change.** The hill also banned a public street above a public
street. The taller city needs many of those. Replace it with: every street
names the building, vault or rock that carries it, and you can see that thing
from the street below [judgement].

### 4.3 Streets that read as real

| Street          | Length x width | Slope      | Wall height / width |
|-----------------|----------------|------------|---------------------|
| Covered Road    | 58 x 9 m       | flat       | 21 / 9 = 2.3        |
| The Square      | 36 x 20 m      | flat       | 4 / 20 = 0.2        |
| Temple Row      | 65 x 8 m       | flat       | 29 / 8 = 3.6        |
| Eighteen Steps, | 66 x 9 m       | falls 20 m | 36 / 9 = 4.0        |
| upper half      |                |            |                     |
| Middle Lane     | 110 x 6 m      | 12%        | 37 / 6 = 6.2        |
| Dentist Row     | 57 x 8 m       | 4%         | 39 / 8 = 4.9        |
| Laundry Street  | 91 x 8 m       | 27%        | 43 / 8 = 5.3        |
| The Ramp        | 152 x 8 m      | 30%        | 35 / 8 = 4.4        |
| Valve Floor     | 63 x 11 m      | flat       | 58 / 11 = 5.3       |
| Yard Stair      | 41 x 5 m       | falls 16 m | 42 / 5 = 8.5        |
| 8 alleys        | 28 to 132 m    | varies     | not found           |
|                 | x 3.6 m        |            |                     |

[File], from the hill model. A wall three times as high as the street is wide,
or more, reads as a canyon [file, judgement]. The Square scores 0.2,
which is a likely reason the drawing felt open and tame [judgement]. A square
20 m wide needs walls of 60 m to score 3 [derived].

- One street leg is 40 to 70 m, with one landmark at its end.
- The wet floor is 8 to 12 m clear. Clutter stays within 2.5 m of a wall or
  more than 5 m up [file].
- Squares are 12 to 40 m across. Go wide, then narrow, then wide.

### 4.4 What you see

- **Across.** From the Square's rail, a wall of homes stands 32 m away and
  rises 15, 24 and 39 m above you. At 32 m you can see one person in one
  window [file].
- **Down.** The first roofs are 6 to 17 m below. Then a 9 m slot opens, with a
  foot bridge across it and 23 m of air under that [file]. You always look
  down on something that people use.
- **Up.** Homes, a bridge with people on it, a train going into a tower, then
  a ragged strip of sky. In the approved street pictures the sky is about 2%
  of the frame and never more than 7.5% [file].
- **Twice.** Show one place from two heights: see a food counter, climb, then
  see the same counter from above. This proves the height is real
  ([visual research](../../v2/astra/VISUAL-RESEARCH.md)).
- **Trace a column.** From a bridge you should be able to follow a column down
  past two streets.
- **Turn the haze off** to judge the shape. Put it back afterwards.

### 4.5 Light by height

| Height       | Ground in sun | Sky seen  |
|--------------|---------------|-----------|
| 300 to 500 m | 60%           | 50%       |
| 240 to 300 m | 40%           | 30%       |
| 150 to 240 m | some          | always    |
|              |               | some      |
| 0 to 150 m   | under 2%      | under 2%  |

[File]. These targets belonged to the sunny city, and chasing the second row
is what thinned it. Use them to compare bands, not as a pass mark
[judgement]. The sun stands in the south-west, 60 degrees up.

What worked in the pictures: one wall of the gap lit from top to bottom, the
floor half in hard broken sun and half in clear shade, with neon still
showing in the shade.

### 4.6 What makes it look real

- Rooms added to rooms, cages, air conditioners, pipes in bundles, tanks.
- Homes with doors, on the street, with someone in them.
- Detail on the lowest three storeys and on the roofs you look down on. The
  hill's largest risk was a wall of one repeated window [file].
- One floor in five out of line with the rest. The walled city's density came
  from odd additions, not from its grid [file].
- Wear where hands and feet go, stains where water runs, a repair where
  something broke.
- Old painted signs low down, new screens higher up.
- Different kits for different districts. Sharing one kit was a fault in the
  first two cities.

### 4.7 Moving about

- Hook: 15 m from eye to hook. At 14 m across, only 5.4 m of rise is left
  [derived in the visual research].
- One jump rises 2.3 m, a double jump 3.5 m [file]. A sprinting double jump
  clears 15.1 m, so a well must be 18 m wide or more to be a barrier
  [measured].
- Storey 3.5 m, wall bay 3.2 m, head room 1.8 m at least [file].
- Run 6.3 m/s, sprint 9.6 m/s [file].
- No open drop over 25 m, and a way back up in sight of every landing [file].
- Lifts, trains and cable cars are rides that take real time. No teleports.

## 5. Ideas worth using: the 24 districts

Heights are from the [district list](../../v2/DISTRICTS.md). "Stands on" is
new here and is [judgement], because the list never said.

**Heights, 400 to 500 m**

- **Spire Foot, 430 to 500.** A cold glass plaza under the city's one great
  tower. *Stands on:* the rock summit.
- **Cloud Terrace, 400 to 450.** Gardens on stepped tower tops, a garden cable
  railway, a glass teahouse with a 20 m banyan. *Stands on:* its towers, and
  the soil weight must be in the sum.
- **The Balance, 410 to 490.** Company towers, window-washer lifts, bridges
  that pull back. *Stands on:* its own towers, down to rock.

**Roofs, 320 to 400 m**

- **Kite Village, 330 to 385.** Shacks, pigeon lofts, bamboo stairs, hundreds
  of red kites. *Stands on:* the flat roofs of big blocks.
- **Tea Terraces, 320 to 390.** Teahouses on roofs stepped like rice fields.
  In rain they run as waterfalls. *Stands on:* a stepped hillside of houses.
- **Water Tower Village, 330 to 400.** Homes among steel tanks at the top of a
  cable car. *Stands on:* thick tank frames. Water is a very heavy roof load.

**Roads, 250 to 320 m**

- **Dragon Gate Square, 255 to 290.** Temple, stalls, teahouse gallery, and a
  market store between big columns directly underneath. *Stands on:* that
  store, then rock.
- **Through-Tower Station, 255 to 320.** The train bursts out of a lit hole in
  a 30-storey housing tower. Ten storeys of balconies face the tracks inside.
  *Stands on:* a frame that carries the homes over the hole.
- **West Market, 250 to 300.** A night market in a spiral car park: six turns,
  a 12 m ramp, an 18 m open middle, a 15 m turning sign. *Stands on:* its own
  columns.
- **Eighteen Steps, 210 to 300.** A stair street that falls 90 m, up to 14 m
  wide, a shop on each landing, houses built across it, a goods railway beside
  it. *Stands on:* the hillside.

**Maze, 180 to 285 m**

- **Pear Garden, 190 to 245.** The opera quarter, with a gold stage slung over
  a gap. *Stands on:* a canyon wall, with the stage on cables.
- **Taiping Ward, 185 to 240.** The old walled city: a street of dentists 8 m
  wide roofed by homes, a noodle court 30 x 24 m and ten storeys deep, a 12 m
  light shaft. *Stands on:* made ground.
- **Dragon Vein, 180 to 250.** Three red pipes, each 8 m thick, with homes in
  the gaps, a street on top of one pipe, and a gauge 8 m across. *Stands on:*
  pipe saddles and piers.
- **Hanging Wall, 190 to 285.** A scaffold village on a cliff face, across
  from a restaurant slung on four cables. *Stands on:* brackets in rock. It
  must be rock.

**Old Streets, 110 to 185 m**

- **Sparrow Town, 120 to 180.** Stacked mahjong parlours and their noise.
- **Temple Street, 110 to 175.** Temples and food round a warm well hung with
  giant incense coils.
- **Coffin Row, 115 to 180.** Funeral shops, coffin hoists you ride, a
  nine-storey paper pagoda.
- **Black Lotus, 130 to 185.** Implant clinics cut into a narrow slot, with a
  glass-floored theatre over the drop.

*All four stand on* vaults and piles in made ground, or on ledges in rock.

**Metro, 35 to 110 m**

- **Ghost Station, 60 to 110.** A dead metro with a black market, and one last
  train.
- **Furnace Ward, 45 to 110.** Casting halls, slag cranes, heat rising up a
  well.
- **Pump Cathedral, 35 to 110.** Pistons that lift you 20 m a stroke and a
  30 m flywheel.

*These are cut in rock,* with columns left standing.

**Floor, 0 to 45 m**

- **Throat's Foot.** The bowl where everything the city drops ends up.
- **Pile Forest.** A dark floor of 105 x 95 m with a pile every 18 m [file],
  rungs up the piles, lamps of the dead.
- **Fort Ward.** The old stone fort. The city rests on its roof.

### Seven more upper places, for spare ideas

They came with the 31-district list. With 24, use them as parts of the upper
districts, not as districts [judgement].

- **Cable Cross:** every cable car meets at one turning wheel with red spokes.
- **Rooftop Town:** plank streets over the gaps between blocks.
- **Rain Works:** fans, tanks and spray rings that make the city's rain.
- **Sky Docks:** landing decks on long arms. Hard to support. See section 10.
- **Studio Nine:** a street that is half real and half a film set.
- **Glass Market:** a shopping arcade with a glass floor over the old city.
- **Visor Barracks:** a steel guard base bolted to an old wall.

### Small wells instead of one shaft

The list has nine wells, 15 to 35 m wide. Each crosses one or two bands and no
two line up. Each has its own landmark and its own way up: pistons, coffin
hoists, warm exhaust, a cable car, window-washer lifts, a garden railway. This
is still the best answer to "deep views, no central hole".

| Well         | Height     | You steer by              |
|--------------|------------|---------------------------|
| Engine       | 5 to 75    | 30 m flywheel             |
| Lantern      | 60 to 180  | Glowing incense coils     |
| Coffin       | 85 to 175  | Lit paper pagoda          |
| Lotus Cut    | 130 to 215 | Turning black lotus sign  |
| Vein         | 175 to 285 | 8 m pressure gauge        |
| Carp Canyon  | 200 to 310 | Restaurant on cables      |
| Tank         | 285 to 385 | Painted water tank        |
| Rain         | 330 to 420 | 10 m neon teacup          |
| Crane        | 375 to 450 | Gold beam on the tower    |

Carp Canyon is 120 m long and 25 m wide [file].

### What breaks without the full-height shaft

Spire Foot, Kite Village, Dragon Gate Square, Pear Garden, Sparrow Town, Ghost
Station and Throat's Foot were all joined by one shaft and one express lift
with stops at 15, 80, 145, 215, 260, 350 and 440 m. The shaft is banned. The
lift can stay as a chain of shorter lifts, each inside a building
[judgement]. The seven links and the seven-second fall need new designs.

### Ten shapes for the whole city

Proposed once, three days before the hill was drawn: crossroads, river gorge,
three giants, great stair, winding road, the train as a thread, **the hill**,
canyon street, open courts, and a bowl. Three can join the hill: the **great
stair** as its spine, the **gorge** as its deep side, and the **train** as the
thread through its towers [judgement]. The bowl and the open courts have an
empty middle.

## 6. Ideas worth using: structure as story

- **The fort is not buried. It is holding.** Its walls are full of jacks, and
  its keepers have forgotten that this was ever a job.
- **Nets were ties.** The nets across a well also held its walls together. Cut
  them and the city creaks.
- **Weight is on every door.** Someone has weighed every home and painted the
  number.
- **Steel jacks are the currency.** One newer story has about two hundred
  numbered jacks with load lights. Taking one from under a house endangers the
  house.
- **One house sinks 3 m and stays standing.** By morning the neighbours have
  tied new bridges to it. The city changes, but it is mended.
- **A street can be let down slowly.** The street is lowered by hand on jacks,
  in time to a hammer.
- **Shed weight at the top to save the bottom.** A gold pendulum as big as a
  house is lowered 500 m and melted into new piles.
- **Warn early.** Dust when a train passes, then a crack, a bent handrail, a
  leaning house, and only then a fall.
- **Let people live there first.** The
  [study of the falling plate](../story/ff7-remake.md) says the place that
  falls must be one the player has visited, that its support should stand in
  that place's own square, and that the player should later climb the wreck.

## 7. Decisions still in force

1. The city fits a 500 x 500 x 500 m cube and uses its full height.
2. **24 districts.** The 24-name list is the starting point.
3. Many levels above and below, on a base of hill, streets and stairs.
4. Keep what looked real: houses on ground, streets with walls, whole floors.
5. It stands by its own physics or falls by its own physics. Anything without
   support must fail a test before it is built.
6. It can be destroyed in the game, with explosives for developers only.
7. No nine slabs, no central hole and no full-height shaft.
8. Four roads arrive at 250 m, in the middle of the four sides.
9. No traps. Every landing has a way back up, in sight or close by.
10. Walled city first. Never lower, thin or space out buildings to get light.
11. Realistic look, not ink.
12. The game goes down first, then up. The upper city is locked, except three
    small early places.
13. The bottom 110 m is dry and never sees the sky.
14. Real rides, no teleports.
15. One district at a time: paint, grey, walk, paint over the grey, correct,
    build.
16. The owner's yes is the only gate. A test count is not a yes.
17. No game code until the plan is locked.

**Needs a fresh decision.** Equal content above and below, within 20%, was set
for 31 districts: 3 at the start, 14 below and 14 above. The 24-name list
splits 3, 14 and 7.

**The floor budget.** The 31-district register gives 136,400 m² above, 30,220
at the start and 155,531 below [file]. That is 322,151 m², or 10,392 each.
Twenty-four of them make about 249,400 m² [derived]. If a typical spot should
have five walkable levels over each other, all 24 fit on about 50,000 m² of
plan, a fifth of the footprint [derived]. So a very stacked city does not need
more floor than was already planned. It needs less spread.

## 8. Contradictions between documents

"Use" is a recommendation [judgement] unless it says "decided".

1. **How many districts.** 24, 18 or 31. *Decided:* 24.
2. **The deep shaft.** Full height and 20 to 40 m wide in the district list.
   A narrow dive well in the first decision record. Banned in the brief and
   the glossary. *Decided:* banned. The record should be corrected.
3. **Street over street.** The hill bans it and the engine report caps stacked
   floor at 25%. The new direction wants far more. *Use:* the new direction,
   with a named support for every upper street. The engine's one-height ground
   map cannot hold this and must change.
4. **Mass first or ground first.** The reset and the stack plan start from a
   solid block. The audit, the hill and the engine report start from ground.
   *Use:* ground first, then dense mass on it.
5. **Stepping outward.** The hill allows 1.5 m in total. The real walled city
   widened its upper floors and added caged balconies ([sourced][kwc]).
   *Use:* one step of 1 to 1.5 m per building, once, never one per storey.
6. **Where the dark starts.** 110 m in the brief, 150 m in the design rules,
   and night everywhere in the look record. *Use:* no sky below 110 m, rare
   slots of sky from 110 to 150.
7. **Water at the bottom.** Dry in the brief. Black water in the older cities
   and in this folder's own band list. The hill floods one vault. *Decided:*
   dry. Pumps and drains may show a little water.
8. **Size of the Square.** 90 m, 50 x 32, 36 x 22 or 36 x 20 m. In the
   approved picture it is 11 to 16 m clear by 26 to 35 m [measured].
   *Use:* about 36 x 20 m.
9. **Height of the Square.** 250, 255 to 290, or 262 m. *Use:* 250, to match
   the roads.
10. **Height of the railway.** 261, 265 to 274, or 285 m. *Open.* Fix it after
    the tower it runs through is drawn.
11. **Reach.** "Anything you can see you can reach", against a locked upper
    city and painted far shells. *Use:* the promise covers what lies inside
    the open part. Close the rest with a visible gate.
12. **Falls.** A 25 m limit, against a 213 m story fall and dives of 30 to
    85 m. *Use:* 25 m in free play. A story fall is a staged event.
13. **Street width.** 8 m or more, against lanes of 5 to 6 and alleys of 2 to
    3.6 m. The real alleys were often 1 to 2 m ([sourced][kwc]). The camera
    sits 4 to 5 m behind the hero. *Use:* 8 m or more on main streets, 5 to 6
    on lanes, 3.6 on alleys. Narrower only as a view or a squeeze.
14. **How far you see.** Full detail to 60 m in the engine report, yet 36 of
    41 hill streets are seen from further. *Open.* It is a cost question.
15. **Spire from everywhere.** One landmark for the whole city, but only 36%
    of the hill's Square could see it. *Use:* the Spire from high and open
    places, and one local landmark for each covered place.
16. **Storey height.** 3.5 m in the kit, 5 m blocks in the carved city, about
    4.2 m in the prototype. *Use:* 3.5 m homes and 4 to 5 m shop floors.
17. **When the upper-middle districts are played.** Coffin Row, Black Lotus
    and Hanging Wall are late in one list and middle in another. *Open.*
18. **Sun direction.** South-west in the plan, 315 degrees in one test stand.
    *Use:* south-west.
19. **Bands.** This folder's [README](README.md) has seven bands that start
    with black water. *Use:* the district list's bands, which are dry.

## 9. What nobody has worked on

- **Weight.** No loads for homes, water, soil, crowds, trains or fill.
- **Member sizes.** Columns, beams, piles and walls were drawn to look right.
- **Collapse.** The only earlier material is story. No rule says what breaks,
  how far it spreads, or how it stops.
- **Joints.** Nothing says where one building ends and the next begins as a
  structure. In a city grown together, that decides how far a collapse runs.
- **Wind and sway** on the towers above 400 m.
- **Water.** Rain falls 500 m through this city. Only one drain is drawn.
- **Escape.** Stairs for the people inside each block.
- **Real plans.** Earlier documents named real places from memory. No measured
  plan of any of them was used.

### Real places the earlier work leaned on, checked today

| Claim in earlier files          | What was found                   |
|---------------------------------|----------------------------------|
| Train through a 19-storey block | True. Floors 6 to 8 of 19, and   |
| at Liziba                       | built with the block, not cut    |
|                                 | through it ([source][liz])       |
| A bridge street in Edinburgh    | True. 19 arches, 1000 ft long,   |
| hides vaults                    | 31 ft at most, one arch in view  |
|                                 | ([source][sb])                   |
| Eighteen Steps joins an upper   | True. About 400 m and 200 steps  |
| and a lower town                | ([source][step]). Measured drop: |
|                                 | not found                        |
| Hongyadong fills a cliff        | 11 storeys and 75 m in one guide |
|                                 | ([source][hy]). Another says 13  |
| Walled city size                | 2.6 ha, about 210 x 120 m, 14    |
|                                 | storeys at most ([source][kwc])  |

Three of these are encyclopedia pages and one is a travel guide. Hongyadong
and Eighteen Steps were read only as search extracts. Replace them with
surveys where the other studies find any.

Two things follow:

- **The train tower was designed as one structure.** Ours should be too. A
  hole punched in a housing block is not the real thing.
- **The whole walled city fits in our footprint about ten times**
  (250,000 / 25,200) [derived]. At 14 storeys of about 3 m it stood near 42 m
  [derived, storey height assumed]. No real place shows how to stack it
  eleven high. That part is ours to solve.

## 10. Take this

1. **Rock on one side, made ground on the other,** 115 to 155 m deep, with the
   crack between them in plain sight.
2. **The kit table in 4.2,** with a named support for every piece.
3. **Stair street:** 9 to 14 m wide, 40 to 90 m of fall, a landing with a shop
   every 5 m of fall or less [derived: 18 landings in 90 m], houses across it
   at three heights.
4. **Noodle court:** 30 x 24 m, ten storeys deep, bridges across, one small
   gap of sky.
5. **Roofed street:** 8 m wide, homes across it from the fourth floor up.
6. **Light shaft:** 12 m across, balconies as steps, a street at its foot.
7. **Train tower:** 30 storeys, a hole about ten storeys high, and balconies
   facing the tracks inside. Draw the frame over the hole first.
8. **Spiral market:** 12 m ramp, 18 m open middle, five levels in one view.
9. **Pipe street:** a pipe 8 to 10 m thick with a street on top, on piers.
10. **Store under the square:** columns, crates and light through gratings.
    It shows what holds the square up.
11. **Rail view:** homes 32 m across, roofs 6 to 17 m below.
12. **Nine small wells,** 15 to 35 m wide, one or two bands each, none in
    line.
13. **Pile Forest,** as the place where you see the city's weight. Its piles
    must be far thicker than anyone has drawn (section 12).
14. **The ground test:** 70% of the lower half of every street view is solid.

## 11. Don't take this

- Flat floors across the whole city, or painted skies under them.
- One hole that everything looks into.
- Carving a finished block and trusting what is left.
- Any support rule that can repeat sideways.
- Streets made by rules, or a whole city made by a generator. Rules may fill
  facades and clutter.
- Sun won by removing homes.
- Decks held on long arms, such as the Sky Docks, unless each arm has a mast,
  a back-stay and an anchor.
- Fog as a cure for a bad shape.
- A green check in place of a look.
- One kit for every district.

## 12. If one main support were blown out

No earlier design was tested this way. These are first sums from the earlier
sizes, to show where each idea is weak. They are not engineering.

- **The carved city.** It never held weight, so nothing would have fallen in
  the game. Under real rules, one lost block could bring down everything
  reached sideways through it, up to 100 m away.
- **One pile in the Pile Forest.** Each pile holds up an 18 x 18 m square. The
  hill puts at least 69 m of rock or fill above. At 19 kN/m³ that is about
  425 MN, plus about 37 MN for 15 storeys of homes. The total is about
  460 MN [derived; both unit weights assumed]. At a working stress of 20 MPa
  the pile must be about **5.4 m thick**. Lose one and the roof must cross
  36 m, while the four nearest piles each take about a quarter more. A flat
  roof would fail. A vault might bridge it. If not, a pit opens in the street
  above. This is the most dangerous support in the city, so make the vault
  visible, and give Pile Forest the biggest warning signs.
- **A 24 m retaining wall.** The ground behind it slides. For loose fill, the
  wedge that moves is about 12 m wide at the top [derived; Rankine wedge at a
  35 degree friction angle, assumed]. That takes a 9 m street and the front of
  its houses down on to the terrace below.
- **One viaduct post.** The span doubles from 16 to 32 m, and the bending in a
  simple beam grows four times [derived]. The track drops unless the beam was
  sized for it. A good early test for the explosives.
- **One end of a bridge house.** The whole 28 m house falls on the street
  under it. Its two neighbours stay up only if it was a separate structure.
- **One cable of the restaurant.** With four corner cables, the cable
  diagonally opposite goes slack. The other two take about twice their load
  [derived, even load assumed]. It tilts and hangs if they were sized for
  that. This is the best set piece of the group: large, readable, survivable.
- **The frame over the train hole.** Every home above it comes down on to the
  platform. Give the tower two frames, so one can go.

**The rule to carry forward** [judgement]: every building is its own
structure, with a visible gap or joint to the next. Then one charge takes one
building and whatever it lands on, not the city.

## 13. Not found

- The ten whole-city shape paintings. Only their names and captions are in
  git. The commit holds two text files and no pictures.
- Any earlier study of collapse, destruction or loads. A word search of this
  repo and of the city documents in the older ones found none.
- Any weight for the slung restaurant, the opera stage or the water tanks.
- Any measured plan or section of a real vertical city in the older files.
- A measured height difference for the real Eighteen Steps.
- Records for the Edinburgh arches beyond the listing. The national monuments
  page moved and its new address refused to load (403).

[kwc]: https://en.wikipedia.org/wiki/Kowloon_Walled_City
[liz]: https://en.wikipedia.org/wiki/Liziba_station
[sb]: https://portal.historicenvironment.scot/designation/LB27950
[step]: https://en.wikipedia.org/wiki/Eighteen_Stairs
[hy]: https://www.travelchinaguide.com/attraction/chongqing/hongya-cave.htm

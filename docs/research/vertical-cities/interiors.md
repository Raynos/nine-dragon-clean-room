# Interiors: about 1,000 rooms, and doors that never lie

Research for the redesigned city: 24 districts in a 500 m cube, about ten
walkable levels on one vertical line. It covers what other games do, how to
choose which doors open, how to make and run the rooms, and how they fall.

**How to read the marks.** **[M]** measured for this study, in this repo or in
a prototype. **[S]** a source I read. **[X]** only a search excerpt of a source.
**[E]** my estimate. Names like [GTA] point to the list at the end.

## The answer

**Can every door open? Yes, if we only draw doors that open.** The recorded
[decision](../v2-for-real/DECISIONS.md) is about 1,000 interiors, roughly 40 a
district, with no loading screens. Every other front must clearly not be a door.

1. **Open 40 places a district, on purpose.** Give 10 to routes between levels,
   7 to fights, 8 to shops, 9 to homes and 6 to secrets.
2. **Make closed fronts honest.** A shutter, a barred window or a brick wall
   tells the truth. A lit door with a handle that does nothing does not.
3. **Design each room by hand on a short "room sheet".** An agent draws the
   plan in letters, names who lives there, places every object, and adds one
   thing to find. The game builds it from shared furniture. A sheet takes about
   0.5 KB [M].
4. **Build rooms for the camera.** At least 4 x 6 m with one enemy and 6 x 6 m
   with a group. Low furniture round the walls, nothing tall in the middle, open
   stairs, and wide doors where fights happen.
5. **Give people a reaction.** Somebody at home shouts, runs, fights or offers
   tea.
6. **Load rooms near the player and save only what changed.** This is cheap.
   Building 12 whole storeys took 6 to 13 ms and 39 draw calls [M].
7. **Use one set of pieces** for the room, the collider and the collapse test.

**Is 1,000 a lot?** Yes. Skyrim has over 400 interior cells [S][SKY], and fans
count 1,563 buildings you can enter in GTA 6 [S][GTA].

**Considered and dropped:** opening every real flat, about 16,000, or every
storey, about 6,400 [E]. Both would have meant thin or repeated rooms.

## The ladder of interior types

| Rung             | District |    City | Cost to make each         |
| ---------------- | -------: | ------: | ------------------------- |
| 1 Set piece      |        1 |      24 | Own art, light and sound; |
|                  |          |         | not measured              |
| 2 Hand-cut room  |        3 |      72 | 4.4 KB of code [M]        |
| 3 Room sheet     |       36 |     864 | 0.5 KB of text [M]        |
| **Interiors**    |   **40** | **960** | About 40 spare, see below |
| 4 Street counter |       10 |     240 | A small sheet, about      |
|                  |          |         | 0.2 KB [E]                |
| 5 Picture window |     many |    many | One pane; shader exists   |
| 6 Closed front   |     many |    many | A few shared pieces       |
| 7 Generated room |        0 |       0 | Rough grey pass only      |

The counts are my split of the decided total [E]. Keep the 40 spare for the
hollow tower, the block that falls under the hero at level 6, the crew's hideout
and the three small dungeons.

- **Rung 1:** the boss hall or the great room of the district.
- **Rung 2:** a room with its own puzzle or action. The size is that of today's
  five small rooms: 22 KB of code, divided by five, without tests.
- **Rung 3:** this counts as made by hand. The size comes from five homes I
  wrote for one storey, before adding how people react. My first draft had
  12 mistakes, such as objects in walls or doorways. The checker found them all.
  After fixes, the game's own route finder reached all 14 spaces [M].
- **Rung 4:** you buy and talk from the street. It is a shop with no inside, so
  it does not use up one of the 40.
- **Rung 7:** a generator makes a storey in 0.1 to 0.2 ms, but 97% of its homes
  had a near twin among 2,000 [M]. It stays out of the finished game.

**For the whole city** that is about 450 KB of sheets and 320 KB of room code,
with set pieces extra [E, from the measured sizes].

**The bigger cost is objects.** Skyrim's makers found that players minded
repeated detail more than repeated walls [S][SKY]. My test used 37 kinds of
object. Plan about 150 for the first district and 400 for the city [E].

## Which 40 doors open

### The mix

Each interior has one main job from this table, and a second job if it can. All
numbers here are [E].

| Main job             | Number | What must be true                    |
| -------------------- | -----: | ------------------------------------ |
| Route between levels |     10 | Two doors on two levels              |
| Fight                |      7 | One boss hall, two for groups, four  |
|                      |        | for one enemy; two ways out of each  |
| Shop or food         |      8 | On a main street or square           |
| Home                 |      9 | Heard or seen before you enter       |
| Secret               |      6 | A clue you can see from a main route |
| **Total**            | **40** |                                      |

At least 16 of the 40 should lead somewhere: the ten routes, plus six others
with a back way out.

**What each kind can learn from:**

- **Routes:** Fallout 4's houses open with no load, which let streets run
  through "pass-through" buildings [S][FO4].
- **Fights:** Yakuza changes a scene completely with one wall or one flight of
  stairs [S][YAK]. Seven fight rooms need seven different shapes.
- **Shops and homes:** players praise Prague in Deus Ex for its many flats and
  shops, with emails to break into [X].
- **Secrets:** Shenmue II's Thousand White Building has a hidden basement way
  to another building ([study](imagined-cities.md)).

### Where to put them

1. **Routes first.** Mark every place where a player wants to change level. Put
   the ten route buildings there. Baixiangju shows why: with street doors at
   three heights, nobody climbs more than nine storeys
   ([study](chongqing-buildings.md)).
2. **One deep block.** Put 8 to 10 interiors in one building, so the player can
   climb it room by room. Megabuildings in Cyberpunk felt fake because the lift
   served only one or two floors ([study](cyberpunk-2077.md)). The Thousand
   White Building does better. Over 12 floors it hides shops among flats, and it
   has doors into its neighbour on floors 3 and 6.
3. **Spread the rest in ones and twos.** If a district has 19 blocks, open
   something in about 12 of them. That is a higher share than GTA 6's 27.9%.
4. **Never more than ten seconds apart.** On a main route, the next open door is
   within about 60 m. That is ten seconds at the hero's normal run.
5. **Cover the height.** Put at least two on every level the district has,
   from its lowest lane to its roofs.
6. **Open three in the first two minutes** of each district: a counter, a shop
   and a way through. Early doors teach players that doors here are worth it.
7. **Avoid the smallest towers for fights.** The Walled City's narrowest were
   about 5 x 5 m ([study](kowloon-structure.md)). Use those as stairs, or knock
   two together.

### What makes 40 feel like more

- **Go through, not just in.** A shop with a back door changes the map. A
  dead-end room does not.
- **Change the use at night.** A noodle shop by day can be a card game at night.
  Same room, second visit.
- **Give every room a point.** Players praised Phantom Liberty because most
  buildings seemed to have a job inside [X]. Dying Light 2 was marked down for
  full rooms with no purpose [X].
- **Let the map help.** GTA 6 colours the buildings you can enter in darker blue
  [S][DAY]. Mark ours once seen, never before.

## Closed doors that do not cheat

**The rule: an open door and a closed door must never look alike.** Liz
England's "door problem" asks the same thing of every game: how does the player
know which doors will open, and which never will [S][DOR]?

**What goes wrong:**

- Cyberpunk has locked doors under "open" signs
  ([study](cyberpunk-2077.md)).
- Players of Hitman's Chongqing said the buildings with no way in showed them
  the limits of the game, not of the place
  ([study](hitman-3-chongqing.md)).
- In GTA 6 some buildings open only at a garage or a back door [S][DAY]. A shut
  front door there sends a wrong message.

### Two looks, used everywhere

The Walled City gives us the signs for free. Homes had two doors, an iron gate
and a wooden one, and the wooden one stood open all day for air
([study](kowloon-life.md)).

| An open place                     | A closed front                    |
| --------------------------------- | --------------------------------- |
| Door ajar, or a cloth in the way  | Shutter down, lock at the bottom  |
| Warm light on the ground outside  | No light at the threshold         |
| Worn, clean floor at the door     | Goods, bikes or bins in front     |
| Sound and smell of what is inside | Muffled sound from higher up      |
| A lamp above, one shape citywide  | Never that lamp                   |
| Often a person in or near it      | Nobody waiting at it              |

### What to use instead of a dead door

1. **A wall.** The best closed door is no door.
2. **A steel shutter** with posters pasted across the join, or stacked crates.
3. **An iron gate, shut,** with a dark stair behind it and somebody's washing
   tied across.
4. **Brick or boards.** Old, painted over, with a pipe run across.
5. **A company notice** sealed over the frame, in blocks marked for the drop.
   This tells the story as well.
6. **A hatch or meter cupboard** too small for a person.

**Never use:** a plain wooden door, a lit handle, light under a shut door, an
"open" sign, or a prompt that says "locked".

**Why no plain wooden door:** the hero carries a sword and can plainly cut one
down. A barrier should make sense for what the hero can do. A door that nothing
can harm feels like the game talking, not the world [S][LOC].

**Two exceptions:**

- **A door that opens later.** Give all of these one special look, such as a red
  seal, and let the player see what opens it.
- **A secret.** It may look like a closed front with one thing wrong: a shutter
  a hand's width off the ground, or a crate with no dust on it.

**The test:** let someone new walk a district for five minutes. Count the doors
they try that do not open. The goal is none, and one is a bug to fix.

## Life behind glass, without going in

### Windows

**This hero climbs, so no window is out of reach.** Windows need the same two
looks as doors:

- **An open window** with a curtain blowing out is always a way in.
- **A caged or barred window** never is. Walled City walls were covered in
  cages painted dark green or orange, full of washing, plants and birds
  ([study](kowloon-life.md)). They look right and explain themselves.

**What to show behind the bars:**

- **A picture of a real room.** Spider-Man 2 uses about 32 fake rooms, and each
  window picks one ([study](spider-man.md)). Make ours from the district's own
  40 interiors, so the glass never shows a style the city lacks.
- **People.** A reviewer of Cloudpunk said small figures in the windows made
  them care about the place ([study](cloudpunk.md)).
- **A flickering screen.** The Ascent lights windows as if a television is on
  ([study](the-ascent.md)).
- **Time.** Lamps go on at dusk and off late, a few at a time.

**What to avoid:** fake rooms that show a door where a window should be, which
gave Spider-Man away at corners ([study](spider-man.md)). Check corners by eye.

### Shop fronts and counters

- **Make the front the whole shop.** A counter at hip height, goods, a lamp and
  a person. The player stands in the street and buys. Nobody feels locked out,
  because the shop is all there.
- **Use what exists.** The game already draws 104 shallow bays that do nothing.
  Turn about ten a district into working counters. Give the rest a clear reason
  to be shut.
- **Depth 0.6 to 1.5 m** behind the counter [E]. Shelves on real pieces, then a
  painted back wall.
- **Many fronts, few kinds of door.** Spider-Man has over 350 types of shop
  front and opens only a handful of buildings ([study](spider-man.md)). Variety
  sells the street, but players on foot still noticed the doors.
- **Closed at night is honest.** Shutters down, one light on upstairs.

**One warning.** The hero can be near a wall when it breaks. A picture window
then shows nothing behind it. Closed storeys still need real floors and columns,
with plain rubble dressing.

## What a player can enter today

**Very little.** The city is mostly solid blocks with streets and halls cut
through it. The plan says so itself: "what is not listed here is houses".

| Today                                  | Count or size          |
| -------------------------------------- | ---------------------- |
| Small rooms you can walk into          | 5, 153 m2 in all [M]   |
| Side halls and yards with a roof       | 34, 12,355 m2 [M]      |
| Side yards open to the sky             | 6, 2,848 m2 [M]        |
| Shop fronts drawn as shallow bays      | 104, none open [M]     |
| Share of the cube that is solid        | 76% [M]                |
| Solid blocks that make it              | 3,177 [M]              |
| Small rooms, as a share of the solid   | 0.04% [M]              |
| storeys right beside the streets       |                        |

- **The five rooms** are in `src/places/stack/backrooms.ts`. Each is about 5.5
  by 5.5 m with a 3.59 m ceiling. Each has one thing to do and one reward
  (`src/chapter/visits.ts`). They are the right idea, five times.
- **The 34 halls** come from `ROOMS` in `docs/v2/stack-plan.data.mjs`. They are
  big public spaces, on average 363 m2. Five of them are named as a yard, court,
  landing or roof. None is a building you go into and climb.
- **Everything else is a lump.** `makeMass` in `docs/v2/stack-plan.mesh.mjs`
  fills the cube with 5 m cells. `stackMass` in `src/ground/stack-shell.ts`
  makes them solid boxes.
- **Shop fronts** are in `src/ground/shop-fronts.ts` and drawn by
  `src/cityscape/workrooms.ts`. Far windows are painted on
  (`src/cityscape/paint.ts`).
- The last row counts solid cells within 25 m of a walked floor and up to 7 m
  above it, at 3.5 m a storey.

**What can be kept:** the loader in `src/core/stream.ts` (same name, same data,
every time), fixed colliders by cell in `src/core/physics.ts`, the window
shader, and the turning room frame in `backrooms.ts`.

## 1. What other games do

### How much opens

| Game             | What opens                         | Mark             |
| ---------------- | ---------------------------------- | ---------------- |
| GTA 6            | 1,563 of 5,588 buildings, 27.9%    | [S][GTA] fans    |
| Assassin's Creed | About 1 building in 4, all without | [S][ACU] claim   |
| Unity            | a loading screen [X]               | before release   |
| GTA V            | About 100 interiors; other sites   | [S][GTA], [X]    |
|                  | say 40 to 80                       |                  |
| Watch Dogs       | "Dozens" of full interiors         | [S][WDL]         |
| Legion           |                                    |                  |
| Skyrim           | 400+ interior cells; share unknown | [S][SKY]         |
| Shadows of Doubt | Every room in a small city         | [S][SOD]         |
| Shenmue II       | Rows of flats made by rule; count  | [S][SHE]         |
|                  | disputed, hundreds to thousands    |                  |
| Daggerfall       | 1,108 blocks reused over 15,251    | [S][DAG]         |
|                  | places; not every house opens [X]  |                  |

I found no share for Cyberpunk 2077, Fallout 4, Yakuza, Dying Light 2, Hitman,
Deus Ex, The Division, the Matrix demo, Spider-Man or Teardown.

**GTA 6 came out in November 2026.** Rockstar has said there are "hundreds" of
small interiors [S][GT2]. The larger count is by fans. Two sites give the same
number and credit different people. Other fan totals are 1,133 and 385 [X]. The
map marks open buildings in darker blue. Some open only at a garage or a back
door, and not every floor opens [S][DAY].

**Fable** is reported to let you enter and buy any building [X]. It is due in
February 2027 [X], so it proves nothing yet.

### How they are made

- **Fallout 4** used 14 building kits. Developers had about 500 pieces. Houses
  opened with no load, which let streets run through "pass-through" buildings.
  Opening Boston cost about a year of delay. Lessons: one door size everywhere,
  fixed footprints, unique dressing last [S][FO4].
- **Skyrim** made 400+ cells with eight level designers and two kit artists in
  about two and a half years [S][SKY].
- **Shadows of Doubt** starts from hand-drawn floor plans, on tiles of 1.8 m
  and floors of 27 x 27 m. It splits floors into homes, scores where each room
  fits, and adds a hallway when needed [S][SOD].
- **Shenmue II** chose furniture from the tenant's age, family, health and
  money. It placed big things first and dropped what did not fit. Everyone gets
  the same room from the same number [S][SHE].
- **The Division** builds shells from a footprint and wall panels [S][DIV].
- **Spider-Man** draws fake rooms behind glass in a shader [S][SPI].
- **Hitman** wraps routes in a spiral, so you keep meeting the same middle
  [S][HIT]. It marks public and private rooms with social cues [S][HI2].
- **Yakuza** shows that one flight of stairs or one wall can change the scene
  completely [S][YAK].

### What players praise and hate

| They praise                          | They hate                       |
| ------------------------------------ | ------------------------------- |
| Prague in Deus Ex: many flats, shops | Cyberpunk's doors that don't    |
| and emails to break into [X]         | open [S][CP1]                   |
| Phantom Liberty: most buildings seem | Copies: Oblivion's "warehouse"  |
| to have a job inside [X]             | rooms [S][SKY], Starfield sites |
|                                      | with the same notes [X]         |
| Shadows of Doubt: just wandering the | Dying Light 2: full rooms with  |
| flats and halls [S][SO2]             | no purpose [X]                  |
| Unity: rich interior detail [X]      | Unity: controls fail in tight   |
|                                      | rooms [X]                       |

**The lesson:** opening the door is not enough. Rockstar's own test for a room
is what the player will do in it; without that it is only "a pretty set"
[S][GT3]. Copy-paste and emptiness hurt as much as a locked door.

## 2. Making believable rooms in quantity

### Real sizes

| Space                              | Size                    | Mark      |
| ---------------------------------- | ----------------------- | --------- |
| Walled City flat, measured 1987    | 4.6 x 5.4 m, 25 m2      | [LIFE]    |
| Its living room                    | 9.65 m2                 | [LIFE]    |
| Its kitchen and toilet             | 2.0 and 1.7 m2          | [LIFE]    |
| Flats at 24 Tung Tau Tsuen Road    | 26 to 42 m2             | [S][LAU]  |
| Room let inside a flat             | 80 sq ft, 7 m2          | [S][LAU]  |
| Walled City works                  | 19, 45 and 56 m2        | [LIFE]    |
| Doctor's room                      | about 2 x 2.5 m         | [LIFE]    |
| Narrowest stair recorded           | 0.6 m wide              | [S][LAU]  |
| Upper passage                      | about 1.2 m wide        | [KWS]     |
| Old Hong Kong shophouse            | 4 to 5 m wide,          | [HKV]     |
|                                    | 9 to 18 m deep          |           |
| Divided Hong Kong home, middle     | 10 m2                   | [S][LEG]  |
| Shop in Chungking Mansions         | about 5 to 46 m2        | [S][CHU]  |
| Hong Kong escape stair, least      | 1.05 m wide             | [S][FIR]  |
| Hong Kong room height, least       | 2.5 m                   | [S][HGT]  |
| Baixiangju home, average           | 56 m2                   | [CQB]     |
| Baixiangju flat with 8 people      | just over 70 m2         | [S][CYD]  |
| Baixiangju public passage          | 132 x 2.7 m             | [CQB]     |
| Megabuilding ring of flats         | 8 to 12 m deep          | [NCD]     |
| Megabuilding flats, fan copy       | 50 a floor, 20 types    | [NCD]     |

[LIFE], [KWS], [HKV], [CQB] and [NCD] are studies in this folder, listed at the
end with their own sources. The old rate for a public housing room was 120 sq
ft, or 11 m2, for five people [S][LAU].

**Real rooms are too small for this game's camera.** Keep the real plan and
make small rooms about one and a half times as big each way [E]. A 4.6 x 5.4 m
flat becomes about 7 x 8 m.

### Who goes where

The [life study](kowloon-life.md) counted premises by floor. Use its shares as
the first draft of every block:

- **Work:** 60% on the ground, 15% on the first floor, 10% on the second, 10% on
  the third and fourth, 5% above.
- **Homes:** nine units in ten.
- **Down:** heavy machines, water, handcarts, smells, walk-in customers.
- **Up:** hand work, light, goods that fit in a bag, cheap rent.
- **Break the rule once in twenty.** A metal shop on the ninth floor is real.

### Which method for which job

| Method                 | Good at                 | Weak at              |
| ---------------------- | ----------------------- | -------------------- |
| Hand-drawn plan        | Meaning and surprise    | Making thousands     |
| Split a rectangle      | Fast, always fills      | All rooms alike      |
| [S][TRE]               |                         |                      |
| Grow rooms from seeds  | Odd shapes; used for    | Needs checking       |
| [S][PRO]               | 10,000 test houses      |                      |
| Room graph first       | Doors that make sense   | Must then be fitted  |
| Shape rules            | Outsides, balconies     | Rooms with a purpose |
| Wave function collapse | Dressing, tiles, pipes  | Whole-plan goals,    |
| [S][WFC]               |                         | like a way through   |
| Furnish by tenant      | Rooms that say who      | Repeats its lists    |
| [S][SHE]               | lives there             |                      |

ProcTHOR swaps objects within 18 groups to get 19 million mixes from 1,633
models [S][PRO]. That is a big number, and still not 19 million rooms anyone
would tell apart. This is the "oatmeal" problem: every bowl is different and
nobody cares [S][OAT].

### Why not a generator

I built one to test it. It made 500 buildings, 4,928 storeys and 33,010 homes
and shops [M].

| Test                                              | Result          |
| ------------------------------------------------- | --------------- |
| Time for one storey, middle                       | 0.10 to 0.18 ms |
| Furnished rooms the game cannot walk to           | 74 of 561       |
| Homes with a near twin among 2,000                | 97%             |
| Homes entered before size, type and colour repeat | 16, middle case |
| Most alike pair among my five designed homes      | 0.36 out of 1   |

It is fast and all the same. Use it to fill the rough grey city, then replace
its rooms with sheets.

"Near twin" means over 0.8 on a score that compares the list of objects and the
floor area. It ignores where things stand, so it is a rough test. It is still
good enough to stop copies. **Refuse any sheet that scores over 0.5** [E].

### What goes on a room sheet

A sheet must fill in every line, or the build refuses it:

- **Plan:** letters on a 1 m grid, with doors.
- **Job:** route, fight, shop, home or secret, and a second job if it has one.
- **Who:** one line. One from the test: a blind umbrella mender who knows every
  step on the stair.
- **Objects:** each one placed on purpose, from the shared furniture.
- **The one thing:** what you remember afterwards.
- **What it gives:** a route, a view, a fight, gear, a person, a secret, a rest
  or a tool.
- **When you walk in:** what the people do.
- **From the street:** the light, sound or sign that says it is open.

**The risk:** an agent that writes hundreds of sheets starts repeating itself.
Write one district's 40 as a set. Look at one picture of all 40 together before
moving on, and run the likeness score across the whole city.

## 3. Running it in a browser

### Loading rooms

1. All 40 sheets load with the district. That is about 20 KB [E, from M].
2. Interiors within about 16 m of the player are built, one per frame. At the
   game's top speed of 32 m/s, six frames cover about 3 m, so there is time.
3. A door stays shut until the room behind exists. That should never be seen.
4. Warm up the materials before play. three.js has `compileAsync` for this, to
   avoid a stutter when a new shader first appears [S][REN].

### Drawing

Tests used headless Chrome on the development computer. Rooms were plain boxes
with 588 triangles an object, not finished art [M].

| Test                              | Draw calls | Processor, ms |
| --------------------------------- | ---------: | ------------: |
| 3 storeys                         |   59 to 65 |    0.3 to 0.4 |
| 12 storeys, added one by one      | 240 to 260 |    0.3 to 0.5 |
| 12 storeys, sorted by shape       |   38 to 39 |    0.3 to 0.5 |
| The same on WebGL2                |          2 |           0.3 |
| 120 storeys, sorted by shape      |         42 |    1.1 to 1.5 |
| 12 storeys, processor slowed 6x   |   38 to 39 |    1.5 to 2.9 |
| 120 storeys, processor slowed 6x  |         42 |   5.5 to 11.1 |

- **Group by shape, not by storey.** On WebGPU, one `BatchedMesh` makes a draw
  call for each run of the same shape. Adding storeys one after another breaks
  the runs. Use one `InstancedMesh` for each object shape and change its
  `count` as rooms come and go [S][INS].
- **Mirrored rooms need their own shapes.** `BatchedMesh` does not support
  negative scale [S][BAT].
- **Draw only rooms seen through doors.** Walking through doorways in plan took
  under 1 microsecond. From a random room the view held 2 rooms in the middle
  case and 4 in the busy case (p95), with all doors open. That is 45 to 162
  objects, against 227 to 367 on the whole storey [M].
- **Do not lean on `isOccluded` for doors.** Its answer comes a few frames late
  [S][REN]. The door walk is exact and costs less.
- **Windows from outside** use the picture-window shader. An interior you can
  enter swaps to its real room at about 12 m [E]. Closed windows never swap.

### Light

- WebGPU: 48 clustered lamps cost 0.34 ms in an earlier test in
  [SPIKE-WEBGPU](../../v2/SPIKE-WEBGPU.md). Light the four rooms in view.
- WebGL2 has no clustered lights, and 48 lamps cost 8.1 ms more than 12 there.
  Use baked light and at most two real lamps.
- One lamp a room, in the sheet, with its own colour. Light leaking under a door
  is a good sign that a room is worth opening.

### Budgets

The [engine study](../v2-for-real/engine.md) proposes 200 draw calls and 0.8
million triangles for a phone's whole frame. Room costs come out of that.
**No phone was tested.**

| Limit                       |  Laptop |   Phone | Mark              |
| --------------------------- | ------: | ------: | ----------------- |
| Interiors built at once     |       6 |       2 | [E]               |
| Time to build one, ms       |       1 |       6 | [M], slowed 6x    |
| Interiors added per frame   |       1 | 1 per 3 | [E]               |
| Draw calls for rooms        |      45 |      30 | [M] 39; phone [E] |
| Triangles for rooms         |    250k |    100k | [E]               |
| Lamps in view               |       8 |       2 | [E]               |
| Fixed colliders for rooms   |   1,100 |     350 | [E], from 177 [M] |
| Collider time for one, ms   |     0.5 |       3 | [M]; phone [E]    |
| Sheets for a district       |   20 KB |   20 KB | [E]               |
| Save, a changed room        | 25 byte | 25 byte | [M]               |

The times are for a whole 200 m2 storey, so most interiors cost less. The
triangle limits are 162 objects at 1,500 each on a laptop and 600 on a phone.
I found no official memory limit for a page on an iPhone.

### Physics and walking routes

- A storey is about 177 colliders in the middle case and 283 in the busy case.
  Adding one took 0.2 to 0.3 ms, or up to 0.5 ms in the busy case [M].
- Twelve extra storeys did not slow a physics step while nothing was moving
  [M]. The [destruction study](destructible-worlds.md) found that fixed boxes do
  cost time once 200 pieces are falling. So keep the number loaded low.
- Working out routes with the game's own tool took about 11 ms a storey [M].
  That is too slow during play. Do it when the site is built, at about 2 KB a
  storey, or read routes straight from the plan letters.

### Rooms that feel good with the camera

I ran the game's real camera through plain test rooms, with no enemies. The hero
moved at 4 to 5 m/s, except in the ceiling test. The normal distance is 4.3 m on
a wide screen. "Jump" is the furthest the lens moved in one frame. A jump of 3 m
is a hard cut [M].

**Doorways between two rooms:**

| Opening, wide x high | Jump, wide screen | Jump, phone upright |
| -------------------- | ----------------: | ------------------: |
| 0.9 x 2.1 m          |             3.9 m |               4.3 m |
| 1.2 x 2.1 m          |             3.8 m |               4.1 m |
| 1.2 x 2.5 m          |             3.8 m |               0.1 m |
| 2.0 x 2.7 m          |             3.1 m |               0.1 m |
| 2.2 x 2.9 m          |             0.1 m |               0.1 m |
| 2.4 x 2.5 m          |             0.1 m |               0.1 m |

So a wide screen needs width, and an upright phone needs height. The rooms on
each side were 6 x 6 m. Other makers
hit this too: Gears of War is said to have huge doors for its camera [X].

- **Fight rooms, halls and shops:** openings at least 2.4 x 2.5 m. Use double
  doors, a raised shutter or a missing wall.
- **Homes:** 1.2 x 2.5 m. The wide-screen cut remains, so test letting the lens
  pass through the door wall for half a second, with that wall hidden. This was
  not tested.

**Stairs, with flights 1.5 m wide:**

| Middle of the stair | Lens behind, going up | Jump up | Jump down |
| ------------------- | --------------------: | ------: | --------: |
| Solid wall          |                 2.4 m |   3.3 m |     4.0 m |
| Open                |                 3.6 m |   0.1 m |     0.8 m |

**Every stair gets an open middle.** Making the flights wider helped far less.
Baixiangju's real stairs also have no wall between the two flights
([study](chongqing-buildings.md)). I tested with no handrail, so ours must not
block the lens. With an open middle and flights of 1.5 m, the hero was drawn all
the way.

**Passages with one corner, wide screen:**

| Width | Hero drawn | Lens behind | Jump at the corner |
| ----- | ---------: | ----------: | -----------------: |
| 1.2 m |        79% |       1.6 m |              3.9 m |
| 1.6 m |        95% |       2.0 m |              3.8 m |
| 2.0 m |       100% |       2.5 m |              3.6 m |
| 2.6 m |       100% |       3.1 m |              3.3 m |

- **Passages are 2 m wide or more.** Use 2.6 m where people fight.
- **A solid corner always cuts.** Cutting the corner back by 1 or 2 m gave a
  longer view but did not stop the jump. Turn passages at an open lobby, a light
  well or a stair, and keep fights away from tight corners.

**Ceilings, with the camera tilted 26 degrees down on a fight:**

| Clear height | Lens behind, wide screen |
| ------------ | -----------------------: |
| 2.4 m        |                    1.5 m |
| 2.8 m        |                    2.3 m |
| 3.2 m        |                    3.1 m |
| 4.0 m        |                    3.3 m |

- **Fight rooms need 3.2 m clear.** Going from 3.2 to 4 m gains little.
- **With a level view,** ceiling height made almost no difference.

**Furniture, with the hero circling the room:**

| Room and layout, wide screen      | Hero drawn | Lens behind |
| --------------------------------- | ---------: | ----------: |
| 4 x 6 m, empty                    |        91% |       1.7 m |
| 4 x 6 m, low things at the walls  |       100% |       2.0 m |
| 4 x 6 m, tall things at the walls |        91% |       1.8 m |
| 6 x 6 m, empty                    |        95% |       2.1 m |
| 6 x 6 m, low things at the walls  |       100% |       2.3 m |
| 6 x 8 m, low things at the walls  |       100% |       2.6 m |

- **Line the long walls with low furniture,** up to 0.9 m high and 0.6 m deep:
  benches, sinks, beds, crates. It keeps the hero off the wall and the lens
  passes over it.
- **Put tall things** in corners and on one short wall [E].
- **A low table in the middle is free.** It changed nothing for the lens.
- **A post in the middle is not.** The lens jumped up to 2.6 m as it passed.
  Keep columns in the walls of fight rooms.
- **Hang nothing low** over the fighting floor. The camera treats hanging things
  as solid.

**Sizes to build:**

| Room                      | Least size, wall to wall  | Mark         |
| ------------------------- | ------------------------- | ------------ |
| Fight with one enemy      | 4 x 6 m, 3.2 m high       | see below    |
| Fight with a group        | 6 x 6 m, 3.2 m high       | see below    |
| Better for a group        | 8 x 8 m                   | [E]          |
| Boss hall                 | 12 x 12 m, two levels     | [E]          |
| Home or shop, no fight    | 3 x 4 m of open floor     | [E]          |
| Bathroom, store, cupboard | Look in from the door     | [E]          |

The 4 x 6 and 6 x 6 m floors are decided. The 3.2 m height comes from the
ceiling test [M].

**Go bigger where the block allows.** In an earlier test with the hero moving
from nine spots, the lens stood 1.9 m back in a 4 x 6 m room, 2.8 m in 6 x 6 m
and 3.8 m in 8 x 8 m [M]. The last is close to outdoors.

**The dodge is 6.6 m long,** longer than most rooms. Indoors it should stop
short at furniture and walls, or cover about 2.5 m [E].

**If a home can turn into a fight,** build it as a fight room from the start.

### People at home

People react when the player walks in: some shout, run, fight or offer tea.
Stealing may bring guards. Each sheet therefore gets one more line, "when you
walk in". All of this is [E]:

| What changes it           | Example                                    |
| ------------------------- | ------------------------------------------ |
| How you came in           | Front door: surprise. Window: fear         |
| Sword in hand             | Children run, a fighter stands up          |
| Time                      | Asleep at night, at work by day            |
| What you did before       | Someone you helped puts the kettle on      |
| Taking something          | They shout, and a neighbour fetches guards |

- **React within a second,** with a turn of the head and one line. Silence is
  what makes a room feel empty.
- **Warn first.** Hitman separates public and private rooms with cues people
  read without being told [S][HI2]. Shoes at the door and a curtain say "home".
- **Give them somewhere to go.** A person who runs needs a second door or a
  neighbour. That is also a good way to show the player a hidden route.
- **Say it once.** On a second visit they remember.

### Saving

A save holds the room's name and what changed: taken, broken, opened, met. In
the test, 1,000 changed rooms made 24.5 KB, or 9.8 KB packed [M]. That is the
whole city. Never rename a room after release, or old saves lose it.

## 4. Rooms and structure as one thing

**The rule:** the room plan and the column plan are one drawing. I learned this
by getting it wrong.

| Plan, before any furniture                     | Rooms cut off    |
| ---------------------------------------------- | ---------------: |
| Rooms drawn without looking at the columns     | 191 of 568 [M]   |
| Passages and doors off columns, 0.9 m doors    | 87 of 561 [M]    |
| The same, 1.2 m doors                          | 19 of 561 [M]    |
| My hand-written storey, checked and furnished  | 0 of 14 [M]      |

"Cut off" means the game's own route finder cannot get there. On paper every
room had a door. In the first row, columns stood in the passages and doorways.

**Rules from this:**

1. One side of every passage sits on a column line. No column in a doorway.
2. Doors are at least 1.2 m wide, because routes are worked out every 0.5 m.
3. Check each sheet with the game's own route finder, not with a drawing.
4. Every floor, wall and stair is cut at the bay lines and named by its bay.

**It works with the collapse test.** I tried four generated buildings of 10 to
14 storeys with an unfinished support check from the parallel structure work.
Every room piece had a bay, and an answer took under 0.5 ms [M]. When a bay
goes, its floor, walls and furniture go too.

**Two warnings:**

- **That check is too fragile.** Losing one corner bay on the ground brought
  down all four buildings. The [structure](what-stands-what-falls.md) and
  [destruction](destructible-worlds.md) studies both say a sound building should
  survive that. Settle this before the rooms depend on it.
- **A whole building is too many pieces.** One 14-storey block had 2,802 room
  pieces and 1,585 objects. The destruction study allows 1,200 open pieces on a
  desktop. Open only the storeys the player can see. Drop the rest as big
  sections, with the furniture swapped for rubble.

**What others found:**

- **The Finals** builds full interiors from rules. Floors come from storey
  height, and rooms carry tags such as living room [S][FIN]. Its developer says
  a solver works out the load on each link [X].
- **Red Faction: Guerrilla:** artists had to act as structural engineers, or
  their buildings fell as soon as they were placed [S][RFG].
- **Teardown** has no load check. A house can hang from one small cube [X].

**A bonus:** jammed doors are a real warning before a collapse. The structure
study found it in a real case. When a building is overloaded, its doors stick.

## 5. Interiors that make the city more vertical

**The inside of a building is the best way up.** Real cities prove it:

- **Baixiangju** has one level public passage through six towers. It is 132 m
  long. With street doors at three heights, nobody climbs more than nine
  storeys to a street ([Chongqing study](chongqing-buildings.md)).
- **The Walled City** had a second street indoors, about 174 m through 14 of 19
  surveyed buildings. To one tenth-floor flat it was 90 m and 5 floors that way,
  against 135 m and 10 floors by the lane
  ([structure study](kowloon-structure.md)).
- **Hopewell Centre** has its front door on the ground and its back door on the
  17th floor ([Hong Kong study](hong-kong-vertical.md)).

**Six pieces to use:**

| Piece                | What it does                                    |
| -------------------- | ----------------------------------------------- |
| Two-street lobby     | Lower door on one street, upper door on another |
| Level passage        | A street indoors, through 3 to 6 blocks         |
| Knocked-through wall | A home in one block opens into the next         |
| Back stair           | Quiet way up, reached through a kitchen or shop |
| Tall hall            | Three storeys high, to climb and fight in       |
| Roof door            | Every stair ends on a roof you can leave from   |

**Rules** [E]:

1. The ten route interiors each have two doors on two different levels.
2. Never more than nine storeys from any open room to a street.
3. A main route never depends on one building, since buildings can fall.
4. Change something every storey: light, sound, smell or trade. One flight of
   stairs should feel like a new place.

**What makes a room worth entering.** Every interior gives at least one:

| It gives  | Example                                             |
| --------- | --------------------------------------------------- |
| Route     | A fish tank hides the window to the next roof       |
| View      | The one flat that looks down the hollow tower       |
| Fight     | A noodle press with a gang behind the drying racks  |
| Gear      | One umbrella in forty is oiled silk                 |
| Person    | A hidden master, or a side story                    |
| Secret    | An appointment book that names a company man        |
| Rest      | A bed, a meal, a flat to buy                        |
| Tool      | A radio tuned to the patrol                         |

**Let players read the outside.** A lit doorway, a sign or a row of shoes should
say what is inside before they enter.

## What to do next

1. **One street, 50 m long.** Three open interiors, two counters, ten closed
   fronts and a wall of windows. Run the five-minute door test on it.
2. **One fight room of each size,** with real furniture and enemies. Settle the
   door, stair and dodge rules there.
3. **Grey pass:** place all 1,000 interiors as empty boxes of the right size.
   Check the mix, the ten-second rule and the routes.
4. **First district:** write its 40 sheets. This sets the true cost.

**The build should refuse a city when:**

- something that looks like an open door has no room behind it;
- a room has no way in, or an object blocks a door or stands in a wall;
- a fight room is under its least size, has one way out, or has a post in it;
- a stair has a solid middle;
- two rooms score over 0.5 alike;
- a sheet has a line missing;
- a district's mix, or the ten-second rule, is broken;
- a piece has no bay.

## Decisions only the owner can make

1. **When a building falls in the story, are its rooms and people gone for
   good?**
2. **Do street counters count towards the 40?** I recommend no. They are quick
   to make and keep streets busy.
3. **May a broken wall show plain floors and rubble** where no interior was
   planned? I recommend yes. Otherwise every storey near an explosion needs a
   designed room.

## What I could not confirm

- **How a fight feels.** The camera tests had one hero and no enemies.
- **How GTA 6 marks its closed doors up close.** I only have the map colours.
- **Any phone or laptop speed.** Tests ran on the development computer. The
  "phone" rows are the same computer with its processor slowed six times.
- **Speed with finished art, people, shadows and sound.** The rooms were boxes.
- **The GTA 6 count.** It is by fans, and its credit is disputed.
- **How GTA 6 and Cyberpunk 2077 hide loading,** or the share of Cyberpunk's
  buildings that open.
- **Every item marked [X].** I saw only a search excerpt of the page.
- **Typical flat sizes across Chongqing.** I have one complex, Baixiangju.
- **Official megabuilding floor plans.** The flat counts are from a fan copy.
- **The cost of a set piece,** and how long any rung takes to make.

## Sources

**Studies in this folder:** [LIFE] [Walled City life](kowloon-life.md), [KWS]
[Walled City structure](kowloon-structure.md), [HKV]
[Hong Kong](hong-kong-vertical.md), [CQB] [Chongqing](chongqing-buildings.md),
[NCD] [Night City measured](night-city-deep.md).

**Games**

- [GTA] <https://www.thegamer.com/gta-6-fan-counts-how-many-buildings-have-interiors/>
- [DAY] <https://playday.one/2026/11/25/gta-6-how-many-buildings-can-you-enter/>
- [GT2] <https://gamingbolt.com/gta-6-has-hundreds-of-little-interiors-to-explore-says-rockstar>
- [GT3] <https://www.gamingbible.com/reviews/gta-6-review-389961-20261117>
- [DOR] <https://lizengland.com/blog/2014/04/the-door-problem/>
- [LOC] <https://gamedeveloper.com/design/breaking-down-the-idea-of-the-locked-door>
- [CP1] <https://www.thegamer.com/cyberpunk-2077-unlocked-door-night-city/>
- [FO4] <https://dtf.ru/gamedev/3788796-modulnyi-dizain-fallout-4> (transcript of
  the 2016 GDC talk, in Russian)
- [SKY] <https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design>
- [SOD] <https://colepowered.com/?p=34642>
- [SO2] <https://pcgamer.com/games/sim/shadows-of-doubt-review>
- [SHE] <https://www.phantomriverstone.com/2022/08/dissecting-segas-shenmue-patent-magic.html>
- [DAG] <https://en.uesp.net/wiki/Daggerfall:Locations>
- [ACU] <https://www.ibtimes.co.uk/assassins-creed-unity-one-out-four-buildings-can-be-explored-says-creative-director-1464696>
- [WDL] <https://gamingbolt.com/watch-dogs-legions-world-will-have-dozens-of-fully-fleshed-out-explorable-interiors>
- [YAK] <https://80.lv/articles/like-a-dragon-devs-on-the-effective-reuse-of-kamuroch-map-assets>
- [HIT] <https://gamedeveloper.com/design/-i-hitman-i-dev-says-the-secret-to-expansive-level-design-is-spirals>
- [HI2] <https://gamedeveloper.com/design/mapping-out-the-subtle-social-cues-throughout-i-hitman-i-s-level-design>
- [DIV] <https://80.lv/articles/optimisation-of-content-and-levels-in-the-division>
- [SPI] <https://gamedeveloper.com/programming/interior-mapping-rendering-real-rooms-without-geometry>
- [FIN] <https://www.sidefx.com/community/making-the-procedural-buildings-of-the-finals-using-houdini/>
- [RFG] <https://www.cbsnews.com/news/red-faction-guerrilla-q-a>

**Methods and three.js**

- [PRO] <https://ar5iv.labs.arxiv.org/html/2206.06994>
- [TRE] <https://ar5iv.labs.arxiv.org/html/1211.5842>
- [WFC] <https://arxiv.org/pdf/2509.09919>
- [OAT] <https://ar5iv.labs.arxiv.org/html/2305.02131>
- [BAT] <https://threejs.org/docs/pages/BatchedMesh.html>
- [INS] <https://threejs.org/docs/pages/InstancedMesh.html>
- [REN] <https://threejs.org/docs/pages/Renderer.html>

The note on `BatchedMesh` draw calls comes from the source of the three.js
version this repo uses, 0.187.

**Real places**

- [LAU] Lau, Lai and Ho, Land Use Policy 76 (2018), 157 to 165:
  <https://repository.hku.hk/bitstream/10722/259448/1/Content.pdf>
- [LEG] <https://www.legco.gov.hk/research-publications/english/1718issh32-subdivided-units-in-hong-kong-20180626-e.pdf>
- [CHU] <https://en.wikipedia.org/wiki/Chungking_Mansions>
- [FIR] <https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/fs2011/partD7.pdf>
- [HGT] <https://www.legco.gov.hk/yr98-99/english/panels/hg/papers/a706e.pdf>
- [CYD] <https://www.chinawriter.com.cn/n1/2021/0714/c404019-32157079.html>

**Search excerpts only [X]:** reviews of Phantom Liberty (Prima, VGC, Kotaku),
Deus Ex: Mankind Divided and Teardown (PC Gamer), Dying Light 2 (HotHardware),
Gears of War's doors (GamesRadar), Assassin's Creed Unity (Game Informer, The
Arts Desk, Kotaku), Starfield (Steam forum), Fable (GamesRadar and release date
reports), a Daggerfall forum post, and Embark's talk proposal for The Finals.

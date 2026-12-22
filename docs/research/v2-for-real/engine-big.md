# Can the engine carry a very tall city that can fall down?

Investigation, 21 December 2026. No game code was changed. It builds on
[engine.md](engine.md) and follows [DECISIONS.md](DECISIONS.md).

**Marks.** **[M]** measured for this report. **[C]** read from the code.
**[R]** recorded earlier in this repo. **[S]** an outside source, listed at the
end. **[E]** my estimate.

**How far to trust the timings.** They come from one top-end Mac that was also
running other heavy jobs, so spikes may be too high. "Half speed" and "quarter
speed" mean Chrome slowed the processor by 2 or 4. That stands in for a normal
laptop and a phone. **No real phone and no ordinary laptop was tested.**

## The answer

**Yes. Ten walkable levels on one vertical line will run, and buildings can
really fall.** The hard limits are frame time and phone memory, not height.

| Per vertical line       | Laptop | Phone | Stretch, both |
|-------------------------|-------:|------:|--------------:|
| Walkable levels         |     10 |    10 |            20 |
| Of those, full detail   |      5 |     3 |             – |
| Levels only seen        |     20 |    15 |    40 laptop, |
|                         |        |       |      30 phone |

All [E]. They rest on 20 levels walked by the real hero [M] and on a drawn
20-level test city [M].

1. **The 25% cap on stacked floor is not real.** `engine.md` only suggested it, and
   a later document repeated it as a limit. Today's city is 45% stacked, with
   up to 6 floors in one column [M].
2. **Height is nearly free for physics, camera and falling.** At 20 levels the
   hero, camera and physics cost the same as at one [M].
3. **Height is cheap to draw, because floors hide floors.** From a street, about
   25 of 608 city blocks of 64 m show. With twice the levels it is 28 [M].
4. **Collapse works.** In the prototype an explosive removes a tower's feet. The
   street on its roof and the bridge fall with it, and the neighbour stands. A
   floating building is refused by the check, and falls as soon as physics
   starts [M].
5. **Collapse budget:** about 300 moving pieces on a laptop and 60 on a phone.
   Any building can fall. The whole city cannot fall at once.
6. **1,000 designed rooms are not the problem.** They cost little when only the
   near ones are loaded.

**What breaks first when everything is on together**

- **Laptop: the frame time of drawing plus collapse.** Both run on the same
  processor thread. Rooms add under 1 ms, even at quarter speed.
- **Phone: memory first, before collapse even starts.** The game already used
  1,683 MiB against a goal near 1,000 [R]. After that, drawing plus collapse
  breaks the frame time.

## 1. Where the 25% cap comes from

| Place                     | What it says                                  |
|---------------------------|-----------------------------------------------|
| `engine.md:254`           | "I suggest a cap of 25%"                      |
| `city-design.md:627`      | "the engine's cap is 25%"                     |
| Game code, tests, formats | Nothing. No check and no data limit found [C] |

The true fact behind it is small: a ground surface made from a height grid has
one height per point. That only matters for the hillside itself. Streets, decks,
roofs and rooms are separate solids.

**Nothing has to be lifted, and nothing breaks.** The real limits are these [C]:

| Limit                                | Where                    |
|--------------------------------------|--------------------------|
| 255 floors in one 0.5 m column       | `ground/flat-nav.ts:70`  |
| 655 m of height in a route file      | `ground/flat-nav.ts`     |
| 512 m cube, in 64 m cells            | `core/space.ts:8`        |
| Foes never plan a drop over 5 m      | `foes/nav.ts:65`         |
| Below the lowest street is "falling" | `ground/atlas.ts:48`     |
| Nothing lives below -12 m            | `core/safe-ground.ts:19` |

The story counts height from -250 to +250 m. Keep 0 to 500 m in the data and
only show the other numbers to the player.

The rule that should replace the cap: **every level names what holds it up.**

## 2. One plan file that cannot float anything

**The rule:** nobody writes a height, except for a street on the ground. All
other heights are worked out from what a thing rests on. A thing that rests on
nothing has no height, so it cannot be built.

```ts
buildings: { id, foot: [x0,z0,x1,z1], on, storeys | meets, mat, voids, doors }
streets:   { id, line, wide, on }           // on: ground, roof:x or span:x
spans:     { id, from, to, axis, at, wide, mat, piers: { every, on } }
lifts:     { id, in, bay, stops }
rooms:     { id, in, storey, bays, tall, for, doors }
```

`on` may be `ground`, `roof:<building>` or `pier:<span>`. A span's `from` and
`to` name a storey of a building, or a street. `meets` gives a building the
height of a street, and the file works out its storeys.

### Worked examples

I wrote all six and ran them through the check [M]. They are shortened here.

```ts
// roof street, with shops standing on the same roof
{ id: 'row',   on: 'ground',   storeys: 6, doors: ['low lane'] }
{ id: 'high street', on: 'roof:row' }
{ id: 'shops', on: 'roof:row', storeys: 2, doors: ['high street'] }

// one tower, lobbies on two streets 14 m apart on a hill
{ id: 'tower', on: 'ground', storeys: 30, doors: ['foot street', 'terrace'] }

// stacked flyover: the upper deck's piers stand on the lower deck's piers
{ id: 'lower', from: 'west@3', to: 'east@3', piers: { every: 15, on: 'ground' } }
{ id: 'upper', from: 'west@6', to: 'east@6', piers: { every: 15, on: 'pier:lower' } }

// atrium: a hole through 13 storeys, closed by the top one
{ id: 'mega', storeys: 14, mat: 'steel',
  voids: [{ bays: [3,2,7,6], from: 0, to: 13, why: 'atrium' }] }

// a train through a tower: a hole, and track that ends on its floors
{ id: 'tower', storeys: 20, voids: [{ bays: [0,2,4,4], from: 7, to: 9 }] }
{ id: 'track w', from: 'stop@6', to: 'tower@6', mat: 'steel' }
{ id: 'track e', from: 'tower@6', to: 'depot@6', mat: 'steel' }

// public lift: its stops are streets or storeys, its shaft is whole bays
{ id: 'coin lift', in: 'block', bay: [3,3], stops: ['low lane','5','high street'] }
```

| Example               | Pieces | Most loaded | Street heights      |
|-----------------------|-------:|------------:|---------------------|
| Roof street           |    208 |       230 t | 0 and 21 m          |
| Tower, two lobbies    |    720 |       825 t | 0 and 14 m          |
| Stacked flyover       |    340 |       440 t | 0, 10.5 and 21 m    |
| Atrium                |    912 |       263 t | 0 m                 |
| Train through a tower |    588 |       853 t | 0 m, track at 21 m  |
| Public lift           |    192 |       330 t | 0 and 42 m          |

### What the check refused

Ten broken plans, all refused with a reason [M]: a street on a missing roof, a
building on air, a roof street with its own height, two houses holding each
other up, a house wider than its roof, a flyover without piers, a pier over
nothing, an atrium too wide for concrete, forty storeys of brick, and a lift
shaft through a hole.

### What each piece must record

| Recorded                       | Used for                               |
|--------------------------------|----------------------------------------|
| What is directly under it      | Tracing load to the ground             |
| Its four neighbours            | Spans and overhangs                    |
| Weight                         | Load on every column                   |
| Material: span, overhang, load | Refusing what a real one could not do  |
| Building, storey and bay       | Rooms, routes, saves and far meshes    |

My material limits are placeholders. Use the ones in
[What stands and what falls](../vertical-cities/what-stands-what-falls.md).

### Rooms in the same file

About 1,000 designed rooms, about 40 a district. Every other floor is sealed.

- **A room is whole bays of one building.** The pieces that hold it up are the
  pieces the collapse check uses, so a falling bay takes its walls and tables.
- **With 5 m bays the smallest room is two bays.** One bay is 4.7 x 4.7 m clear,
  too small for the 4 x 6 m rule. A group fight needs 2 x 2 bays.
- **A door must name a street or a drawn room.** Otherwise the build stops.

The check refused each of these [M]: a room too small for its use, a door to a
room nobody drew, a room with no way in, two rooms in one bay, and a room above
the roof. A made-up city of 456 blocks, 94,848 pieces and 960 rooms took 97 ms
to check [M]. Its rooms filled 4% of the bays.

## 3. What ten and twenty levels do to each system

I stacked streets on a 64 x 64 m square, with houses, stairs and an open shaft.
Then I ran the game's own physics, route builder, hero and camera on it [M].

| Levels, gap | Route build | Route memory | Search | Bottom to top |
|-------------|------------:|-------------:|-------:|--------------:|
| 1           |      0.16 s |       1.1 MB | 0.2 ms |             – |
| 5, 8 m      |      0.78 s |       4.9 MB |  16 ms |          57 s |
| 10, 8 m     |       1.6 s |       9.7 MB |  22 ms |         130 s |
| 20, 8 m     |       3.3 s |      19.3 MB |  53 ms |         313 s |
| 20, 3 m     |       2.6 s |      19.2 MB |  56 ms |         178 s |

The hero reached the top every time. My simple pilot had to replan 20 times at
10 levels and 71 at 20. I did not look into why.

| System          | With 10 to 20 levels                                 |
|-----------------|------------------------------------------------------|
| Physics         | No change: under 0.01 ms a tick at rest [M]          |
| Hero and camera | No change: 0.01 and 0.1 ms [M]                       |
| Finding a floor | Never picked the wrong level, even 3 m apart [M]     |
| Routes          | Work, but memory and search grow with floor area     |
| Falling         | 152 m took 5.4 s. The hero lands stunned, unhurt [M] |
| Climbing        | Hook and jumps only. Wall-running is still to build  |
| Main map        | Handles stacked floors, but shows only named bands   |
| Small map       | Levels closer than 4.5 m look like one [C]           |
| Saves           | Work. The spot must be within 1 m of height [C]      |
| Foes            | See in 3D. They never plan a drop over 5 m [C]       |

**Must be fixed for this city**

- **Falling is harmless.** Past about 11 m, every fall ends the same way [C].
  Decide what a 100 m fall should do.
- **Routes for the whole city will not fit in one piece.** If streets cover a
  fifth of the square on ten levels, that is about 130 MB [E]. Split them into
  tiles. Plan long trips over streets, stairs and lifts first.
- **The hero still jams against walls on leaning ground**, as engine.md found.

**Code that looks only at x and z** [C]

| Where                                 | What goes wrong                   |
|---------------------------------------|-----------------------------------|
| `game/game.ts:403`                    | Picks a stop on the wrong level   |
| `game/passing.ts:37, 66, 86`          | Same, for train cars and stops    |
| `town/game.ts:182`                    | People stare at another level     |
| `foes/dens.ts:150, 152`               | Foes above block a spawn below    |
| `look/showers.ts:1`                   | One roof per column stops rain    |
| `look/paving.ts:58`                   | One wet mirror surface at a time  |
| `look/street-light.ts:27`             | Light grid too coarse at 500 m    |

The light grid would need cells of about 5.4 m to cover the cube [E]. Move a
smaller grid with the player; `look/lamps.ts:178` already can.

Lifts and trains already run in the game with many stops [C]. Only the plan
format was missing. I found no moving escalator; one file mentions them.

## 4. Drawing it, memory and load time

### Far levels: join them, then hide what cannot be seen

The same made-up 500 m city, drawn five ways, at quarter speed [M]:

| Way                        | Draws | WebGPU time | WebGL2 time |
|----------------------------|------:|------------:|------------:|
| One mesh per building part |   599 |      9.9 ms |      7.2 ms |
| Same, in render bundles    |     – |      4.5 ms |     no gain |
| One joined mesh a cell     |   157 |      2.2 ms |      2.2 ms |
| `BatchedMesh`              |   603 |      1.3 ms |      1.1 ms |
| One instanced box          |     2 |      0.5 ms |      0.1 ms |

**Recommendation: one joined mesh per 64 m cell, plus a list, made at build
time, of the cells that can be seen from each place.** Joined cells are simple,
work on both backends, and one cell can be rebuilt when a building falls.

| From a street, looking around | 10 levels | 20 levels |
|-------------------------------|----------:|----------:|
| Cells in the city             |       608 |       631 |
| In the camera's view          |       115 |       118 |
| Really visible, average       |        25 |        28 |
| Really visible, worst         |        48 |        63 |

All [M]. So a visibility list removes about three quarters of the far draws. The
two places it cannot help are the hollow tower and the view from the top.

- **Flat picture stand-ins are not needed** for plain blocks. A whole cell with
  ledges is only about 560 triangles [M].
- **Occlusion queries** exist in both backends of the installed three.js [C].
  They need their own draws, so use them last.
- **A trap:** a buffer marked `DynamicDrawUsage` is sent again every frame. That
  alone cost my prototype 12 ms at quarter speed [M].
- **Shadows double the cost.** 599 draws became 1,163 [M].

### Frame budget with ten levels

Draw calls and thousands of triangles. All [E].

| Part                       | Laptop      | Phone     |
|----------------------------|------------:|----------:|
| Near walkable, to 64 m     | 190 / 1,500 | 120 / 500 |
| Far walkable, 64 to 150 m  |    40 / 300 |  25 / 100 |
| Look-only cells            |    50 / 100 |   25 / 30 |
| Rooms in view              |    25 / 150 |   15 / 70 |
| Falling and fallen pieces  |    10 / 300 |   5 / 100 |
| **Total**                  | 315 / 2,350 | 190 / 800 |

Today the laptop reaches 337 draws and 2.3 million triangles at its busiest 5%
of frames, and the phone version 212 and 0.99 million [R].

### Memory and load

| Item                                       | Cost             | Mark |
|--------------------------------------------|------------------|------|
| One fixed collider                         | about 3.3 KB     | [M]  |
| Today's 15,840 colliders                   | about 52 MB      | [E]  |
| One room of 2 x 2 bays, about 32 colliders | about 105 KB     | [E]  |
| 40 rooms, one district                     | about 4 MB       | [E]  |
| All 1,000 rooms                            | about 105 MB     | [E]  |
| Routes                                     | 71 bytes a floor | [M]  |
| One structural piece, as an object         | 543 bytes        | [M]  |
| The same, packed in arrays                 | about 40 bytes   | [E]  |

- Load the near cells only. Today's hand-built city keeps **everything** loaded
  and bypasses the streaming code (`ground/city.ts:103`) [C]. Change that first.
- Building all routes for the city should take 20 to 50 s at build time, and
  about 5 MB of files. Send them by district [E].
- Building the structural graph takes 24 ms for 120 houses [M].

## 5. Rooms while the game runs

I made every storey of a 12-storey block furnished, which is far more than the
new target. The real hero walked from the street to a flat at the top in 30 s,
without replanning [M].

| Step, one 20 x 20 m storey            | Time            |
|---------------------------------------|----------------:|
| Work out its parts                    |         0.02 ms |
| Add about 120 colliders               |   0.2 to 0.7 ms |
| Remove them                           | 0.01 to 0.04 ms |
| Work out walking routes               |     about 23 ms |

All [M].

- **Add one storey a frame** when the player is about two storeys or 30 m away.
  Remove it at twice that. No loading screen is needed.
- **Never work out routes during play on the main thread.** Ship them with the
  room.
- **A floor nobody designed has no door.** If a blast opens one, show bare
  plates, columns and rubble.
- **The camera** sat about 2.3 m behind a hero standing in a 5 x 5 m room, and
  2.4 to 3.0 m while walking, against the usual 4.3 m. In doorways and corners
  it fell below 1 m for moments [M]. The [interiors study](../vertical-cities/interiors.md)
  measured this more fully. Its minimum sizes are what the check should enforce.

## 6. A city that can fall

### One graph, used twice

The build check and the running game call the same function on the same pieces.
It goes up once to find what still has support, and down once to add up load.
There are no repeated guesses, so the cost is known before it runs.

| City                | Pieces  | Whole city | One blast      |
|---------------------|--------:|-----------:|---------------:|
| 25 houses           |   7,244 |     0.6 ms |        0.08 ms |
| 120 houses          |  35,592 |     2.7 ms |        0.01 ms |
| 1,600 houses        | 474,640 |      34 ms |        0.01 ms |

All [M]. Finding which buildings to look at took 13 ms in the biggest city, so
keep a ready list per building.

**Does it drop exactly what depended on the support?** I fired 300 random blasts
and compared three answers: the quick one, the full one, and a second version
written the slow way. They agreed every time [M].

### The most important number: spare strength

How much more than its normal load each column can carry. A 16-storey house of
256 pieces loses part of its ground floor. Does the rest stand? [M]

| Spare strength | Corner bay | One side | Half     |
|----------------|-----------:|---------:|---------:|
| 1.2 times      | falls      | falls    | falls    |
| 1.6 times      | falls      | falls    | falls    |
| 2 times        | stands     | stands   | falls    |
| 3 times        | stands     | stands   | stands   |

**Use 2.** A corner blast then scars a building, and a real demolition brings it
down. This answers the warning in the interiors study that the check was too
fragile. A weak building in the story can simply be given 1.2.

### How a building comes apart

| Kind                | Piece                | It breaks into                |
|---------------------|----------------------|-------------------------------|
| Concrete tower      | 5 x 5 x 3.5 m bay    | Floor plate, column, walls    |
| Steel megabuilding  | 5 m bay, wide spans  | Ring sections, then bays      |
| Brick or roof house | One room             | Walls and a roof sheet        |
| Bridge, flyover     | 5 m of deck, a pier  | Whole sections only           |
| Stair, room, shop   | Belongs to its bay   | Goes with the floor plate     |
| Lift                | Its shaft bays       | The car stops, then falls     |
| Hill, rock, tunnel  | Never breaks         | –                             |

Only the concrete, brick and bridge rows were tried. The rest are [E].

| Stage     | What happens                                                   |
|-----------|----------------------------------------------------------------|
| Whole     | One collider and one shared mesh                               |
| Opened    | On the first hit it becomes its pieces, still standing         |
| Falling   | Unsupported pieces fall in lumps of 2 x 2 x 2 bays or more     |
| Breaking  | A hard landing splits lumps into bays, then plates and walls   |
| Asleep    | Still for a moment, or 25 s old: it becomes a fixed shape      |
| Joined    | A quiet heap becomes one mesh and a few colliders. Not built   |
| Gone      | Past the limit, the oldest small pieces go, hidden by dust     |

### Two rules I learned from the pictures

1. **Nothing waits its turn in the air.** Queueing pieces kept the frame rate,
   but half a tower hung in the air for five seconds. When busy, drop **bigger
   lumps**, not later ones. The longest hang fell to 0.1 to 0.25 s.
2. **A lump hit hard enough to break must be remembered.** Otherwise buildings
   sag into upright slices and freeze like that.

### Spreading to the neighbours

Falling debris really does break other buildings. Three things limit it: spare
strength, a minimum force before a piece breaks, and a cap on how many extra
buildings one blast may take. I used three on a laptop and one on a phone.

### Cost

| Test, all [M]                               | Moving | Work, busy frame |
|---------------------------------------------|-------:|-----------------:|
| One tower, full speed                       |    371 |           2.4 ms |
| Six towers at once, no limits               |  4,828 |            48 ms |
| Six towers, limit 700                       |    986 |            10 ms |
| One tower, phone limits, quarter speed      |    230 |            13 ms |

"Busy" means 95% of frames are quicker. With no limits, 60 frames a second held
to about 2,000 moving pieces on this Mac.

| Limit                         | Laptop | Phone |
|-------------------------------|-------:|------:|
| Moving pieces, to start       |    300 |    60 |
| Moving pieces, best case      |    700 |   100 |
| Rubble pieces kept            |  1,500 |   300 |
| Pieces let go each tick       |     40 |    12 |
| Lumps broken each tick        |     12 |     4 |
| Extra buildings one blast may |        |       |
| take                          |      3 |     1 |

The limits are soft: my tests went 10 to 65% over them before settling.
The game should lower the limit by itself when a frame runs late. At 700 pieces
and half speed, one physics tick no longer fitted. The game tried to catch up,
and busy frames went to 52 ms [M]. At 300 to 400 they stayed under 11 ms [M].

### Everything a fall touches

| Part        | What must happen                                             |
|-------------|--------------------------------------------------------------|
| Streets     | Each belongs to a roof or a span, and falls with it. Tested  |
| Routes      | Mark every floor of a lost piece closed at once. Rebuild     |
|             | that tile in the background when the heap is still           |
| Climbing    | Hook points must name their piece, and go with it            |
| People      | Those above ride it down as loose bodies. Tested, simply     |
| The hero    | Rode the tower down and could still walk. **Standing under   |
|             | it only nudged him.** Crushing must be added                 |
| Lifts       | Stop the car, close the stops, warn riders                   |
| Saves       | One bit a piece. About 26 bytes for a 13-storey block [E]    |
| Far meshes  | Rebuild that one cell, 0.04 to 0.2 ms [E]                    |
| Reset       | Whole city back in 3 ms in the small test [M]                |

- Today's route data cannot be patched, because it is one fixed set of arrays
  (`ground/flat-nav.ts`) [C]. Tiles are needed here too.
- Today's physics uses one body a cell (`core/physics.ts:102`), and has no loose
  bodies at all [C]. Give each building its own body.
- **For other players later:** save and send which pieces were lost, never where
  the rubble lies. Changing the limits changed which neighbours fell [M], so one
  machine must decide.
- Thin plates can pass through floors after a long drop. The
  [destruction study](../vertical-cities/destructible-worlds.md) measured it and
  has a fix. My prototype did not include it.

### Story collapses

A fight inside a falling block should **not** use loose pieces. Move two or three
large sections along a designed path, as the lifts and trains already move. Let
loose debris fall around them. This is untested, and it is risk 3 below.

### Keeping the weapon away from players

Use a build setting, not a web address option or a hidden key. The page already
exposes a debug handle in every build (`world/page.ts:415`) [C], so the weapon
must not hang on that.

I built a tiny page both ways. The normal build contained no trace of the weapon.
The developer build had it in a separate file [M]. Add a test that searches the
finished build for the weapon's name and fails if it finds it.

### What is ruled out, and what the whole city would need

- **Ruled out:** the whole city loose at once, bricks and splinters as bodies,
  and more than one or two buildings falling together on a phone.
- **All 1,600 buildings in one go** would need about a million moving pieces or
  more [E]. That is thousands of times the laptop budget.
- **The honest way to do it:** the graph decides everything in 34 ms. The nearest
  three to six buildings fall for real. The rest sink into dust and swap to a
  rubble mesh. It would look like a wave crossing the city. Not built.

## 7. Ten levels, rooms and collapse together

I added one load at a time [M]. The "street" is simple boxes with the right
number of draws and triangles. It is much lighter on the processor than the real
game. "Rooms" means 12 fully furnished storeys on the laptop and 4 on the phone,
more than the new target needs. Times are for a busy frame, in ms.

| Added so far        | Laptop | Half speed | Quarter speed |
|---------------------|-------:|-----------:|--------------:|
| Limit used          |    700 |        300 |           100 |
| Street              |    2.4 |          – |             – |
| + look-only levels  |    3.1 |          – |             – |
| + rooms             |    3.2 |        2.6 |           4.8 |
| + a building falls  | 6 to 10 |       7.8 |          17.6 |
| + the next blast    | 5 to 13 |      10.1 |          12.2 |

The next blast took three more buildings on the laptop and one on the phone. At
quarter speed with a limit of 60, the last two rows were 13.9 and 10.8.

**Now add the real game.** Issuing its draws alone took 8.9 ms on the laptop and
6.8 ms for the phone version, both on a fast Mac [R].

| Device, all [E]          | Game draws | Collapse and rooms | Limit |
|--------------------------|-----------:|-------------------:|------:|
| This Mac                 |       9 ms |            4 to 10 |  16.7 |
| Laptop at half speed     |      18 ms |             5 to 8 |  16.7 |
| Phone at half speed      |      14 ms |                  5 |  33.3 |
| Phone at quarter speed   |      27 ms |                  9 |  33.3 |

- **This Mac** just fits.
- **A laptop at half speed misses 60 frames a second before collapse is added.**
  Draw work must come down, or it runs at 30.
- **A good phone fits. A slow one does not**, once a building falls.

So cutting the cost of issuing draws matters more than anything about height.
Running the debris in its own thread is the next step if that is not enough. I
have not tried it.

## 8. The three biggest risks

| Risk                                | Smallest test                       |
|-------------------------------------|-------------------------------------|
| **1. Frame time.** Draws and        | One 64 m block with ten levels in   |
| collapse share one thread           | the real renderer. Drop one tower   |
| **2. Phone memory.** Already well   | Same block, 40 rooms loading and    |
| over the goal                       | unloading for ten minutes           |
| **3. Fighting inside a falling      | One three-storey section on a path, |
| building.** Nothing like it exists  | 60 m down, with one foe and one     |
|                                     | room                                |

**The one phone test that settles most of it.** Run tests 1 and 2 as a single
page, in Safari on a real iPhone and in Chrome on a mid-range Android phone. It
passes if:

- it holds 30 frames a second, with 99% of frames under 50 ms
- the page never reloads in ten minutes
- one falling tower does not push any frame past 100 ms
- the last minute runs as well as the first, to catch heat

The only real phone reading so far is a small scene of 47 draws. It held 60
frames a second on WebGPU and 35 on WebGL2 [R].

## 9. Order of work

1. The plan file, the check and the shared graph. The rough grey city needs them.
2. Load by cell, one body per building, routes in tiles, rooms by storey.
3. Joined far cells and the visibility list. Cut the cost of the real draws.
4. The phone test above, **before** any district is finished.
5. Collapse, with spare strength 2, the lump rule, crushing and saves.
6. The falling section for the story.

## 10. Not tested

- Any real phone, any ordinary laptop, Safari, heat, or a ten-minute run.
- The real game's art, lights, people and foes with any of this. The test cities
  were plain boxes.
- Memory with ten levels in the running game.
- Routes after a collapse, foes near one, and loading cells while one happens.
- Crushing, dust, sound, and joining rubble into one mesh.
- Collapse of steel, atrium and flyover pieces. They passed the check only.
- Real strength. The graph is a game rule, not engineering.
- Two weaknesses of the graph: a hall that spans both ways is judged on one
  direction at a time, and nothing tips over by itself. Tilting comes only from
  physics after pieces are loose.

## Sources

- three.js: [BundleGroup](https://threejs.org/docs/pages/BundleGroup.html) (no
  gain on WebGL2), [BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html).
  Upload and occlusion behaviour was read in the installed 0.187 source.
- NVIDIA Blast [stress solver](https://archive.docs.nvidia.com/gameworks/content/gameworkslibrary/blast/1.1/api_docs/files/pageextstress.html):
  the same idea of pieces and links, solved by repeated passes.
- Rapier: [contact force events](https://rapier.rs/docs/user_guides/javascript/advanced_collision_detection_js),
  used to decide what breaks.
- Recorded frame costs: [PERFORMANCE.md](../../v2/astra/PERFORMANCE.md) and
  [SPIKE-WEBGPU.md](../../v2/SPIKE-WEBGPU.md).

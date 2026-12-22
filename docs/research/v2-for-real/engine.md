# V2 Nine Dragon City, for real: what the code must do

21 December 2026. Engine part of the plan. The repo was only read. Experiments
ran in a scratch copy of it.

**V** means verified: read in the code, or measured. **I** means inferred.
"Today's city" is the Stack, the city the game opens by default.

## The answer in short

1. Today's streets float because the code makes them float. The mass is cleared
   at least 2 m below every street, then rounded out to 5 m cells
   (`docs/v2/stack-plan.mesh.mjs:119`). Measured: **89% of street area has 3 m
   or more of air directly under the slab.** No further carving fixes that.
2. The support check passes this. It lets each storey step out one more bay
   with no limit. Some cells are carried up to 100 m sideways, stair-fashion.
3. Build a new city from one authored file in which only the ground and the
   streets have heights. Buildings have a footprint and a number of storeys.
   Their base comes from the ground, so a floating building cannot be written.
4. The existing physics, nav bake, map tracer and hero already accept this. A
   100-line scratch hill with 5 streets, 4 hairpins, 4 stairs and 100 buildings
   went through all of them, and the real hero walked it bottom to top.
5. That test also found a fault that any hillside will hit: **the hero jams
   against a wall when the ground leans towards it**, on slopes as gentle as
   3%. Fix it first.
6. Do not port the old missions. Freeze the live city, build the new one behind
   a flag, move systems and only the pockets the new story uses, then switch
   and delete the old city and old missions together.
7. One tenth of the memory is not reachable. An empty three.js page already
   uses more than one tenth of the original figure.

## 1. How the city is made today

| Step | Source | What it does |
|---|---|---|
| Authored | `docs/v2/stack-plan.data.mjs` | Open space as rectangles |
| Joined | `stack-plan.model.mjs:25-68` | 353 pieces, gates, rail |
| Mass | `stack-plan.mesh.mjs:66-179` | Random towers, minus streets |
| Checked | `stack-plan.check.mjs` | Its own 1 m solid model |
| Walked | `src/ground/stack.ts`, `edges.ts` | Plates, ramps, stairs, rails |
| Carved | `cityscape/faces.ts:63-188` | 5 m cells, cuts, `seat()` |
| Drawn | `skyline.ts`, `relief.ts` | Faces and balconies of the mass |
| Undersides | `cityscape/structure.ts` | A thin soffit under each floor |
| Collision | `stack-shell.ts`, `city.ts:49-51` | Boxes from the carved mass |
| Nav | `ground/bake.ts:10`, `feel.ts` | Rays on a 0.5 m grid |
| Map | `src/ui/map-shape.ts` | Traced from the nav file |
| Light | `skyline.ts`, `look/lamps.ts` | Baked from the mass and lamps |
| People | `src/town/stack-lives.ts` | Floor id plus fraction |

All rows V. The data file says it plainly: "A volume is open space cut out of a
city that is solid: what is not listed here is houses." Nothing in it says what
a street rests on.

### Where the truth splits

- **Three models of what is solid.** The checker's 1 m grid, `makeMass`'s 5 m
  blocks, and the 5 m skin after `faces.ts` has cut and patched it. About 29
  hand-written `fill(...)` calls sit in `faces.ts:128-168`. (V)
- **Walkable floors know nothing of the mass.** `StackCity` lays its plates
  from the plan. The mass arrives as a separate argument (`stackMass()`). (V)
- **Nav never sees the buildings.** It bakes from `city.streets`, which leaves
  the mass out (`city.ts:28-30`, `bake.ts:10`). A route can pass through a
  building and no bake will object. (V)
- **Undersides, rails and channel banks are separate again**, with about 15
  special cases by floor id in `edges.ts:69-206`. (V)

### Why that floats

`stack-plan.mesh.mjs:119` clears a box round each floor, from 2 m under the
slab to at least 7 m above it. Partly covered 5 m cells go too. `structure.ts`
then draws a 0.25 m ceiling on the underside, so a slab in mid-air looks
finished.

Measured on 46,051 m² of street, sampled each metre (V):

| Air directly under the slab | Share of street |
|---|---:|
| None, it bears | 4.9% |
| Under 3 m | 5.7% |
| 3 to 6 m | 42.3% |
| 6 to 12 m | 14.5% |
| 12 to 25 m | 21.7% |
| Over 25 m | 10.8% |

The sample counts collision and masonry. It leaves out rotated and draw-only
parts, so some of the shallow air has a drawn beam in it.

The mass has the same fault. `seat()` (`faces.ts:169-188`) accepts a cell one
bay out from a neighbour that bears on the storey below. The next storey may do
it again. Of 762,600 cells, 23,269 are carried 10 m or more sideways and 6,110
are carried 25 m or more. The longest path is 100 m. The test repeats the same
rule (`tests/stack-skyline.test.ts:18-31`), so it is green. (V)

The city structure plan marks this work "Done" on the strength of "one
connected mass, zero cells failing the rule". That is true and does not answer
The owner's complaint.

## 2. What is tied to today's coordinates

### Counts

I parsed 934 files and counted literal positions and position comparisons.
It is a heuristic. It undercounts `cityscape`, where positions are often call
arguments. (V as a count)

| Live game | Files | Positions | Comparisons |
|---|---:|---:|---:|
| `places/stack` | 28 | 463 | 17 |
| `cityscape` | 40 | 180 | 18 |
| `ground` | 3 | 139 | 0 |
| `chapter` (missions) | 28 | 135 | 43 |
| `town` | 3 | 69 | 0 |
| `game` | 7 | 42 | 1 |
| `look` | 10 | 26 | 5 |
| `ui`, `audio`, `combat`, `scene` | 9 | 28 | 1 |
| **Total** | **128** | **1,082** | **85** |

`town` leaves out 184 positions in `town/places.ts`, which serve only the old
Sunny City (`settle-worker.ts` picks by `data.stack`). About 30 of the `game`
positions are in `moments.ts`; I did not settle which city they serve.

Other ties (V):

- The vertical constant `SQUARE_Y` is used 240 times in 76 files.
- 83 of 109 `cityscape` files import today's plan or places directly.
- 106 test files hold literal positions or comparisons.
- 14 film scenes have an `origin`. Everything inside them is local.
- Six outlook cameras are literal (`chapter/outlooks.ts:14-20`).
- One save checkpoint is literal: `x 40, y 190, z 48` (`game/save.ts`).

### The rigid move, tried

I raised the whole city 5 m by changing `SQUARE_Y` in the scratch copy. This is
the easiest possible move: the one axis that has a shared constant.

| Suite | Passed | Failed |
|---|---:|---:|
| As it is | 3,090 | 0 |
| City 5 m higher | 2,972 | 118, in 43 files |

A sideways or turned move has no shared constant at all, so it would be
worse. (I)

### Is there a local frame today?

Partly. Four useful pieces exist, none of them for districts:

| Piece | Where | Moves with a pocket? |
|---|---|---|
| Room frame with turns | `places/stack/backrooms.ts` `local()` | Yes, 5 rooms |
| Film origin and yaw | `scene/data.ts` `origin`, `aboard` | Yes |
| Named roles | `quests/types.ts:1`, `game/where.ts` | Yes |
| Floor plus fraction | `atlas.ts` `onFloor`, `RESIDENTS` | If the id survives |
| `world([x,y,z])` | `atlas.ts:16` | No, it only adds height |

**Survives a move:** quest roles, doors made from gates, the map, the nav
format, residents, films, saves. A save stores a hash of the district shape and
falls back to the named place when it changes (`game/save.ts`, `shapeOf`,
`settleIn`).

**Breaks:** mission set pieces, fixed cameras, street decoration, neighbours'
rounds and errands, scenery draw zones (`game/scenery.ts`), and tests of any of
these. `hawk.ts`, `market.ts`, `escape.ts` and `shan.ts` even decide mission
progress by comparing raw x, y or z.

### Story content against reusable systems

`src/chapter` is 10,253 lines. By file (V for the lines, my sorting):

| Part | Lines | With a new story |
|---|---:|---|
| Script, campaign, films, shots | 1,770 | Replace |
| Scene hands and props | 673 | Mostly replace |
| Mission mechanics, 21 files | 4,464 | Replace or re-stage |
| Contracts, hunts, scene camera, shops | 1,509 | Adapt |
| Not sorted | about 1,840 | Case by case |
| **Voices**, 1,646 takes, 39 MB | – | Re-record |

Systems that carry over, about 3,050 lines: quest log, scene player and score,
shots, subtitles, mouth tracks, speech, saves, nav, mover, camera. The voice
and lip-sync tools carry over too.

The story does leak into the engine, and that is the real cost of a rewrite:

- `quests/types.ts` lists every scene and activity id as a type.
- `quests/log.ts` has special cases for `the-last-car` and `carriage-three`.
- `game/save.ts` imports about 17 readers from single missions.
- `game/game.ts` calls about 12 missions by name; `chapter.ts` builds about 24.
- `dialogue.ts` keeps a hard list of lines spoken over a speaker.
- 51 files outside `src/chapter` import from it, 30 of them in `cityscape`.
- 56 test files import mission code, 7,831 lines in all.

**Cost of a rewritten story in code: L.** Script and films are data and go
cheaply through the player that exists. The cost is new mission mechanics and
their tests. One M-sized job comes first: a story pack that registers its own
scenes, activities, save fields and checkpoints, so the engine names no
mission. Without it the next rewrite costs the same again.

## 3. Target: one source, and floating cannot be written

One authored file per city, `src/hill/plan.ts`:

| Entry | Has | Does not have |
|---|---|---|
| Ground | Height points, ridges, valley | – |
| Street | Line with heights, width, kind | A level or a slab |
| Building | Street, side, frontage, depth, storeys | **Any height** |
| Bridge or deck | Two named ends it rests on | Free ends |
| Room or tunnel | The building or slope it is in | A position in air |
| Pocket | Origin, quarter turn, contents | World positions |

One compile step, in order: solve the ground so it meets every street; raise
each building from the lowest ground under its footprint; build bridges between
their two ends, adding piers when the gap is long; cut rooms and tunnels inside
their hosts. The same result feeds everything:

| Consumer | Receives |
|---|---|
| Physics | Ground triangles, building boxes |
| Nav bake | The same, **buildings included** |
| Map | Traced from nav, as now |
| Drawing | Ground, walls and shells from the same shapes |
| Camera | Building boxes |
| Missions and people | Names on streets, buildings and pockets |

A building with no height field cannot float. A bridge without two ends does
not typecheck. **The remaining gap** is decoration: a pocket can still place a
raw box. So the compile rejects any solid part with no chain of contact to the
ground, and pockets may only add parts to a named host.

Upper storeys may step out over the street by at most 1.5 m in total, not per
storey.

### What the scratch hill showed

Existing code took it unchanged: `Place`, `feel()`, `FlatNav`, `pieces()`,
`Mover`. Ground triangles already pass through physics
(`core/place.ts:18`, `core/physics.ts:77-83`). (V)

| Scratch hill, 260 × 260 m, 94 m climb | 2 m grid | 1 m grid |
|---|---:|---:|
| Ground triangles | 33,800 | 135,200 |
| Solve the ground | 0.06 s | 0.2 s |
| Nav bake | 6.5 s | 6.5 s |
| Nav file | 634 KB | 631 KB |
| Hero up the stairs | 35 s | 34 s |
| Hero along the nav route | 58 s | 58 s, after the fix below |

Use a 2 m grid. Before the fix the main walk jammed at 1 m in every run and at
2 m in one of two.

One limit: a ground surface has one height per point, and 47% of today's
walkable footprint has two or more levels. In the new city every upper level
must be a named bridge, deck, roof or tunnel. I suggest a cap of 25%.

### By file

| Keep | Why |
|---|---|
| `core/*`, `actors/*`, `scene/*`, `audio/*` | Not city-specific |
| `ground/feel.ts`, `flat-nav.ts`, `bake.ts` | Bake must take all solids |
| `ui/map-shape.ts` | Traces whatever nav it gets |
| `ground/city.ts` (`HandCity`) | The socket the new city plugs into |
| `quests/log.ts`, `game/save.ts` | After the story pack split |

| Adapt | Change |
|---|---|
| `core/place.ts` `PlaceGeo`, `cutPlace` | Carry ground triangles |
| `places/stack/backrooms.ts` `local()` | Becomes the pocket frame |
| `game/where.ts` | Resolve names through pockets |
| `town/stack-lives.ts` | Streets and fractions only |
| `cityscape/*` decoration | Re-host piece by piece, or drop |
| `tools/ground.ts:27` | Cache key from imports, not a list |
| About 50 "is it the Stack" checks | Split "which city" from "which rules" |

| Delete | When |
|---|---|
| `src/city`, most of `src/world` | First. Old generated city |
| Six old `src/places/<district>`, `sunny*` | First. Sunny City |
| `docs/v2/stack-plan.*`, `stack/geometry.json` | At the switch |
| `ground/stack*.ts`, `atlas`, `edges`, `channel` | At the switch |
| `cityscape/faces.ts`, `structure.ts` | At the switch |
| Old mission files, voices, tests | At the switch |

New code, small on purpose: `plan.ts`, `compile.ts`, `frame.ts`, `hill.ts` (a
`HandCity`) and one checks file.

## 4. Getting there without breaking the live game

There are already **three** cities in the code: the Stack, Sunny City
(`?stack=0`) and the generated one (`?old=1`). The build still bakes and ships
4.15 MB for Sunny. `?walk=1` opens the generated city, not the Stack. So the
first step removes two cities before one is added.

Some helpers in `src/city` (`geom`, `types`, `query`) are used by live code
and must move first. `look/placed.ts:17` also imports one old district.

| Stage | Live game | New city |
|---|---|---|
| A | Old city, frozen | `?place=hill`: grey, on the district page |
| B | Old city, frozen | `?hill=1`: the real game page, no missions |
| C | Old city, frozen | Pockets dressed, new opening playable |
| D | New city | Old city, old missions deleted, same change |

- **Stage A** is cheap. `src/places/page.ts` already runs the real movement,
  camera, input and rescue on a grey renderer. Its body is a grey stand-in.
- **Stage B** uses the real hero model, map and nav. "No missions" exists
  already: `game.chapter` is null when the city is not the Stack
  (`game.ts:191-193`). Give this flag no save, so it cannot touch the owner's.
- **Frozen** means crash and progress-blocking fixes only. No old mission is
  moved, re-staged or re-tested on the hill.

**Why this is not two copies of the game.** One page, one engine and one hero
serve both cities, and `HandCity` is the only fork. Rules to hold it there: no
`if (hill)` outside the opening code; no file copied, only moved; engine fixes
land once and serve both. All of it goes on `main` in small commits, since the
flag hides the new city.

**Pockets.** Move only places the new story or the city plan names. The five
backrooms already have a frame and are the cheapest. For each pocket: put it in
a frame, host its parts, delete its old literals from the new path, walk it.

**When the old city goes:** when the new opening plays through on the hill and
The owner has said the grey shape is right. Not when every old pocket has moved.

## 5. Checks that match what the owner sees

| Check | Fails when |
|---|---|
| Support | Any solid lacks a contact chain to the ground |
| Air under streets | Over 0.5 m of air, unless a named bridge |
| Side load | Anything reaches over 1.5 m from its support |
| Holes | A drop over 1 m has no rail and no declared use |
| Nav against buildings | A route point is inside a building |
| Real walk | The hero cannot walk every street both ways |
| Sightline | Street view over 60 m, unless a named view |
| Turns | Two districts joined with fewer than 2 turns |
| Sameness | Over 40 m of street with no bend, stair or step |
| Names | A role has nobody-can-stand ground (exists today) |

The limits are my proposals; the city designer should set the last ones. For
scale, today's longest eye-level views per main street run from 47 to 160 m,
and 265 of 353 pieces are dead level. (V)

The real walk matters. In the scratch hill the nav file called a gap clear and
the hero jammed in it.

Print these as numbers with a picture of the worst case. Do not report them as
"the city holds together".

**What checks cannot decide:** whether it looks like a believable hillside,
whether districts feel different, whether a street is interesting, whether a
supported block still looks wrong, whether you know where you are. The last
four rounds were green on checks. Only the owner walking it answers these, so the
grey walk is a gate and not a review.

## 6. Phone budget

### Today (V, from the repo's own reports)

| Measure | Now | Limit or original |
|---|---:|---:|
| Draws, p95 / peak, six districts | 212 / 301 | under 250 |
| Triangles, p95 / peak | 0.99M / 1.39M | under 1M |
| Later half-hour run, p95 | 208 / 0.84M | same |
| Cold menu, throttled phone profile | about 17 s | was 30.5 s |
| Cold menu, simulator iPhone | 38.7 s | was 50.3 s |
| Downloaded before the menu | 9.99 MiB | was 12.1 MiB |
| Peak page memory | 1,218 MiB | was 2,226 MiB |
| Peak graphics process | 465 MiB | was 671 MiB |
| Empty three.js page | 321 + 111 MiB | – |

These come from desktop Chrome in a phone shape and from a simulator. I found
no recorded run on a real phone.

### What a hillside changes

- **The mass is not the cost.** Today's whole city mass draws as 11,093 flat
  faces, about 22,000 triangles (V). A 2 m ground for a 300 × 300 m city adds
  about 45,000 in all. That is affordable.
- **The view is the cost.** One captured frame had 721,000 triangles of static
  street detail in its main pass (V). Terraces let you see several streets at
  once, where carved alleys hide them. Draws and triangles go **up** unless far
  streets lose their detail (I).
- **Memory** hardly changes from the ground itself: about 1 to 3 MB of
  vertices. It falls only if districts are unloaded. Today graphics geometry
  grew from 79 to 163 MiB over a walk and never returned to its start. (V)

### What is reachable

| Target | Honest answer |
|---|---|
| One tenth of page memory (223 MiB) | **No.** Empty page is 321 |
| Page plus graphics, now 1,683 MiB | About 1,000 is a fair goal (I) |
| 10× faster throttled menu (3 s) | **No**, not with this game in it |
| Throttled menu, now 17 s | About 8 s is a fair goal (I) |

The download alone takes 8.4 s of those 17 at 10 Mb/s. That run served files
uncompressed. Compressing the build's scripts and physics module takes them
from 9.3 MB to 2.9 MB (V), so a good part of the gain may be a server setting.
I did not check what the live host does. The rest is shader work: 83 links on
the simulator.

### Hard limits for the plan (my proposal)

| Item | Limit |
|---|---:|
| First version footprint | 300 × 300 m |
| Ground triangles, all / in view | 60,000 / 30,000 |
| Buildings | 400 |
| Phone frame p95 | 200 draws, 0.8M triangles |
| Phone frame peak | 250 draws, 1M triangles |
| Street detail drawn to | 60 m, shells beyond |
| Named long views | 6, each measured on the phone |
| Districts in memory | 2 |
| Download before the menu | 4 MiB as sent |
| New material types for the hill | 3 |

## 7. Work items in order

| # | Work | Size | Needs |
|---|---|---|---|
| E1 | Hero no longer jams on leaning ground | M | – |
| E2 | Ground triangles in `PlaceGeo` | S | – |
| E3 | Plan format, compile, pocket frame | M | E2 |
| E4 | `?place=hill`, grey, 3 streets | S | E3 |
| E5 | Phone view test (section 8) | S | E4 |
| E6 | Checks from section 5 | M | E3 |
| E7 | Delete generated and Sunny cities | M | – |
| E8 | Split city from rules, ~50 checks | S | E7 |
| E9 | `?hill=1` with whole grey city | M | E1, E6, E8 |
| – | **Gate: the owner walks the grey city** | – | E9 |
| E10 | Story pack: engine names no mission | M | E8 |
| E11 | Ground, wall and roof look | L | Gate, E5 |
| E12 | Load and unload districts | L | Gate |
| E13 | Pockets, one at a time | M each | E11 |
| E14 | New story on the hill | L | E10, E13 |
| E15 | Smaller first download, fewer shaders | M | E11 |
| E16 | Switch default, delete the old city | M | E14 |

| # | Done when |
|---|---|
| E1 | Walks beside walls on 3–25% lean; suite green |
| E2 | A sloped mesh streams, bakes and walks in a test |
| E3 | A building with a height does not typecheck |
| E4 | the owner can open the link and walk three streets |
| E5 | Frame counts from a real phone at 3 views |
| E6 | Each check fails on a deliberately broken plan |
| E7 | Only one city left; live route plays unchanged |
| E8 | Hill can use the new rules without being the Stack |
| E9 | Every street walked both ways by the real hero |
| E10 | Old missions still play through the pack |
| E11 | Worst view inside the frame limits on a phone |
| E12 | Memory returns after leaving a district |
| E13 | Pocket works at two origins and two turns |
| E14 | Opening plays start to finish on the hill |
| E15 | 4 MiB before the menu; time measured on a phone |
| E16 | No import of the old city; build is smaller |

E1, E2 and E7 can start at once and do not depend on the city design. Nothing
below the gate starts before the owner accepts the shape.

## 8. The biggest risk, and the cheap test

**Risk: the open hillside view on a phone.** Good hillside cities show many
streets at once. Today's phone frame is already near its limit with alleys that
hide most of the city. If the shape the owner wants cannot be drawn, the plan fails
late, after the decoration is made.

**Test (E5):** take the grey three-street hill. Fill its streets with stand-in
boxes at today's detail per metre. Open it on a real phone at the three widest
views. Record draws, triangles, frame time and memory, with detail drawn to
60 m and again to 120 m. If 60 m fits and still looks full, go. If not, the
city design needs more bends and fewer terraces in view, and it is known before
anyone builds it.

**Second risk, already reproduced: the jam.** On ground leaning into a wall the
hero slides against it and stops. It happens on boxes as well as triangles, so
it is the present controller. Today's level floors hide it. Raising one Rapier
setting (the normal nudge, from 0.0001) frees the hero but is not a finished
fix:

| Nudge | Scratch hill | Existing tests that fail |
|---|---|---:|
| 0.0001, as now | Jams | 0 |
| 0.001 | Walks through | 4 |
| 0.005 | Walks through | 8 |

At 0.001 a 25% lean still jammed on a gentle climb. At 0.005 the hero got up a
slope or ledge meant to stop it. At both, the test that a wall gives no footing
fails. On a strong lean the body also sinks up to 0.2 m into the wall, and it
does so with today's setting too. Streets should also be drawn level from side
to side, but that rule alone is not enough: it jammed at 3%.

## What I did not verify

- Nothing ran on a real phone, and I did not start the game in a browser.
- The scratch hill has no bridges, tunnels, rooms or pockets. That they compile
  as easily is inferred.
- Memory and loading goals are judgement from the repo's measurements.
- The production host's compression, and `moments.ts`'s city.
- Sizes are relative. S is a contained change, L crosses many files.

Scratch files, safe to delete, under
`(scratch, not kept) `: `copy/hill.ts` (the
hill), `copy/ramp.ts` (the jam), `copy/measure.ts` (air and support),
`tools/census.mjs` (the count), `tools/*.json` (test runs).

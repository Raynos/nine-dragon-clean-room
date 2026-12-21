# V2 audit: what survives the rebuild

Audit of the V1 tree (`src/`, `tests/`, `tools/`) against the new design
(`ZONE-DESCRIPTION.md`, `GLOSSARY.md`, ADR 0001 and 0002,
`project/archive/v2/V2-PLAN.md`). Read-only on code. Date: 2026-12-18.

Verdicts:

- **KEEP**: port as is (a type import may move).
- **ADAPT**: port with the changes named below.
- **DROP**: rewrite or not needed. Ideas worth copying are named.

Checks run once, on the tree as found:

- `npx vitest run`: 12 files, 144 tests, all pass (19.3 s).
- `npx tsc --noEmit`: passes, exit 0.

Size: 79 TypeScript files, 26,338 lines (not 20k), plus 738 lines of
CSS in `src/ui/*.css` and `src/core/world.css`.

| Verdict | Files | Lines  |
|---------|------:|-------:|
| KEEP    |    17 |  4,476 |
| ADAPT   |    30 | 11,141 |
| DROP    |    32 | 10,721 |

## Summary table

| Module                         | Lines | Verdict |
|--------------------------------|------:|---------|
| actors/anim.ts                 |   592 | KEEP    |
| actors/camera.ts               |   173 | ADAPT   |
| actors/clips.ts                |   393 | ADAPT   |
| actors/enemies.ts              |   151 | ADAPT   |
| actors/enemy.ts                |   744 | ADAPT   |
| actors/player.ts               |   829 | ADAPT   |
| actors/rig.ts                  |   600 | ADAPT   |
| actors/weapons.ts              |   236 | DROP    |
| combat/gun.ts                  |   364 | ADAPT   |
| combat/shots.ts                |   192 | ADAPT   |
| core/audio.ts                  |   538 | KEEP    |
| core/audio/ambience.ts         |   501 | ADAPT   |
| core/audio/ (7 other files)    | 1,950 | KEEP    |
| core/constants.ts              |    95 | DROP    |
| core/crowd.ts                  |   173 | ADAPT   |
| core/dragon.ts                 |   346 | DROP    |
| core/dungeons.ts               |   417 | ADAPT   |
| core/game.ts                   |   558 | DROP    |
| core/gates.ts                  |    51 | KEEP    |
| core/input.ts                  |   192 | KEEP    |
| core/never-stuck.ts            |   175 | KEEP    |
| core/physics.ts                |   167 | ADAPT   |
| core/rides.ts                  |   537 | ADAPT   |
| core/rng.ts                    |   102 | KEEP    |
| core/safe-ground.ts            |   346 | ADAPT   |
| core/unstuck.ts                |   150 | ADAPT   |
| core/weather.ts                |   216 | ADAPT   |
| core/world-stamp.ts            |   130 | KEEP    |
| core/world.ts                  |   625 | ADAPT   |
| dev/autopilot.ts               | 1,061 | DROP    |
| fx/fx.ts                       |   524 | ADAPT   |
| game/balance.ts                |   311 | KEEP    |
| game/content.ts                |    47 | KEEP    |
| game/data/ (11 files)          | 3,422 | DROP    |
| game/quests.ts                 |   354 | ADAPT   |
| game/rpg.ts                    |   573 | ADAPT   |
| game/save.ts                   |   277 | ADAPT   |
| game/state.ts                  |   122 | ADAPT   |
| game/types.ts                  |   410 | ADAPT   |
| main.ts                        |    92 | ADAPT   |
| render/ (4 files)              | 1,015 | DROP    |
| ui/dialogue.ts                 |   388 | KEEP    |
| ui/hud.ts                      |   396 | ADAPT   |
| ui/menus.ts                    |   955 | ADAPT   |
| ui/minimap.ts                  |   176 | DROP    |
| ui/title.ts                    |   140 | ADAPT   |
| ui/ui-logic.ts                 |   154 | ADAPT   |
| world/geo.ts                   |   373 | ADAPT   |
| world/signs.ts                 |   193 | ADAPT   |
| world/ (11 other files)        | 3,812 | DROP    |
| ui/*.css, core/world.css (CSS) |   738 | ADAPT   |
| tests/ (14 files)              | 3,055 | mixed   |
| tools/media/ (22 files)        | 4,253 | mixed   |
| tools/mockup/run.sh            |    73 | KEEP    |

The seven other KEEP audio files are bank (169), instruments (218),
music (515), sfx (583), synth (274), types (53) and voice (138): 1,950
lines without `audio.ts`. The 11 dropped world files are city, ctx, kit,
landmarks, level, lm_high, lm_low, lmkit, rail, shaft and theme.

## Per-module notes

### actors/

**anim.ts** (592). Procedural FK poses, keyframed action clips with
hand IK, spring cloth. KEEP. Imports only `three`, `./rig`,
`../core/rng` (anim.ts:3-5). No world or render coupling.

**camera.ts** (173). Third-person orbit, blend to first person for
ranged aim, shake, recoil, FOV punch, cinematic override. ADAPT.
Imports `Physics` only for rays (camera.ts:4). The collision is the
cause of R1's "camera inside walls" (project/archive/v1/REVIEW-R1.md:119, 902):

- Three thin rays, no shape cast (camera.ts:126-130).
- A floor of 0.5 m: `Math.max(0.5, hit.t - 0.3)` (camera.ts:129).
  When a wall is 0.2 m behind the pivot, the camera still goes to
  0.5 m, inside the wall.
- The pivot is pushed 0.62 m sideways for the shoulder
  (camera.ts:119, 123) and never checked. In a lane narrower than
  about 1.3 m the pivot is inside the wall. A solid ray from inside a
  box returns t = 0 (physics.ts:159, `solid = true`), so the 0.5 m
  floor applies. Inside a trimesh the ray sees only the far face
  (never-stuck.ts:4-6).
- Shake moves the camera 0.12 m after the collision step
  (camera.ts:151-152). The cinematic pose has no collision at all
  (camera.ts:154-166).
- Pull-in is damped (rate 26, camera.ts:132), so a sudden wall is
  inside the view for a frame or two.
- Rays see colliders only. World code has 472 draw-only call sites
  (`g.box/cyl/beam/ball/roof/quad/triangle` in src/world) against 133
  that add a collider. Many drawn things are invisible to the camera.
- Near plane 0.15 m, far 900 m (render/pipeline.ts:236).

Changes: sphere cast (radius above the near-plane half-diagonal) from a
pivot that is itself cast out from the body; no distance floor that
puts the eye past a hit; apply shake and cine before the final
clearance check; snap in, ease out. V2-PLAN §3 ties the boom length to
alley width; read the boom from the metrics file.

**clips.ts** (393). Authored hand paths for jian, guandao, rope dart,
body moves and enemy moves (clips.ts:8, 92, 140, 172, 268). ADAPT.
The body and enemy clips port. Weapon clips must be authored for the
vibro-jian, motor-hook guandao and butterfly swords. The rope dart
goes.

**enemies.ts** (151). Spawn-zone population, attack tokens. ADAPT.
Zones are filtered by `z.level === level` (enemies.ts:27); street
spawns use `floorY(this.level)` (enemies.ts:90); `setLevel`
(enemies.ts:23). Change: zones become 3D volumes; activate by distance
to the hero and by loaded cell.

**enemy.ts** (744). One class, many archetypes, telegraphed attacks,
hit reactions. ADAPT. Couplings:

- Ink material: `inkMaterial` (enemy.ts:11, 227), `ShaderMaterial`
  uniforms `uNear`, `uDissolve` (enemy.ts:176, 228-248, 539).
- Fall death by slab: `g.levelFloor - 14` and `- 60`
  (enemy.ts:532-533).
- Leash drops aggro when `|dy| > 16` (enemy.ts:410). In a vertical
  Mass a foe one storey of stairs away would give up.
- Steering only, no path search (enemy.ts:437-442). Foes walk
  straight at the hero. In dense lanes and stairs they will stick
  (R1 saw "enemies stand stuck behind walls", REVIEW-R1.md:902).

Changes: node material with a dissolve and near-fade; die on kill
volume or on "no ground under for N s"; a 3D leash; a nav graph from
the generator's walkable patches (the reachability graph can serve).
New archetypes for snipers, droppers and line-cutters.

**player.ts** (829). Movement, jump, dodge, melee combos, grapple,
umbrella glide, dive, plunge. ADAPT; it is the core of the game feel.
Couplings:

- `SPAWN` and `floorY` (player.ts:11, 65).
- Fell out when `y < floorY(1) - 40` (player.ts:264).
- Rooftop running counted above `floorY(g.level) + 9`
  (player.ts:267). There are no floors in V2.
- `g.warping` hang during level warps (player.ts:229-232).
- `g.updraft()` and `g.throwDir()` live in game.ts and read `WELLS`
  (game.ts:277-298).
- Grapple scans `g.anchors`, the active level's flat list, linearly
  (player.ts:613); range 42 m (player.ts:599). V2-PLAN §3 wants 15 m
  fire, 25 m find, 3 m min.
- Grapple is zip only (player.ts:625-688). The brief asks for swing
  and zip.
- Dive cap 58 m/s (player.ts:735); V2-PLAN §3 wants about 32 m/s.
- `heightAbove()` probes 80 m (player.ts:397-399): fine.

Changes: read all numbers from the V2 metrics file; anchors from a
spatial index over loaded cells; updraft and drop queries from world
volumes; swing state; remove `warping` hang once cells stream ahead;
new weapon move sets.

**rig.ts** (600). Procedural skinned humanoid from a spec. ADAPT for
the greybox and the slice; replace with authored models for the AAA
bar. Ink material at rig.ts:4, 201, 572. Crowd, world and enemy write
`rig.material.uniforms` directly (crowd.ts:42-43, 166;
world.ts:53, 69). Change: node material; expose dissolve and fade as
methods, not raw uniforms.

**weapons.ts** (236). Weapon meshes built from `GeoBuilder` boxes
(weapons.ts:3, 31, 52). DROP. New weapons and the AAA look need
authored meshes.

### combat/

**gun.ts** (364). First-person ranged: view model, fire, reload,
recoil, aim assist. ADAPT. Changes:

- Weapons: crossbow, firework, thunder talismans become arc crossbow,
  firework launcher, rail rifle.
- The aim ray is capped at 160 m (gun.ts:203). The rail rifle must
  cross a canyon or a Well; raise it.
- The aim ray starts at the camera (gun.ts:189-204). A camera inside a
  solid makes the shot hit at t = 0. The camera fix is a gun fix too.
- View model via `GeoBuilder` (gun.ts:9, 68-75): swap.
- Aim assist values per device (gun.ts:200) are good; keep.

**shots.ts** (192). Projectiles and telegraphed strikes. ADAPT.
`ShaderMaterial` uniforms (shots.ts:59, 163) and ink materials
(shots.ts:4). Logic ports.

### core/audio

**audio.ts and audio/** (2,989 total). Fully synthesised Web Audio:
sfx, generative music, ambience beds, reverb. KEEP, except
ambience.ts. Independence: no file under `src/core/audio*` imports
anything outside that folder (imports at audio.ts:13-19 and each
sub-file). The trailer tool renders it offline already
(tools/media/trailer/audio.ts:21).

- **ambience.ts** (501): ADAPT. Beds keyed 1..9 by city level
  (ambience.ts:232-305); `levelReverb(level)` (ambience.ts:322).
  `setAmbience(cityLevel)` takes a number (audio.ts:391-401). Change:
  key by stratum id; crossfade by height.
- types.ts lists SFX ids of old weapons (types.ts:12-13). New ids are
  additions, not changes.

### core/ (engine)

**constants.ts** (95). Slab model: `LEVEL_COUNT`, `LEVEL_H`,
`floorY`, `ceilY`, `levelAt`, `WELLS`, `wellPierces`, `THROAT_BRIDGES`,
`LEVELS`, `SPAWN` (constants.ts:8-95). DROP. Keep only
`WORLD_HALF/SIZE/HEIGHT` (constants.ts:4-6).

**crowd.ts** (173). Ambient walkers. ADAPT. Counts and kinds per level
(crowd.ts:10, 21, 94, 115); ground taken near `g.levelFloor`
(crowd.ts:92-93); clears on level change (crowd.ts:110-111). Change:
spawn on walkable patches of loaded cells, kinds per District.

**dragon.ts** (346). Final boss on the Crown. DROP: the boss is open
for redesign. Tied to level 9 (dragon.ts:211, 228, 230).

**dungeons.ts** (417). Rooms that wake, gates that open, phased
bosses. ADAPT. Data is hard-coded: `DEFS` with coordinates
(dungeons.ts:23-48), `Y1 = floorY(1)` and pagoda tiers
(dungeons.ts:21). Change: move rooms to data; keep the wake, gate and
phase machine for the fort, the restaurant and the Spire.

**game.ts** (558). God object: owns every system and the loop. DROP
and rewrite. It is the hub of the slab model: `enterLevel`
(game.ts:222-246), streaming by altitude via `levelAt`
(game.ts:470-474), `warp(level, ...)` (game.ts:386), per-level
respawn and docks (game.ts:207, 417, 536-552), `isCalm` on level 5
(game.ts:273), `updraft` and `throwDir` over `WELLS`
(game.ts:277-298). 41 slab-model references. Copy these pieces: the
`Hit` and `Target` interfaces (game.ts:40-56), hitstop and slow-mo
(game.ts:260-265), the SFX alias table (game.ts:58-61), the
save-placement flow through `chooseLoadSpot` (game.ts:172-184).

**gates.ts** (51). Quest gates as static boxes on their own body,
built before the save places the hero. KEEP. Only a `PropSpot` type
import from world/ctx (gates.ts:5).

**input.ts** (192). Keyboard, pointer lock, touch feed, gamepad. KEEP.
Quality is good: small, buffered presses with a 0.16 s window
(input.ts:131-137), release timing (input.ts:146-151), blur clears
keys (input.ts:55-58), `blocked` for menus. Small gaps: fixed keymap,
no rebinding (input.ts:8-12); first gamepad only (input.ts:185); the
HUD writes `input.device` directly (hud.ts:153, 187).

**never-stuck.ts** (175). Inside-a-trimesh test by ray crossings, reach
test, no-progress watch. KEEP. "The same file in every clean room"
(never-stuck.ts:2). Only imports Rapier types.

**physics.ts** (167). Rapier world, character controller, capsules,
rays. ADAPT. See "Physics" below.

**rides.ts** (537). Monorail, cable car, lift. ADAPT. Platform carry
(fixed bodies placed by hand, physics.ts:59-77) and the boarding logic
port. Couplings: the train runs at one height `floorY(RAIL.level) +
RAIL.y` (rides.ts:109) on a flat rounded rectangle (world/rail.ts:6,
16-38); cable ends from `floorY` (rides.ts:340); visibility by
`g.level` (rides.ts:459, 477, 527). Change: 3D spline track with grade
(the monorail runs through a tower); ends from data; visibility by
cell.

**rng.ts** (102). Seeded RNG, hash, value noise, fbm, damp. KEEP.

**safe-ground.ts** (346). Open-ground queries, stuck watch, rescue
plan, load-spot choice. ADAPT. Pure Rapier queries, tested headless.
Couplings: `KILL_Y = floorY(1) - 12` and `TOP_Y` from
`LEVEL_COUNT` (safe-ground.ts:20-21); water fault at `WATER_Y`
(safe-ground.ts:135; V2's Undercity is dry); `CheckpointLike.level`
(safe-ground.ts:314); `respawn(saved.level)` (safe-ground.ts:331-342).
Change: bounds from the cube; drop water; key checkpoints by cell or
District, not level.

**unstuck.ts** (150). Watches the hero and puts them back on open
ground. ADAPT. `LevelSpot` carries a level (unstuck.ts:17); `levelAt`
(unstuck.ts:71, 102); `hasLevel` and `warp(level)`
(unstuck.ts:88-97). Change: "is the cell loaded" instead of "is the
level loaded".

**weather.ts** (216). Rain, typhoon, happenings. ADAPT. Happenings
strike by `def.levels.includes(g.level)` (weather.ts:122-211);
exposure is `y > levelFloor + 20 || level >= 8` (weather.ts:63).
Change: exposure from a sky-visibility query (open above) and the
Heights band; happenings by District.

**world-stamp.ts** (130). Fingerprint of static colliders for save
trust. KEEP. Generic; handles every Rapier shape
(world-stamp.ts:69-102).

**world.ts** (625). NPCs, interactables, places, quest directives,
tracker. ADAPT. Couplings: place y is `floorY(p.level) + dy`
(world.ts:217); `placeLevel` (world.ts:219-221); `enter(level)`
(world.ts:233); seals per level (world.ts:250); dock attunement by
level (world.ts:401-404); the tracker's way up or down is "the nearest
well stair" (world.ts:536-548). Change: places carry full 3D
positions; the tracker routes over the reachability graph (V2-PLAN §4
check 6).

### dev/

**autopilot.ts** (1,061). Plays the main quest through real runtime
objects. DROP the implementation; copy the design. It cannot test
reachability:

- It moves by warping (autopilot.ts:4, 487-498), not by walking.
- It logs grapple, glide, freefall and rooftop runs as SIMULATED
  (autopilot.ts:7, 182).
- It copies the dungeon layout by hand, "keep in sync"
  (autopilot.ts:51-71).
- 82 slab-model references, the most of any file, including
  `floorY`/`levelAt` (autopilot.ts:18, 54, 243, 498, 510, 657, 863,
  887, 927, 949) and 37 reads of `g.level`.

Copy: the runtime adapter block that funnels every private reach
through one table (autopilot.ts:21-49); the ANOMALY / FALLBACK /
SIMULATED tags and summary (autopilot.ts:104, 174-182, 380); the
console API. V2 needs a bot that drives the real input over the nav
graph (V2-PLAN §4, "a real-input bot").

### fx/

**fx.ts** (524). GPU particles, blade trails, beams, point lights.
ADAPT. Two hand-written `ShaderMaterial`s (fx.ts:348, 465) and ink
materials (fx.ts:4). Port pools and logic; rewrite the shaders in TSL
writing to HDR, not to the ink G-buffer.

### game/ (headless RPG layer)

The layer never imports three.js, Rapier or the DOM (types.ts:2). It
is well tested. Its slab coupling is small and named.

- **balance.ts** (311): pure formulas. KEEP. Weapon names appear only
  in comments (balance.ts:5, 13).
- **content.ts** (47): gathers data for the engine. KEEP.
- **quests.ts** (354): ADAPT. `cityLevel` on kill objectives and a
  `level` objective type (quests.ts:32, 48, 134); `CITY_LEVEL_FLAG`
  (quests.ts:54-55); spawn lookup by level (quests.ts:301-322).
  Change: "enter District" or "reach height band" objectives.
- **rpg.ts** (573): ADAPT. `level_entered` sets the level flag
  (rpg.ts:106-107); docks by city level (rpg.ts:490-492, 516-533);
  the save guard asks `stamp(level)` (rpg.ts:35, 298, 559).
- **save.ts** (277): ADAPT. See "Saves" below.
- **state.ts** (122): ADAPT. Old weapon ids (state.ts:19); checkpoint
  from `START_LEVEL` and `SPAWN` (state.ts:3, 32); docks by level
  (state.ts:28, 110-115).
- **types.ts** (410): ADAPT. `WeaponId` (types.ts:9);
  `SpawnZoneDef.level` (types.ts:94); `Checkpoint.level`
  (types.ts:177); `docks: number[]` (types.ts:196); `cityLevel`
  objectives and events (types.ts:210, 218, 345, 348);
  `DungeonId 'pagoda'` (types.ts:221); `HappeningDef.levels`
  (types.ts:329); `Content.places` with level (types.ts:407).
- **data/** (3,422): DROP. All quests, NPCs, places, spawns, loot,
  shops and weapons are open for redesign (V2-PLAN §2). Every place has
  a level and a 2D position (places.ts:5-16, 21+); spawns carry
  `level` (53 hits in spawns.ts); quests carry `cityLevel` 18 times.
  The schemas survive through types.ts.

### main.ts

**main.ts** (92). Boot, debug handle, frame loop, save on hide. ADAPT.
`__dbg.go(level, x, z)` uses `floorY` (main.ts:37); context-loss
handling is WebGL-specific (main.ts:57-62). Keep the save-on-hide
logic (main.ts:45-55).

### render/

**materials.ts, pipeline.ts, shared.ts, sky.ts** (1,015). DROP.
`WebGLRenderer` with an HDR plus G-buffer MRT, bloom chain and ink
composite (pipeline.ts:1, 234-340); one ink shader in variants
(materials.ts:1); sky screens on slab undersides (sky.ts:1-2). ADR
0002 retires all of it. The codebase has no three.js standard
material anywhere: every visible mesh uses an ink material. Users of
`inkMaterial` or render/materials: dungeons, fx, shots, enemy, rig,
geo (7 files). Hand-written `ShaderMaterial`: 18 sites in 8 files.

### ui/

**dialogue.ts** (388). Conversation panel, typewriter, choices, quest
narration. KEEP. No world coupling. Restyle the CSS.

**hud.ts** (396). Player frame, touch controls in portrait and
landscape, desktop skill bar, enemy bars, damage numbers. ADAPT.
Quality is good:

- Floating stick placed where the thumb lands, in a zone sized per
  orientation (hud.ts:191); base follows a dragging thumb; 0.14 dead
  zone (hud.ts:213).
- Dragging on attack, fire or aim also looks (hud.ts:172), so the
  thumb never leaves the button.
- Pointer capture and cancel handled (hud.ts:151, 200).
- DOM writes are skipped when a value did not change (`set`, cached
  per key).

Gaps:

- No tests: only ui-logic.ts is covered.
- `applyLayout` runs every frame and calls `matchMedia`
  (hud.ts:134, 316).
- Reads Game internals directly: `player.drawn`, `grappleTarget`,
  `skillCd`, `cam.fp`, `g.spread`, `g.ammoText`, `g.enemies.near`
  (hud.ts:314-390). This binds it to the god object.
- Fixed button set (hud.ts:105-115). Glide, dive and plunge are
  overloaded on jump, dodge and attack in the air (player.ts:379,
  720, 722, 740, 748). Six weapons need a swap or wheel design.
- Old name in the death card: "THE STACK TAKES YOU" (hud.ts:78).

Change: take a small view-model interface instead of `Game`; compute
layout on resize and device change only; new buttons per the V2 HUD
design; restyle from ink.

**menus.ts** (955). Bag, Quests, Map / Dragon Line, Shop, Smith,
Bounty, Pause. ADAPT. Map and fast travel are a list of nine levels
(menus.ts:6, 308, 563-581); places shown as "L5" (menus.ts:527, 552).
The other tabs port.

**minimap.ts** (176). Paints a 2D plan of colliders between
`floorY(L) + 1` and `+ 6` (minimap.ts:40-68), wells per level
(minimap.ts:77-78). DROP. A Mass with local ground needs a different
map.

**title.ts** (140). Title, continue, ending. ADAPT. `LEVELS` names and
"Level n of 9" (title.ts:32, 72-73); calm test on level 5
(title.ts:124); fireworks above `floorY(9)` (title.ts:135).

**ui-logic.ts** (154). Pure helpers for menus. ADAPT one function:
`mapRows(cur, docks, ...)` lists levels (ui-logic.ts:92-118). The rest
KEEP.

**CSS** (738). Ink styling. ADAPT: restyle to the new look.

### world/

**geo.ts** (373). Merged, chunked mesh builder for boxes, prisms,
roofs, quads. ADAPT, for the greybox only. Vertex layout carries an
ink id and `aParams` (geo.ts:2, 44-57) and binds `inkMaterial`
(geo.ts:4). Change: standard attributes plus a node material. The
125 m chunking (geo.ts:85) should follow the 64 m streaming cells.

**signs.ts** (193). Draws every neon sign once into a canvas atlas
with Chinese fonts. ADAPT. Channel packing is for the ink pass: alpha
means "skip ink lines" (signs.ts:2-3). Change: emit an emissive map and
a mask for node materials. Rewrite the sign text lists, which name old
places (signs.ts:26-38).

**city, ctx, kit, landmarks, level, lm_high, lm_low, lmkit, rail,
shaft, theme** (3,812). DROP. This is the slab generator:

- `LevelCtx` spans one slab: `y0 = floorY(level)`, `y1 = ceilY`
  (ctx.ts:41-42); a 2D occupancy grid over x and z (ctx.ts:18-68);
  a 2D baked light grid (ctx.ts:36, 102-118).
- `buildLevel` lays BSP lots on one slab around the wells
  (level.ts:95-140).
- `City` streams nine levels and bakes light per level
  (city.ts:1, 35-60).
- `shaft.ts` draws "nine cities stacked" down each well
  (shaft.ts:2-3).
- `theme.ts` is per-level ink art direction (theme.ts:1-2, 86).
- `rail.ts` fixes the monorail on level 7, the cable car between
  levels 6 and 4, the pagoda under the Crown (rail.ts:6, 41-60).

Ideas to copy: the kit's habit of registering grapple anchors and
light with every piece (kit.ts:1); `PropSpot` spots for runtime props
(ctx.ts:16).

### tests/

Run: 12 files, 144 tests, 0 failures, 19.3 s. 123 `it(` call sites;
loops make 144 (never-stuck.test.ts:256, 272; world-safety.test.ts:108).

| Test file                    | it() | Tied to             |
|------------------------------|-----:|---------------------|
| audio.test.ts                |   12 | none: port          |
| balance.test.ts              |   12 | data/weapons        |
| economy.test.ts              |   11 | RPG layer: port     |
| quests.test.ts               |   10 | RPG layer: port     |
| save.test.ts                 |   11 | docs 1..9, content  |
| ui-logic.test.ts             |    6 | data/weapons        |
| content-data.test.ts         |   18 | old data            |
| content.test.ts              |    6 | old places, quests  |
| playthrough.test.ts          |    2 | old quests          |
| never-stuck.test.ts          |   15 | half old world      |
| never-stuck-player.test.ts   |    1 | synthetic: port     |
| world-safety.test.ts         |   19 | old world           |

- **Old world geometry:** `headless-world.ts` builds all nine levels
  (headless-world.ts:15-24). `world-safety.test.ts` and the city half
  of `never-stuck.test.ts` (from never-stuck.test.ts:144 on) use it,
  with `floorY`, `RAIL`, `CABLE`, `PAGODA` and places. These die with
  the old world. Their checks (designed spots are open ground, rides
  exit onto open ground, stamps are stable) must be rewritten on the
  V2 greybox.
- **Synthetic geometry, portable:** the cage tests in
  never-stuck.test.ts:102-186 (except line 144) build their own boxes
  (`rig()`, never-stuck.test.ts:69-71). never-stuck-player.test.ts
  drives the real Player in a stub Game on synthetic boxes; it needs
  the V2 Player API.
- **Old content:** content-data, content and playthrough check the
  data files. Rewrite their invariants against the new data.
- **Engine only:** audio, balance, economy, quests, save, ui-logic
  port with small fixture edits. save.test.ts expects docks outside
  1..9 dropped (save.test.ts:91, 107).

### tools/

**tools/media/** (4,253 lines in .js, .mjs and .ts). Mixed.

- KEEP, generic: runner.js, init.js, cdp.mjs, pool.mjs, serve.mjs,
  shoot.mjs, check.mjs, qa.mjs, bench.mjs, readme.mjs,
  trailer/{capture.js, card.js, cut.mjs, jobs.mjs, render.mjs,
  shoot.mjs}. None reads game coordinates.
- ADAPT: adapter.js, "the one file in tools/media that knows this
  game" (adapter.js:1-2). It hard-codes `floorY`
  (adapter.js:8-9, 229) and `go(level, x, z)` through `g.warp`
  (adapter.js:243-251); it patches `enemies.setLevel`
  (adapter.js:113). trailer/audio.ts uses `amb:<level>`
  (trailer/audio.ts:17).
- DROP: shots.js (724), clips.js (158), trailer/shots.js (131),
  trailer/cuts.json. They stage old places on old levels
  (shots.js:6-7).

**tools/mockup/run.sh** (73). Codex paints mockups from brief.txt.
KEEP; already V2.

## Physics: will it take arbitrary dense geometry?

Not as built. What is there:

- One fixed body per level (physics.ts:19, 83-91) plus one base body
  for shafts (physics.ts:21, 78-81). Streaming adds and removes whole
  level bodies (physics.ts:83-91, 117-128; game.ts:237).
- Boxes rotate about Y only: `BoxCol` has `rotY` and nothing else
  (ctx.ts:10; physics.ts:47-49).
- One trimesh per level, made from "walkable quads" (ctx.ts:84-89;
  physics.ts:51-54). No `TriMeshFlags` are passed (physics.ts:52), so
  internal-edge snagging is not handled.
- Stamps are per level (physics.ts:23, 92-111).
- The controller is sound and portable: autostep 0.5 m, snap 0.35 m,
  climb 52°, slide 62° (physics.ts:31-38); platforms as fixed bodies
  placed by hand, no velocity (physics.ts:59-77).
- Known Rapier blind spots are handled in never-stuck.ts: points inside
  a closed trimesh read as open, capsules miss heightfields
  (never-stuck.ts:4-8).

For V2:

1. One fixed body per 64 m cell; add and remove by cell id.
2. Full rotations on boxes (quaternion, not yaw).
3. Trimesh per cell for non-box geometry, with internal-edge fixing,
   or convex pieces where the stuck tests need "inside".
4. Stamp per cell; a save records the stamp of its cell.
5. Keep the controller, groups, `cast`, `move`, `platform`.

## Saves

`game/save.ts` is the best-built module. Versioned envelope
`{ v, world, savedAt, state }` (save.ts:4-9, 40-46); older versions
dropped (save.ts:82-85), newer left alone (save.ts:192-201, 220-233);
every field sanitized against content (save.ts:99-161); storage
failures caught; autosave
throttle (save.ts:252-277). Documented in docs/SAVES.md.

It hard-codes levels in three places:

- `checkpointOf` accepts only `level` 1..9 (save.ts:164-171).
- Docks are filtered to 1..9 (save.ts:153).
- The world stamp is the stamp of the checkpoint's level
  (rpg.ts:559; physics.ts:92-111).

Plus `GameState.weapons` lists old weapons (state.ts:19). Change:
checkpoint `{ cell or district, x, y, z, id }`; docks as string ids;
new weapon ids; bump `STATE_VERSION` (state.ts:8). No old save needs to
survive.

## Port order

Week one builds a greybox of the whole 500 m cube with a reachability
test, and an AAA slice of the arrival square (V2-PLAN M1). The
reachability test runs headless under vitest with Rapier and the real
controller. So the order follows what that test and the slice need.

**Day 1: the headless base (no renderer).**

1. `core/rng.ts`, `core/world-stamp.ts`, `core/never-stuck.ts`: as is.
2. `core/physics.ts`: ADAPT to cell bodies, full rotations, trimesh
   flags. Port the controller settings unchanged.
3. `core/safe-ground.ts` and `core/gates.ts`: cube bounds, no water,
   cell-keyed spots.
4. The movement numbers from `actors/player.ts` into the V2 metrics
   file (V2-PLAN §3). The test must use the same jump, step, slope,
   grapple and glide numbers as the hero.
5. Port the synthetic never-stuck tests (never-stuck.test.ts:102-186)
   as the first V2 tests.

**Days 2-3: greybox and the test.**

6. `world/geo.ts` ADAPT (standard attributes, cell chunks) to draw the
   greybox; colliders come from the same generator data.
7. New: reachability test and a real-input bot. Copy the autopilot's
   adapter table and tags, not its warps.
8. `actors/player.ts` ADAPT (metrics, anchors index, no `floorY`) and
   `actors/camera.ts` with the collision fix, so the greybox can be
   walked and raced.
9. `core/input.ts` as is; `ui/hud.ts` ADAPT behind a view-model.
10. `core/unstuck.ts` ADAPT (cell-loaded test).

**Days 3-5: the arrival-square slice (after the WebGPU spike).**

11. New render pipeline on `WebGPURenderer`; nothing ports from
    `render/`.
12. `world/signs.ts` ADAPT to emissive maps.
13. `fx/fx.ts` ADAPT to TSL; `actors/rig.ts`, `anim.ts`, `clips.ts`
    with a node material for the hero and townsfolk until authored
    models land.
14. `core/audio*` as is; re-key `ambience.ts` beds by stratum.
15. `ui/dialogue.ts` as is; `core/crowd.ts` ADAPT for the square.

**Week two and on.**

16. RPG layer: `game/types.ts`, `state.ts`, `save.ts`, `quests.ts`,
    `rpg.ts` ADAPT; `balance.ts`, `content.ts` as is; new data.
    Port the engine-only tests with them.
17. Combat: `combat/gun.ts`, `combat/shots.ts`, new weapon clips;
    `actors/enemy.ts` and `enemies.ts` with a nav graph.
18. `core/rides.ts` on 3D splines; `core/world.ts` with 3D places and
    graph routing; `core/dungeons.ts` data-driven; `core/weather.ts`.
19. `ui/menus.ts`, `ui/title.ts`, `ui/ui-logic.ts`; a new map.
20. `tools/media/adapter.js` and new shot lists once there are places
    to film.

Write a new `game.ts` from the start, small, and grow it as modules
land. Do not port the old one.

## Hidden assumptions (slab-model couplings)

Counts from grep over `src/` excluding `core/constants.ts` itself.

- Slab identifiers (`floorY`, `ceilY`, `levelAt`, `LEVEL_H`,
  `LEVEL_COUNT`, `WELLS`, `wellPierces`, `wellTouches`, `THROAT`,
  `THROAT_BRIDGES`, `LEVELS`, `START_LEVEL`, `SPAWN`, `SLAB_T`,
  `SUMP_FLOOR`, `WATER_Y`, `cityLevel`, `levelFloor`, and the
  per-level streaming calls): 300 hits.
- Reads of the active level (`g.level`, `game.level`,
  `this.game.level`): 78 more.
- 36 of 79 TypeScript files have at least one.

| Identifier          | Hits | Files |
|---------------------|-----:|------:|
| floorY              |   52 |    15 |
| cityLevel           |   56 |     9 |
| WATER_Y             |   22 |     5 |
| WELLS               |   19 |     8 |
| LEVELS              |   19 |     8 |
| wellTouches         |   12 |     6 |
| levelAt             |   10 |     4 |
| LEVEL_COUNT         |   10 |     4 |
| wellPierces         |    9 |     3 |
| SLAB_T              |    9 |     3 |
| THROAT_BRIDGES      |    7 |     4 |
| START_LEVEL, SPAWN  | 7, 7 |  3, 4 |
| ceilY               |    5 |     3 |
| THROAT              |    5 |     2 |
| LEVEL_H             |    3 |     1 |

(Hits here include `core/constants.ts`.) `LEVEL_H` is used only
inside constants.ts.

Most coupled files (slab identifiers plus active-level reads): autopilot
82, game 41, shaft 27, world 22, data/quests 18, lm_low 17, level 13,
minimap 12, rail 11, quests 11, weather 10.

By kind:

1. **Per-level streaming.** 26 calls to `addLevel`, `removeLevel`,
   `hasLevel`, `loadedLevels`, `enterLevel`, `builtLevels`,
   `buildLevel`; 22 of them in game.ts. Chain: physics.ts:83-128 ->
   city.ts:44-60 -> game.ts:222-246, 470-474 -> unstuck.ts:88-97.
   Neighbours kept within one level (game.ts:237-245).
2. **Height from a level number.** Every place, spawn, ride end and
   dungeon room is `floorY(level) + dy`: world.ts:217;
   enemies.ts:90; rides.ts:109, 340; dungeons.ts:21; rail.ts:41-60;
   data/places.ts:2, 16.
3. **Kill floors and bounds.** player.ts:264; enemy.ts:532-533;
   safe-ground.ts:20-21, 31, 135.
4. **"On the street" means near the slab.** player.ts:267 (rooftop
   run); crowd.ts:92-93, 113; weather.ts:63; minimap.ts:68.
5. **Wells as fixed vertical cylinders.** game.ts:277-298 (updraft,
   throw); world.ts:536-548 (tracker); level.ts:105-112; minimap.ts:77;
   shaft.ts throughout.
6. **Content keyed by level 1..9.** spawns (types.ts:94), happenings
   (types.ts:329), quests (types.ts:210, 218), crowd kinds
   (crowd.ts:10, 21), ambience beds (ambience.ts:232-305), themes
   (theme.ts:86), docks `dock_1..dock_9` and seals `seal_1..seal_9`
   (data/interactables.ts:3), names "Level n of 9" (title.ts:73;
   menus.ts:308).
7. **Saves.** save.ts:153, 164-171; state.ts:32; rpg.ts:559.
8. **2D layout per slab.** The occupancy grid and light grid are x-z
   only (ctx.ts:18-36, 102-118); the minimap paints one slab.
9. **The level-5 start.** `isCalm` (game.ts:273); title.ts:124;
   respawn on the Square when level is 5 (game.ts:207-209).
10. **Tooling and tests.** tools/media/adapter.js:8-9, 229, 243-251;
    tests/headless-world.ts:22; world-safety.test.ts;
    never-stuck.test.ts:144-149.

Not a slab assumption: `WORLD_HALF` and the 500 m cube
(constants.ts:4-6) stay true in V2.

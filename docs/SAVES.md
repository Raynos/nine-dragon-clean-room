# Saves

How Nine Dragon Stack keeps a journey, and why a loaded game can never put the
Courier inside a wall.

## What is saved

- `localStorage['nine-dragon-save-v2']`: one JSON envelope
  `{ v, world, savedAt, state }` (src/game/save.ts).
  - `v` is the progress schema, `SAVE_VERSION` (= `STATE_VERSION` in
    src/game/state.ts, now 2).
  - `state` is the progress: level, xp, hp, cash, weapon tiers, the two
    equipped weapons, inventory, charms, quests, flags, docks, curios,
    bounties, abilities, play time, kills, and the **checkpoint**.
  - The checkpoint is the only position saved (the Courier's live position is
    not): `{ level, x, y, z, id? }`. `id` names a designed spot (`square`,
    `dock_1` .. `dock_9`). Without an id the coordinates are a spot the
    runtime checked was open ground (a shrine, a dungeon door, a boss arena,
    the final fight's hub).
  - `world` is the world stamp of the checkpoint's city level.
- `localStorage['nds.settings']`: preferences only (sensitivity, invert,
  gyro, volumes, graphics). Never removed.
- No sessionStorage, no IndexedDB.

## The world stamp

`src/core/world-stamp.ts` hashes the solid world: every static Rapier
collider (shape, size, place, mesh data). Each city level is generated from
its number alone, so `Physics.addLevel` stamps a level the moment its
colliders exist: that level's fixed body plus the shared shafts. The Courier,
mobs, rides (fixed bodies moved by hand) and quest gates live on bodies of
their own and never enter it. The stamp never depends on where the Courier
stands or what the save unlocked.

The rule: **change the world and the stamp changes by itself; nobody bumps
it. Change the save schema (GameState's shape) and bump `STATE_VERSION`, then
add a migration in `migrate()` or accept that older saves are dropped.**

## Loading

1. Boot removes the legacy keys (`LEGACY_KEYS`: `nine-dragon-save-v1`, the
   pre-fix save with raw checkpoint coordinates and no stamp) before anything
   reads a save. A save that cannot be read, or is of an OLDER version, is
   removed too, so the title never offers a dead Continue. A NEWER build's
   save (`v > SAVE_VERSION`: an older build cached on a phone or the shared
   origin) is left alone: not loaded, not removed, not written over by
   autosave, not cleared by New game (`newerSaveVersion`).
2. Every field is checked against the content (`sanitize`): finite numbers in
   range, known quest / item / weapon ids, enums, a checkpoint on level 1..9
   with finite coordinates. What fails takes its new-game value or is dropped.
3. Before any position is judged, `Game.init` builds the boot solids
   (`addBootSolids` in src/core/gates.ts): the shared shafts and the quest
   gates, closed unless the progress used or opened them. A loaded spot in
   a closed gate is caught like any other solid.
4. `Game.placeFromSave` builds the checkpoint's level and compares stamps
   (`chooseLoadSpot` in src/core/safe-ground.ts):
   - stamp differs, or none: progress loads, the position is dropped, the
     Courier starts at the level's designed respawn (the Square on level 5,
     the Dragon Line dock elsewhere);
   - designed spot (`id`): resolved again in today's world;
   - then always: the spot must be **open ground** or it moves to the
     nearest open ground within 10 m, else the respawn.
5. `Rpg.setCheckpoint` refuses a spot that is not open ground, and `save()`
   never writes one (it falls back to the last good checkpoint, then the
   respawn).

## Open ground

One check, `spotFault` in src/core/safe-ground.ts, judges every spot: load,
save, the checkpoint, the last safe spot, every rescue target, every ride
exit, respawn and teleport. Open ground is:

- finite, inside the cube, out of the black water;
- the capsule (a hair thin, a hair lifted) clear of every static solid;
- the **feet ball** (r 0.2 m, 0.25 m over the feet, 5 cm inside the
  capsule) clear: feet sunk in a slab with the chest clear are caught;
- not **inside a closed trimesh** (`insideMesh`, never-stuck.ts: ray
  crossings counted per mesh). Rapier 0.21 sees only a trimesh's skin;
- walkable ground (under 54 degrees) within 2.5 m under the feet.

Nine Dragon has no heightfield: every floor is a box or a mesh, so no
ground-height test is needed.

**Every teleport goes through open ground.** `Game.warp` (the Dragon Line,
dev warps, a rescue to another level) and `Game.placeOpen` (ride exits)
take the spot as given only when it is open, else the nearest open ground,
else the checkpoint. The Dragon Line lands on the dock's designed spot
settled on today's ground (`Game.travelSpot`); the raw place + 0.4 m it used
stood 0.5 m inside a box on level 1. The monorail's knock-off is skipped
when the spot beside the car is solid. Ride exits live in `RIDE_EXITS`
(src/world/rail.ts), tested at the exact height they teleport to.

## Unstuck

`src/core/unstuck.ts` watches the Courier every frame (`StuckWatch`):

| State                              | After   | Goes to                  |
| ---------------------------------- | ------- | ------------------------ |
| NaN / infinite position, velocity  | at once | checkpoint               |
| buried (feet and chest in a solid) | 0.5 s   | nearest open ground      |
| wedged (airborne, pushing, still)  | 0.5 s   | nearest open ground      |
| crease (airborne, still, V-notch)  | 0.5 s   | nearest open ground      |
| feet sunk, going nowhere            | 0.5 s   | nearest open ground      |
| no progress in a trap (below)      | 1.5 s   | open ground 0.8 m+ away  |
| outside the cube walls             | 0.6 s   | last safe spot           |
| under the void (y < -6)            | at once | last safe spot           |
| the black water of the Sump        | at once | last safe spot, bitten   |

"Nearest open ground" is only ground the Courier can **reach**: lines at
the knees and the chest from the feet to it are clear of every solid but
the ones the Courier stands in (`reaches`, `embeddingOf`). A rescue never
crosses a closed gate or a wall, nor lands in a shell. It falls back to the
last safe spot, then the checkpoint. A second automatic rescue within 2 s
skips the near search (the ground it found did not hold).

**No progress** (`TrapWatch`, over `NoProgressWatch` in never-stuck.ts,
shared by every clean room): no geometry at all, it sees the Courier pushed
(or jumping) 1.5 s and staying within 0.2 m. A wall stops a body too, so it
fires only for a trap: dead pushes at least 135 degrees apart (one way,
then back), or the feet sunk or boxed in. One push into a wall, a fence, a
corner or an NPC never fires: the way back or along is open. A dead jump
alone never fires either (a jump at a wall under a leaning rock goes
nowhere too), and only jumps that really started are fed to the watch
(`Player.jumps`), never a press refused during a dodge or a swing.

The last safe spot is open, static ground the Courier stood on and then
walked 0.5 m off (a trap is never left, so never kept); never on a train,
lift or car, in water, in a crease, or while the watch finds the spot
suspect (pushed going nowhere, feet sunk). Every teleport clears it
(`Unstuck.placed`). Riding, warping, zipping, dead, cutscenes: the game
owns the Courier and the watches stand down.

The pause menu (Settings, by Save now) has **Unstuck · 脫困**: off open
ground, the nearest open ground; on open ground, the last safe spot if it is
elsewhere; pressed again within 6 s, or nothing found, the checkpoint.

## Audit, 2026-12-08

Every shipped pin (401dbe5 .. 928a0e7) has the same `src/`: the world stamp
of each level is identical between the first pin and today, so no shipped
save was ever stranded by a world change. The holes were in trust: the v1
loader took any `version <= 1` blob and merged it unchecked (a checkpoint on
level 12 rejected the level build and stopped the boot; `x: null` reached
Rapier), and the final fight's checkpoint (10.9, -9) stood 14.1 m out on the
14 m pagoda hub, over the Throat. Now `PAGODA.respawn`, inside the rim.

## Round two, 2026-12-08

An adversarial review of b0f0ff5 found Nine Dragon mostly held; it named
the Dragon Line's level-1 landing (0.5 m inside a box), the gates built
after the save was placed, and the shared holes (no no-progress watch, a
newer save deleted, designed spots checked near, not at, their height).
All fixed and held by tests/never-stuck.test.ts.

Tests: tests/save.test.ts (envelope, nuke, versions, a newer save left
alone, field checks, the guard), tests/world-safety.test.ts (the real city
built headless through the boot order: stamp determinism and change,
designed respawns open, load placement, unstuck), tests/never-stuck.test.ts
(a post cage no geometric test sees freed, 10 s into walls and real
buildings never moved, feet sunk, rescues never through a closed gate, the
gates solid at boot, every dock landing, respawn and ride exit at its
exact teleport height, stood on and walked out of).

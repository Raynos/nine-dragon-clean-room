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
   reads a save. A save that cannot be read, or is of another version, is
   removed too, so the title never offers a dead Continue.
2. Every field is checked against the content (`sanitize`): finite numbers in
   range, known quest / item / weapon ids, enums, a checkpoint on level 1..9
   with finite coordinates. What fails takes its new-game value or is dropped.
3. `Game.placeFromSave` builds the checkpoint's level and compares stamps
   (`chooseLoadSpot` in src/core/safe-ground.ts):
   - stamp differs, or none: progress loads, the position is dropped, the
     Courier starts at the level's designed respawn (the Square on level 5,
     the Dragon Line dock elsewhere);
   - designed spot (`id`): resolved again in today's world;
   - then always: the spot must be **open ground** (finite, inside the cube,
     out of the black water, the capsule clear of every solid, walkable
     ground within 2.5 m under the feet) or it moves to the nearest open
     ground within 10 m, else the respawn.
4. `Rpg.setCheckpoint` refuses a spot that is not open ground, and `save()`
   never writes one (it falls back to the last good checkpoint, then the
   respawn).

## Unstuck

`src/core/unstuck.ts` watches the Courier every frame (`StuckWatch`):

| State                              | After   | Goes to                  |
| ---------------------------------- | ------- | ------------------------ |
| NaN / infinite position, velocity  | at once | checkpoint               |
| buried (feet and chest in a solid) | 0.5 s   | nearest open ground      |
| wedged (airborne, pushing, still)  | 0.5 s   | nearest open ground      |
| crease (airborne, still, V-notch)  | 0.5 s   | nearest open ground      |
| outside the cube walls             | 0.6 s   | last safe spot           |
| under the void (y < -6)            | at once | last safe spot           |
| the black water of the Sump        | at once | last safe spot, bitten   |

"Nearest open ground" falls back to the last safe spot, then the checkpoint.
The last safe spot is recorded only on open, static ground (never on a train,
lift or car, never in water or a crease). Riding, warping, zipping, dead,
cutscenes: the game owns the Courier and the watch stands down.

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

Tests: tests/save.test.ts (envelope, nuke, versions, field checks, the
guard), tests/world-safety.test.ts (the real city built headless: stamp
determinism and change, designed respawns open, load placement, unstuck).

// The world side of saves (docs/SAVES.md), against the real city built headless in real Rapier: the world
// stamp, open ground, where a loaded game is placed, the designed respawns, and the unstuck facility.
import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildCity, type CityData } from './headless-world';
import { G_PLAYER, G_WORLD, G_PLATFORM, Physics, groups } from '../src/core/physics';
import { SPAWN, floorY } from '../src/core/constants';
import { PAGODA } from '../src/world/rail';
import { PLACES } from '../src/game/data/places';
import {
  STUCK_SEC, StuckWatch, bodyBuried, chooseLoadSpot, designedSpot, findOpenGround, isOpenGround, planRescue, settle, spotFault,
  type StuckSample,
} from '../src/core/safe-ground';
import { loadContent } from '../src/game/content';
import { Rpg } from '../src/game/rpg';
import { readSave } from '../src/game/save';
import type { Checkpoint } from '../src/game/types';
import type { LevelBuild } from '../src/world/ctx';
import { memoryStorage, seeded } from './fixtures';
import { addBootSolids } from '../src/core/gates';
import { newGame } from '../src/game/state';

let city: CityData;
let phys: Physics;

/** the game's own boot order (Game.init): the shafts and the closed quest gates, then the levels */
async function physicsWith(levels: LevelBuild[]): Promise<Physics> {
  const p = await Physics.create();
  addBootSolids(p, city.shafts, newGame().flags);
  for (const b of levels) p.addLevel(b);
  p.refreshQueries();
  return p;
}
const PLACE_LEVEL = new Map(PLACES.map((p) => [p.id, p.level]));
/** what Game.resolveSpot does: the designed spot of a place, settled on its ground */
function resolve(p: Physics, id: string): Checkpoint | null {
  const lv = PLACE_LEVEL.get(id);
  const s = lv ? designedSpot(city.levels.get(lv)!.places, id) : null;
  if (!lv || !s) return null;
  const g = settle(p, s.x, s.y, s.z);
  return { level: lv, x: s.x, y: g ? g.y + 0.02 : s.y, z: s.z, id };
}
const respawnOf = (p: Physics) => (lv: number) => resolve(p, lv === 5 ? 'square' : `dock_${lv}`) ?? { level: 5, ...SPAWN, id: 'square' };

/** a big solid box on level 5 to bury a save in */
function bigBox(b: LevelBuild) {
  const box = b.colliders.find((c) => c.hx > 2.5 && c.hz > 2.5 && c.hy > 3 && c.y - c.hy <= floorY(5) + 0.5 && c.y - c.hy >= floorY(5) - 1)!;
  expect(box).toBeTruthy();
  return box;
}

beforeAll(async () => {
  city = await buildCity();
  phys = await physicsWith([...city.levels.values()]);
}, 120_000);

describe('world stamp', () => {
  it('is deterministic for every level: a second build in a fresh world, colliders in any order, same stamp', async () => {
    const again = await Physics.create();
    again.addBase([...city.shafts.colliders].reverse(), city.shafts.tris);
    for (const L of [9, 5, 1, 3, 7, 2, 8, 4, 6]) {
      const b = city.levels.get(L)!;
      again.addLevel({ ...b, colliders: [...b.colliders].reverse() });
    }
    for (let L = 1; L <= 9; L++) {
      expect(phys.stamp(L)).toMatch(/^[0-9a-f]{16}$/);
      expect(again.stamp(L)).toBe(phys.stamp(L));
    }
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].map((L) => phys.stamp(L))).size).toBe(9);
  });

  it('changes when a static collider on the level moves, is added or resizes, or the shafts change', async () => {
    const b = city.levels.get(5)!;
    const base = phys.stamp(5);
    const moved = b.colliders.map((c, i) => (i === 17 ? { ...c, x: c.x + 0.5 } : c));
    const grown = [...b.colliders, { x: SPAWN.x, y: SPAWN.y + 1, z: SPAWN.z, hx: 1, hy: 1, hz: 1, rotY: 0 }];
    const resized = b.colliders.map((c, i) => (i === 40 ? { ...c, hy: c.hy + 0.2 } : c));
    for (const cols of [moved, grown, resized]) {
      const p = await Physics.create();
      p.addBase(city.shafts.colliders, city.shafts.tris);
      p.addLevel({ ...b, colliders: cols });
      expect(p.stamp(5)).not.toBe(base);
    }
    const p = await Physics.create();
    p.addBase(city.shafts.colliders.slice(1), city.shafts.tris);
    p.addLevel(b);
    expect(p.stamp(5)).not.toBe(base);
  });

  it('ignores the Courier, mobs, rides and quest gates: they are not the world', async () => {
    const p = await physicsWith([city.levels.get(5)!]);
    const before = p.stamp(5);
    const hero = p.capsule(SPAWN.x, SPAWN.y + 0.9, SPAWN.z, 0.55, 0.32, G_PLAYER, G_WORLD | G_PLATFORM);
    p.capsule(3, SPAWN.y + 0.9, 100, 0.5, 0.4, 4, G_WORLD);
    const car = p.platform([{ x: 0, y: 0, z: 0, hx: 2, hy: 0.2, hz: 4, rotY: 0 }]);
    p.addStatic([{ x: 5, y: SPAWN.y + 1.5, z: 90, hx: 0.2, hy: 1.5, hz: 3, rotY: 0 }]); // a quest gate
    p.movePlatform(car, 10, SPAWN.y + 3, 80, 0.5);
    p.teleport(hero, 8, SPAWN.y + 0.9, 96);
    p.step();
    expect(p.computeStamp(5)).toBe(before);
  });
});

describe('every designed respawn in the current world is open ground', () => {
  // the next remaster that drops a rock on a dock or the Square fails here, not on a phone
  const ids = ['square', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((L) => `dock_${L}`)];
  for (const id of ids) {
    it(id, () => {
      const cp = resolve(phys, id);
      expect(cp, `${id} resolves`).not.toBeNull();
      expect(spotFault(phys, cp!.x, cp!.y, cp!.z)).toBeNull();
    });
  }
  it('the new-game spawn and the final fight\'s hub checkpoint', () => {
    expect(settle(phys, SPAWN.x, SPAWN.y, SPAWN.z)).not.toBeNull();
    const s = settle(phys, SPAWN.x, SPAWN.y, SPAWN.z)!;
    expect(spotFault(phys, s.x, s.y + 0.02, s.z)).toBeNull();
    expect(spotFault(phys, PAGODA.respawn.x, PAGODA.hubY + 0.02, PAGODA.respawn.z)).toBeNull();
    // the shipped spot was 14.1 m out on a 14 m hub: no ground under it
    expect(spotFault(phys, 10.9, PAGODA.hubY + 0.3, -9)).toBe('no-ground');
  });
});

describe('open ground', () => {
  it('names each fault', () => {
    const box = bigBox(city.levels.get(5)!);
    expect(spotFault(phys, Number.NaN, 0, 0)).toBe('nan');
    expect(spotFault(phys, 400, SPAWN.y, 0)).toBe('bounds');
    expect(spotFault(phys, 0, -100, 0)).toBe('bounds');
    expect(spotFault(phys, 200, 2, 200)).toBe('water');
    expect(spotFault(phys, box.x, floorY(5) + 0.02, box.z)).toBe('buried');
    expect(spotFault(phys, SPAWN.x, SPAWN.y + 6, SPAWN.z)).toBe('no-ground');
    // the runtime's per-frame probe (feet and chest) agrees, and a wall merely touched is not buried
    expect(bodyBuried(phys, box.x, floorY(5) + 0.02, box.z)).toBe(true);
    const sq = resolve(phys, 'square')!;
    expect(bodyBuried(phys, sq.x, sq.y, sq.z)).toBe(false);
    expect(bodyBuried(phys, box.x + box.hx + 0.33, floorY(5) + 0.02, box.z)).toBe(false);
  });
});

describe('a loaded game is placed on open ground', () => {
  const content = loadContent();

  it('a save whose position is inside a solid loads onto the nearest open ground', () => {
    const box = bigBox(city.levels.get(5)!);
    const saved: Checkpoint = { level: 5, x: box.x, y: floorY(5), z: box.z };
    const got = chooseLoadSpot(phys, saved, phys.stamp(5), phys.stamp(5), (c) => (c.id ? resolve(phys, c.id) : null), respawnOf(phys));
    expect(got.via).toBe('near');
    expect(isOpenGround(phys, got.cp.x, got.cp.y, got.cp.z)).toBe(true);
    expect(Math.hypot(got.cp.x - box.x, got.cp.z - box.z)).toBeLessThanOrEqual(Math.hypot(box.hx, box.hz) + 2);
  });

  it('a save with another world stamp keeps progress but starts at the designed respawn', () => {
    const st = memoryStorage();
    const rpg = new Rpg(content, null, seeded(1), { storage: st });
    rpg.state.cash = 999;
    const box = bigBox(city.levels.get(5)!);
    rpg.state.checkpoint = { level: 5, x: box.x + 1, y: floorY(5), z: box.z };
    rpg.posWorld = 'f00df00df00df00d'; // written by an older world
    rpg.save();
    const loaded = readSave(st, content)!;
    expect(loaded.state.cash).toBe(999);
    const got = chooseLoadSpot(phys, loaded.state.checkpoint, loaded.world, phys.stamp(5), (c) => (c.id ? resolve(phys, c.id) : null), respawnOf(phys));
    expect(got).toMatchObject({ via: 'respawn', reason: 'world changed', cp: resolve(phys, 'square')! });
    // on another level: that level's dock
    const got7 = chooseLoadSpot(phys, { level: 7, x: 1, y: floorY(7), z: 1 }, 'f00df00df00df00d', phys.stamp(7), () => null, respawnOf(phys));
    expect(got7.cp.id).toBe('dock_7');
    // and a save with no stamp at all trusts no position
    expect(chooseLoadSpot(phys, { level: 7, x: 1, y: floorY(7), z: 1 }, null, phys.stamp(7), () => null, respawnOf(phys)).reason).toBe('no world stamp');
  });

  it('a designed spot is resolved again in today\'s world; a matching open spot is kept', () => {
    const d = resolve(phys, 'dock_3')!;
    const got = chooseLoadSpot(phys, { level: 3, x: 0, y: 0, z: 0, id: 'dock_3' }, phys.stamp(3), phys.stamp(3), (c) => resolve(phys, c.id!), respawnOf(phys));
    expect(got).toMatchObject({ via: 'resolved', cp: d });
    const kept = chooseLoadSpot(phys, { ...d, id: undefined }, phys.stamp(3), phys.stamp(3), () => null, respawnOf(phys));
    expect(kept.via).toBe('saved');
  });

  it('save() with the real world never writes a buried spot', () => {
    const st = memoryStorage();
    const rpg = new Rpg(content, null, seeded(1), { storage: st });
    rpg.guard = {
      stamp: (lv) => phys.stamp(lv),
      open: (cp) => !spotFault(phys, cp.x, cp.y, cp.z),
      respawn: (lv) => respawnOf(phys)(lv),
    };
    const box = bigBox(city.levels.get(5)!);
    expect(rpg.setCheckpoint(5, box.x, floorY(5), box.z)).toBe(false);
    rpg.state.checkpoint = { level: 5, x: box.x, y: floorY(5), z: box.z };
    rpg.save();
    const cp = readSave(st, content)!.state.checkpoint;
    expect(isOpenGround(phys, cp.x, cp.y, cp.z)).toBe(true);
  });
});

describe('the unstuck facility', () => {
  const sample = (o: Partial<StuckSample>): StuckSample => ({ x: 0, y: 100, z: 100, vx: 0, vy: 0, vz: 0, grounded: true, pushing: false, exempt: false, buried: false, ...o });
  const run = (w: StuckWatch, sec: number, o: Partial<StuckSample>) => { let k = null; for (let t = 0; t < sec && !k; t += 1 / 60) k = w.update(1 / 60, sample(o)); return k; };

  it('NaN or infinite position / velocity: at once', () => {
    expect(new StuckWatch().update(1 / 60, sample({ x: Number.NaN }))).toBe('nan');
    expect(new StuckWatch().update(1 / 60, sample({ vy: Infinity }))).toBe('nan');
  });
  it('buried at feet and chest for half a second, pushed or not', () => {
    expect(run(new StuckWatch(), STUCK_SEC - 0.05, { buried: true })).toBeNull();
    expect(run(new StuckWatch(), STUCK_SEC + 0.05, { buried: true })).toBe('buried');
    expect(run(new StuckWatch(), STUCK_SEC + 0.05, { buried: true, pushing: true })).toBe('buried');
  });
  it('airborne and not moving: wedged when pushing, crease when not', () => {
    expect(run(new StuckWatch(), 0.7, { grounded: false, pushing: true })).toBe('wedged');
    expect(run(new StuckWatch(), 0.7, { grounded: false })).toBe('crease');
  });
  it('out of the cube for a moment, or under the void', () => {
    expect(run(new StuckWatch(), 0.3, { x: 260 })).toBeNull();
    expect(run(new StuckWatch(), 0.8, { x: 260 })).toBe('bounds');
    expect(new StuckWatch().update(1 / 60, sample({ y: -20 }))).toBe('fallen');
  });
  it('never fires while standing, walking into a wall, falling, or while the game owns the Courier', () => {
    expect(run(new StuckWatch(), 3, { grounded: true, pushing: true })).toBeNull();
    const w = new StuckWatch();
    let k = null;
    for (let i = 0; i < 180 && !k; i++) k = w.update(1 / 60, sample({ grounded: false, y: 100 - i * 0.2, vy: -12 }));
    expect(k).toBeNull();
    expect(run(new StuckWatch(), 3, { exempt: true, buried: true, grounded: false, x: 300 })).toBeNull();
  });

  it('buried in a building: the nearest open ground', () => {
    const box = bigBox(city.levels.get(5)!);
    const plan = planRescue(phys, 'buried', { x: box.x, y: floorY(5), z: box.z }, null);
    expect(plan.via).toBe('near');
    expect(isOpenGround(phys, plan.spot!.x, plan.spot!.y, plan.spot!.z)).toBe(true);
  });

  it('held in a V-notch by the real character controller: detected, and put on open ground', async () => {
    const p = await Physics.create();
    const body = p.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const g = groups(G_WORLD, 0xffff);
    p.world.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, 49.5, 0).setCollisionGroups(g), body); // floor at y 50
    // two walls leaning in, meeting 0.4 m apart: a crease the capsule cannot fall through
    const tilt = 0.6;
    for (const s of [-1, 1]) {
      p.world.createCollider(RAPIER.ColliderDesc.cuboid(0.3, 3, 3).setTranslation(s * (0.2 + 0.3 + 3 * Math.sin(tilt)), 53 + 3, 0)
        .setRotation({ x: 0, y: 0, z: Math.sin((s * tilt) / 2), w: Math.cos((s * tilt) / 2) }).setCollisionGroups(g), body);
    }
    p.refreshQueries();
    const cap = p.capsule(0, 58, 0, 0.55, 0.32, G_PLAYER, G_WORLD | G_PLATFORM);
    const w = new StuckWatch();
    const out = { x: 0, y: 0, z: 0 };
    let vy = 0, kind = null, grounded = false;
    for (let i = 0; i < 240 && !kind; i++) {
      vy = grounded ? -2 : Math.max(-40, vy - 40 / 60);
      grounded = p.move(cap, 0, vy / 60, 0, out);
      p.step();
      const t = cap.body.translation();
      kind = w.update(1 / 60, sample({ x: t.x, y: t.y - 0.87, z: t.z, vy, grounded, buried: false }));
    }
    const t = cap.body.translation();
    expect(t.y - 0.87).toBeGreaterThan(51); // held well above the floor: really stuck
    expect(kind).toBe('crease');
    const plan = planRescue(p, kind!, { x: t.x, y: t.y - 0.87, z: t.z }, null);
    expect(plan.via).toBe('near');
    expect(isOpenGround(p, plan.spot!.x, plan.spot!.y, plan.spot!.z)).toBe(true);
  });

  it('out of bounds or fallen: the last safe spot, else the respawn; NaN: the respawn', () => {
    const safe = resolve(phys, 'square')!;
    expect(planRescue(phys, 'bounds', { x: 300, y: 100, z: 0 }, safe)).toEqual({ via: 'safe', spot: safe });
    expect(planRescue(phys, 'fallen', { x: 0, y: -30, z: 0 }, safe)).toEqual({ via: 'safe', spot: safe });
    expect(planRescue(phys, 'fallen', { x: 0, y: -30, z: 0 }, null).via).toBe('respawn');
    expect(planRescue(phys, 'nan', { x: Number.NaN, y: 0, z: 0 }, safe).via).toBe('respawn');
    // a last safe spot that is no longer open is not used
    const box = bigBox(city.levels.get(5)!);
    expect(planRescue(phys, 'bounds', { x: 300, y: 100, z: 0 }, { x: box.x, y: floorY(5), z: box.z }).via).toBe('respawn');
  });

  it('the nearest open ground search reaches ~10 m and no further', () => {
    const near = findOpenGround(phys, SPAWN.x, SPAWN.y + 30, SPAWN.z);
    expect(near).toBeNull(); // 30 m up in the air: nothing to stand on within the rings
  });
});

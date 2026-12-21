// Never stuck (project/archive/v1/SAVES.md), on synthetic boxes: the no-progress watch (a trap freed, a wall never),
// rescues that never cross a closed gate, and the load spot. Ported from V1's tests/never-stuck.test.ts,
// never-stuck-player.test.ts and world-safety.test.ts; the hero is the real Mover.
import { describe, expect, it } from 'vitest';
import { GateSolids } from '../src/core/gates';
import type { Vec } from '../src/core/hook';
import { NO_PROGRESS } from '../src/core/never-stuck';
import { turn, type BoxCol } from '../src/core/physics';
import type { Place } from '../src/core/place';
import {
  STUCK_SEC, StuckWatch, TrapWatch, bodyBuried, chooseLoadSpot, findOpenGround, insideSolidMesh, isOpenGround, planRescue, spotFault,
  type CheckpointLike, type StuckSample,
} from '../src/core/safe-ground';
import { cellOf } from '../src/core/space';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';

type Stick = (t: number) => [number, number];
interface Run { kind: string | null; at: Vec; moved: number }

/** The real hero with the runtime's two watches, until the first stuck state named. */
function drive(p: Place, from: Vec, secs: number, stick: Stick, each: (b: Bot, t: number) => void = () => {}): Run {
  const b = new Bot(p, from), h = b.hero, watch = new StuckWatch(), trap = new TrapWatch();
  trap.reset(h.pos);
  let kind: string | null = null, jumps = h.jumps;
  const t0 = b.pad.now;
  for (let i = 0; i < secs / M.tick && !kind; i++) {
    const [sx, sz] = stick(b.pad.now - t0);
    b.stick(sx, sz);
    each(b, b.pad.now - t0);
    b.tick();
    const probe = i % 6 === 0, jumped = h.jumps !== jumps;
    jumps = h.jumps;
    kind = watch.update(M.tick, { ...h.pos, vx: h.vel.x, vy: h.vel.y, vz: h.vel.z, grounded: h.grounded, pushing: Math.hypot(sx, sz) > 0.3, exempt: false, buried: probe ? bodyBuried(p.phys, h.pos.x, h.pos.y, h.pos.z) : null })
      ?? trap.step(p.phys, M.tick, h.pos, true, sx, sz, jumped, !h.grounded && h.vel.y <= 0, probe);
  }
  b.remove();
  return { kind, at: { ...h.pos }, moved: Math.hypot(h.pos.x - from.x, h.pos.z - from.z) };
}
const still: Stick = () => [0, 0];
const way = (a: number): Stick => () => [Math.sin(a), Math.cos(a)];
const DIRS8 = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
/** tap jump every `s` seconds */
const jumping = (s: number) => { let next = 0; return (b: Bot, t: number) => { if (t >= next) { next = t + s; b.pad.tap('jump'); } }; };

/** eight thin posts round (0, 0), 0.6 m out: gaps of 0.3 m the hero cannot pass; no geometric test sees a trap */
const cage = (lid: boolean): BoxCol[] => [
  ...DIRS8.map((a) => box(Math.sin(a) * 0.6, 52, Math.cos(a) * 0.6, 0.08, 2, 0.08)),
  ...(lid ? [box(0, 52.05, 0, 0.7, 0.05, 0.7)] : []),
];
const ORIGIN50 = { x: 0, y: 50, z: 0 };

describe('the no-progress watch frees a trap no geometric test sees', () => {
  it('the cage reads as open ground to every geometric check (why the watch exists)', async () => {
    const { phys } = await rig(cage(false));
    expect(spotFault(phys, 0, 50.02, 0)).toBeNull();
    expect(bodyBuried(phys, 0, 50.02, 0)).toBe(false);
  });

  it('a cage of posts: freed once the stick swings back, onto open ground outside it', async () => {
    const p = await rig(cage(false));
    const run = drive(p, ORIGIN50, 6, (t) => (t < 1 ? [1, 0] : [-1, 0]));
    expect(run.moved).toBeLessThan(0.3); // really held
    expect(run.kind).toBe('trapped');
    const plan = planRescue(p.phys, 'trapped', run.at, null);
    expect(plan.via).toBe('near');
    expect(Math.hypot(plan.spot!.x, plan.spot!.z)).toBeGreaterThan(0.6 + M.bodyRadius);
    expect(isOpenGround(p.phys, plan.spot!.x, plan.spot!.y, plan.spot!.z)).toBe(true);
    // and from there the hero walks off
    expect(Math.max(...DIRS8.map((a) => drive(p, plan.spot!, 1, way(a)).moved))).toBeGreaterThan(2);
  });

  it('a cage under a lid: freed by dead pushes one way, then back (a dead jump alone is never a trap)', async () => {
    const p = await rig(cage(true));
    expect(drive(p, ORIGIN50, 6, way(0.3), jumping(0.5)).kind).toBeNull();
    const run = drive(p, ORIGIN50, 6, (t) => (t < 1 ? [Math.sin(0.3), Math.cos(0.3)] : [-Math.sin(0.3), -Math.cos(0.3)]));
    expect(run.kind).toBe('trapped');
  });

  it('never fires on a hero pushing into a wall for 10 s, into a corner both ways, or jumping at a wall', async () => {
    // a wall at x = 1 (the hero stands at x = 0), and a second wall at z = 1 making a corner
    const p = await rig([box(1.5, 53, 0, 0.5, 3, 10), box(-5, 53, 1.5, 6, 3, 0.5)]);
    const wall = drive(p, { x: 0, y: 50, z: -3 }, 10, way(Math.PI / 2));
    expect(wall.kind).toBeNull();
    expect(wall.at.x).toBeGreaterThan(0.5); // it did walk up to the wall and stayed pressed on it
    // into the corner, then each wall in turn (dead pushes 90 degrees apart at most)
    expect(drive(p, ORIGIN50, 10, (t) => (t < 3 ? [0.7, 0.7] : t < 6 ? [1, 0] : t < 8 ? [0, 1] : [0.7, 0.7])).kind).toBeNull();
    expect(drive(p, { x: 0, y: 50, z: -3 }, 10, way(Math.PI / 2), jumping(0.7)).kind).toBeNull();
    expect(drive(p, { x: -3, y: 50, z: -3 }, 10, still).kind).toBeNull();
  });

  it('never fires on a jump pressed during a dodge into a wall, or one jump under a rock leaning over it', async () => {
    const wall = box(1.5, 53, 0, 0.5, 3, 10), rock = box(0.7, 52.08, 0, 0.6, 0.25, 10);
    // (the rock hangs 1.83 m up: the body needs 1.80, its height and a skin above and below)
    const once = (t0: number, a: 'jump' | 'dodge') => { let done = false; return (b: Bot, t: number) => { if (!done && t >= t0) { done = true; b.pad.tap(a); } }; };
    const dodge = once(0.3, 'dodge'), jump = once(0.37, 'jump');
    for (const [boxes, each] of [[[wall], (b: Bot, t: number) => { dodge(b, t); jump(b, t); }], [[wall, rock], once(0.3, 'jump')]] as const) {
      const p = await rig([...boxes]);
      const r = drive(p, ORIGIN50, 6, way(Math.PI / 2), each);
      expect(r.kind).toBeNull();
      expect(r.moved).toBeLessThan(1.5);
      expect(drive(p, r.at, 1, way(-Math.PI / 2)).moved).toBeGreaterThan(3);
    }
  });

  it('a spot the hero is pushed on going nowhere is suspect (never kept as safe nor saved)', async () => {
    const { phys } = await rig(cage(false));
    for (const [push, suspect] of [[1, true], [0, false]] as const) {
      const t = new TrapWatch();
      t.reset(ORIGIN50);
      for (let i = 0; i < 40; i++) t.step(phys, M.tick, ORIGIN50, true, push, 0, false, false);
      expect(t.suspect).toBe(suspect);
    }
    expect(NO_PROGRESS.hold).toBe(1.5);
  });

  it('feet sunk in a slab with the chest clear: caught by the feet ball and freed', async () => {
    // a 0.3 m slab the feet stand 0.2 m deep in: feet AND chest would miss it
    const { phys } = await rig([box(0, 50.15, 0, 3, 0.15, 3)]), at = { x: 0, y: 50.1, z: 0 };
    expect(bodyBuried(phys, 0, 50.1, 0)).toBe(false);
    expect(spotFault(phys, 0, 50.1, 0)).toBe('buried');
    const t = new TrapWatch();
    t.reset(at);
    let k = null;
    for (let i = 0; i < 60 && !k; i++) k = t.step(phys, M.tick, at, true, 0, 0, false, false);
    expect(k).toBe('sunk');
    const { spot } = planRescue(phys, 'sunk', at, null);
    expect(isOpenGround(phys, spot!.x, spot!.y, spot!.z)).toBe(true);
  });

  it('held in a notch between two leaning walls: named a crease, and put on open ground', async () => {
    const tilt = 0.6;
    const p = await rig([-1, 1].map((s) => ({ ...box(s * (0.5 + 3 * Math.sin(tilt)), 56, 0, 0.3, 3, 3), rot: turn('z', s * tilt) })));
    const r = drive(p, { x: 0, y: 57, z: 0 }, 4, still);
    expect(r.at.y).toBeGreaterThan(51); // held well over the floor
    expect(r.kind).toBe('crease');
    const { via, spot } = planRescue(p.phys, 'crease', r.at, null);
    expect(via).toBe('near');
    expect(isOpenGround(p.phys, spot!.x, spot!.y, spot!.z)).toBe(true);
  });
});

describe('rescues never cross a wall or a closed gate', () => {
  it('buried in a block beside a closed gate: the rescue stays on this side', async () => {
    const { phys } = await rig([box(3.2, 54, 0, 3, 4, 3)]); // an 8 m block at x 0.2..6.2
    const gs = new GateSolids(phys, [{ id: 'g', x: 0, y: 50, z: 0, rot: 0, w: 30 }]); // a 30 m gate across x = 0
    gs.sync({});
    phys.refreshQueries();
    const hero = { x: 1, y: 50, z: 0 };
    expect(spotFault(phys, hero.x, hero.y, hero.z)).toBe('buried');
    // without the reach test the nearest open ground is 1.6 m away, through the gate
    expect(findOpenGround(phys, hero.x, hero.y, hero.z)!.x).toBeLessThan(0);
    const plan = planRescue(phys, 'buried', hero, null);
    expect(plan.via).toBe('near');
    expect(plan.spot!.x).toBeGreaterThan(0.2);
    expect(isOpenGround(phys, plan.spot!.x, plan.spot!.y, plan.spot!.z)).toBe(true);
    // the gate opened: the way through is fair
    gs.sync({ 'used:g': true });
    expect(gs.isOpen('g')).toBe(true);
    phys.refreshQueries();
    expect(planRescue(phys, 'buried', hero, null).spot!.x).toBeLessThan(0);
  });

  it('out of bounds or fallen: the last safe spot while it is open, else the respawn; NaN: the respawn', async () => {
    const { phys } = await rig([box(10, 53, 10, 2, 3, 2)]);
    const safe = { x: 0, y: 50.02, z: 0 }, out = { x: 300, y: 100, z: 0 };
    expect(planRescue(phys, 'bounds', out, safe)).toEqual({ via: 'safe', spot: safe });
    expect(planRescue(phys, 'fallen', { x: 0, y: -30, z: 0 }, null).via).toBe('respawn');
    expect(planRescue(phys, 'nan', { x: NaN, y: 0, z: 0 }, safe).via).toBe('respawn');
    expect(planRescue(phys, 'bounds', out, { x: 10, y: 50, z: 10 }).via).toBe('respawn');
    expect(findOpenGround(phys, 0, 80, 0)).toBeNull(); // 30 m up: nothing to stand on near
  });
});

describe('open ground in the cube', () => {
  it('names each fault', async () => {
    const { phys } = await rig([box(10, 53, 10, 2, 3, 2), { ...box(-10, 50, 0, 3, 0.5, 6), rot: turn('x', 1.1) }]);
    expect(spotFault(phys, NaN, 0, 0)).toBe('nan');
    for (const [x, y, z] of [[251, 50, 0], [0, 50, -251], [0, -13, 0], [0, 600, 0]]) expect(spotFault(phys, x, y, z)).toBe('bounds');
    expect(spotFault(phys, 10, 50.02, 10)).toBe('buried');
    expect(spotFault(phys, 0, 56, 0)).toBe('no-ground');
    expect(spotFault(phys, 0, 50.02, 0)).toBeNull();
    expect(bodyBuried(phys, 10 + 2 + M.bodyRadius + 0.01, 50.02, 10)).toBe(false); // a wall merely touched
  });

  it('sees the inside of a closed mesh, though Rapier sees only its skin', async () => {
    const p = await rig();
    const v = [-2, 50, -2, 2, 50, -2, 2, 50, 2, -2, 50, 2, -2, 55, -2, 2, 55, -2, 2, 55, 2, -2, 55, 2];
    const idx = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 5, 1, 0, 4, 5, 3, 2, 6, 3, 6, 7, 0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2];
    p.phys.addStatic([], { verts: v, idx });
    p.phys.refreshQueries();
    expect(insideSolidMesh(p.phys, 0, 50.5, 0)).not.toBeNull();
    expect(insideSolidMesh(p.phys, 5, 50.5, 0)).toBeNull();
    expect(spotFault(p.phys, 0, 50.02, 0)).toBe('buried');
  });
});

describe('a loaded game is placed on open ground, its position trusted by the stamp of its cell', () => {
  it('kept, moved near, resolved by name, or sent to the respawn', async () => {
    const { phys } = await rig([box(10, 53, 10, 2, 3, 2)]);
    const cell = cellOf(5, 50, 5), stamp = phys.stamp(cellOf(5, 49.5, 5))!, home = { cell, x: 0, y: 50.02, z: 0, id: 'home' };
    const load = (cp: CheckpointLike, world: string | null, resolve: (c: CheckpointLike) => CheckpointLike | null = () => null) => chooseLoadSpot(phys, cp, world, stamp, resolve, () => home);
    const open = { cell, x: 5, y: 50.02, z: 5 }, buried = { cell, x: 10, y: 50, z: 10 };
    expect(stamp).toBeTruthy();
    expect(load(open, stamp)).toMatchObject({ via: 'saved', cp: open });
    const near = load(buried, stamp);
    expect(near.via).toBe('near');
    expect(isOpenGround(phys, near.cp.x, near.cp.y, near.cp.z)).toBe(true);
    expect(load({ ...buried, id: 'dock' }, stamp, () => ({ ...open, id: 'dock' }))).toMatchObject({ via: 'resolved', cp: { id: 'dock' } });
    expect(load(open, 'f00df00df00df00d')).toMatchObject({ via: 'respawn', reason: 'world changed', cp: home });
    expect(load(open, null)).toMatchObject({ via: 'respawn', reason: 'no world stamp' });
  });
});

describe('the stuck watch', () => {
  const sample = (o: Partial<StuckSample>): StuckSample => ({ x: 0, y: 100, z: 100, vx: 0, vy: 0, vz: 0, grounded: true, pushing: false, exempt: false, buried: false, ...o });
  const run = (sec: number, o: Partial<StuckSample>) => { const w = new StuckWatch(); let k = null; for (let t = 0; t < sec && !k; t += M.tick) k = w.update(M.tick, sample(o)); return k; };

  it('names each state once it has lasted, and nothing that is only a wall, a fall or a cutscene', () => {
    expect(run(0.01, { x: NaN })).toBe('nan');
    expect(run(0.01, { vy: Infinity })).toBe('nan');
    expect(run(STUCK_SEC - 0.05, { buried: true })).toBeNull();
    expect(run(STUCK_SEC + 0.05, { buried: true })).toBe('buried');
    expect(run(0.7, { grounded: false, pushing: true })).toBe('wedged');
    expect(run(0.7, { grounded: false })).toBe('crease');
    expect(run(0.3, { x: 260 })).toBeNull();
    expect(run(0.8, { x: 260 })).toBe('bounds');
    expect(run(0.01, { y: -20 })).toBe('fallen');
    expect(run(3, { pushing: true })).toBeNull();
    expect(run(3, { exempt: true, buried: true, grounded: false, x: 300 })).toBeNull();
  });
});

// Never stuck, round two (docs/SAVES.md): the holes an adversarial review found after b0f0ff5, each held
// here. The no-progress watch (a trap freed, a wall never), rescues that never cross a closed gate, the
// gates built before the save places the Courier, the Dragon Line's level-1 landing, and every designed
// spot (respawns, travel landings, ride exits) at the exact height it teleports to, walked out of.
// Real Rapier, the real city built headless through the game's own boot order.
import { beforeAll, describe, expect, it } from 'vitest';
import { buildCity, type CityData } from './headless-world';
import { G_PLAYER, G_PLATFORM, G_WORLD, Physics } from '../src/core/physics';
import { floorY } from '../src/core/constants';
import { RIDE_EXITS } from '../src/world/rail';
import { PLACES } from '../src/game/data/places';
import { GateSolids, addBootSolids, gateSpots } from '../src/core/gates';
import { newGame } from '../src/game/state';
import {
  StuckWatch, TrapWatch, bodyBuried, chooseLoadSpot, designedSpot, findOpenGround, isOpenGround, planRescue, settle, spotFault,
  type Spot,
} from '../src/core/safe-ground';
import { NO_PROGRESS } from '../src/core/never-stuck';
import type { Checkpoint } from '../src/game/types';
import type { BoxCol } from '../src/world/ctx';

let city: CityData;
let phys: Physics;
let gates: GateSolids;

const PLACE_LEVEL = new Map(PLACES.map((p) => [p.id, p.level]));
/** Game.resolveSpot: a designed spot of a place, settled on its ground */
function resolve(p: Physics, id: string): Checkpoint | null {
  const lv = PLACE_LEVEL.get(id) ?? (id.startsWith('dock_') ? Number(id.slice(5)) : undefined);
  const s = lv ? designedSpot(city.levels.get(lv)!.places, id) : null;
  if (!lv || !s) return null;
  const g = settle(p, s.x, s.y, s.z);
  return { level: lv, x: s.x, y: g ? g.y + 0.02 : s.y, z: s.z, id };
}

beforeAll(async () => {
  city = await buildCity();
  phys = await Physics.create();
  // Game.init's order: the shafts and the closed gates (a new game's progress), then the levels
  gates = addBootSolids(phys, city.shafts, newGame().flags);
  for (const b of city.levels.values()) phys.addLevel(b);
  phys.refreshQueries();
}, 120_000);

// ---------------------------------------------------------------- a Courier in real Rapier

const DT = 1 / 60;
type Stick = (t: number) => [number, number];
interface Run { kind: string | null; at: Spot; moved: number }

/**
 * Player.update's walk in miniature (run 6.3 m/s, gravity 40, jump 10.6 m/s) through the real character
 * controller, with the runtime's two watches (core/unstuck.ts): the StuckWatch fed the 10 Hz buried probe,
 * and the TrapWatch (no progress, feet ball). Stops at the first stuck state named.
 */
function drive(p: Physics, from: Spot, secs: number, stick: Stick, jumpEvery = 0): Run {
  const cap = p.capsule(from.x, from.y + 0.87, from.z, 0.55, 0.32, G_PLAYER, G_WORLD | G_PLATFORM);
  const watch = new StuckWatch(), trap = new TrapWatch(), out = { x: 0, y: 0, z: 0 };
  trap.reset(from);
  let vy = 0, gr = true, kind: string | null = null, lastJump = -1e9;
  const at = { ...from };
  for (let i = 0; i < secs * 60 && !kind; i++) {
    const t = i * DT, [sx, sz] = stick(t);
    let jumped = false;
    if (jumpEvery && gr && t - lastJump >= jumpEvery) { vy = 10.6; gr = false; jumped = true; lastJump = t; }
    else if (!gr) vy -= 40 * DT;
    const dy = (gr && vy <= 0 ? Math.max(vy, -0.5) : vy) * DT;
    const g2 = p.move(cap, sx * 6.3 * DT, dy, sz * 6.3 * DT, out);
    p.step();
    const tr = cap.body.translation();
    at.x = tr.x; at.y = tr.y - 0.87; at.z = tr.z;
    if (vy > 0 && out.y < dy * 0.5 - 1e-4) vy = 0;
    gr = g2 && vy <= 0.5; if (gr && vy < 0) vy = -2;
    const probe = i % 6 === 0;
    const pushing = Math.hypot(sx, sz) > 0.3;
    kind = watch.update(DT, { ...at, vx: sx * 6.3, vy, vz: sz * 6.3, grounded: gr, pushing, exempt: false, buried: probe ? bodyBuried(p, at.x, at.y, at.z) : null })
      ?? trap.step(p, DT, at, true, sx, sz, jumped, !gr && vy <= 0, probe);
  }
  p.removeCapsule(cap);
  p.step();
  return { kind, at, moved: Math.hypot(at.x - from.x, at.z - from.z) };
}
const still: Stick = () => [0, 0];
const way = (a: number): Stick => () => [Math.sin(a), Math.cos(a)];
const DIRS8 = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

/** a bare test rig: a 60 m floor at y 50 and whatever boxes are given */
async function rig(boxes: BoxCol[]): Promise<Physics> {
  const p = await Physics.create();
  p.addStatic([{ x: 0, y: 49.5, z: 0, hx: 30, hy: 0.5, hz: 30, rotY: 0 }, ...boxes]);
  p.refreshQueries();
  return p;
}
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz, rotY: 0 });
/** eight thin posts round (0, 0), 0.6 m out: gaps of 0.3 m, the Courier (0.64 m wide) cannot pass; no geometric test sees a trap */
const cage = (lid: boolean): BoxCol[] => [
  ...DIRS8.map((a) => box(Math.sin(a) * 0.6, 52, Math.cos(a) * 0.6, 0.08, 2, 0.08)),
  ...(lid ? [box(0, 52.05, 0, 0.7, 0.05, 0.7)] : []),
];
const ORIGIN50 = { x: 0, y: 50, z: 0 };

describe('the no-progress watch frees a trap no geometric test sees', () => {
  it('the cage reads as open ground to every geometric check (why the watch exists)', async () => {
    const p = await rig(cage(false));
    expect(spotFault(p, 0, 50.02, 0)).toBeNull();
    expect(bodyBuried(p, 0, 50.02, 0)).toBe(false);
  });

  it('a cage of posts: freed once the stick swings back, onto open ground outside it', async () => {
    const p = await rig(cage(false));
    const run = drive(p, ORIGIN50, 6, (t) => (t < 1 ? [1, 0] : [-1, 0]));
    expect(run.moved).toBeLessThan(0.3); // really held
    expect(run.kind).toBe('trapped');
    const plan = planRescue(p, 'trapped', run.at, null);
    expect(plan.via).toBe('near');
    expect(Math.hypot(plan.spot!.x, plan.spot!.z)).toBeGreaterThan(0.6 + 0.32);
    expect(isOpenGround(p, plan.spot!.x, plan.spot!.y, plan.spot!.z)).toBe(true);
    // and from there the Courier walks off
    expect(Math.max(...DIRS8.map((a) => drive(p, plan.spot!, 1, way(a)).moved))).toBeGreaterThan(2);
  });

  it('a cage under a lid: freed by dead pushes one way, then back (a dead jump alone is never a trap)', async () => {
    const p = await rig(cage(true));
    expect(drive(p, ORIGIN50, 6, way(0.3), 0.5).kind).toBeNull();
    const run = drive(p, ORIGIN50, 6, (t) => (t < 1 ? [Math.sin(0.3), Math.cos(0.3)] : [-Math.sin(0.3), -Math.cos(0.3)]));
    expect(run.kind).toBe('trapped');
  });

  it('never fires on a Courier pushing into a wall for 10 s, into a corner both ways, or jumping at a wall', async () => {
    // a wall at x = 1 (the Courier stands at x = 0), and a second wall at z = 1 making a corner
    const p = await rig([box(1.5, 53, 0, 0.5, 3, 10), box(-5, 53, 1.5, 6, 3, 0.5)]);
    const wall = drive(p, { x: 0, y: 50, z: -3 }, 10, way(Math.PI / 2));
    expect(wall.kind).toBeNull();
    expect(wall.at.x).toBeGreaterThan(0.5); // it did walk up to the wall and stayed pressed on it
    // into the corner, then each wall in turn (dead pushes 90 degrees apart at most)
    const corner = drive(p, { x: 0, y: 50, z: 0 }, 10, (t) => (t < 3 ? [0.7, 0.7] : t < 6 ? [1, 0] : t < 8 ? [0, 1] : [0.7, 0.7]));
    expect(corner.kind).toBeNull();
    const jump = drive(p, { x: 0, y: 50, z: -3 }, 10, way(Math.PI / 2), 0.7);
    expect(jump.kind).toBeNull();
    // standing still, settling, for 10 s
    expect(drive(p, { x: -3, y: 50, z: -3 }, 10, still).kind).toBeNull();
  });

  it('never fires on a Courier pushing into a real building on Taiping Ward for 10 s', () => {
    // big unrotated blocks standing on the street, with open ground right off their -x face
    let tried = 0;
    for (const b of city.levels.get(5)!.colliders) {
      if (!(b.hx > 2.5 && b.hz > 2.5 && b.hy > 3 && !b.rotY && b.y - b.hy <= floorY(5) + 0.5 && b.y - b.hy >= floorY(5) - 1)) continue;
      const g = settle(phys, b.x - b.hx - 0.5, floorY(5) + 0.5, b.z, 1);
      if (!g || spotFault(phys, g.x, g.y + 0.02, g.z)) continue;
      const s = { x: g.x, y: g.y + 0.02, z: g.z };
      // push +x into it for 10 s: pressed on its face, never moved
      const run = drive(phys, s, 10, way(Math.PI / 2));
      expect(run.kind).toBeNull();
      expect(run.at.x).toBeGreaterThan(s.x + 0.1);
      if (++tried === 3) break;
    }
    expect(tried).toBe(3);
  });

  it('a spot the Courier is pushed on going nowhere is suspect (never kept as safe nor saved)', async () => {
    const p = await rig(cage(false));
    const t = new TrapWatch();
    t.reset(ORIGIN50);
    for (let i = 0; i < 40; i++) t.step(p, DT, ORIGIN50, true, 1, 0, false, false);
    expect(t.suspect).toBe(true);
    t.reset(ORIGIN50);
    for (let i = 0; i < 40; i++) t.step(p, DT, ORIGIN50, true, 0, 0, false, false);
    expect(t.suspect).toBe(false);
    expect(NO_PROGRESS.hold).toBe(1.5);
  });

  it('feet sunk in a slab with the chest clear: caught by the feet ball and freed', async () => {
    // a 0.3 m slab the feet stand 0.2 m deep in: the chest is clear, the old buried test (feet AND chest) missed it
    const p = await rig([box(0, 50.15, 0, 3, 0.15, 3)]);
    expect(bodyBuried(p, 0, 50.1, 0)).toBe(false);
    expect(spotFault(p, 0, 50.1, 0)).toBe('buried');
    const t = new TrapWatch();
    t.reset({ x: 0, y: 50.1, z: 0 });
    let k = null;
    for (let i = 0; i < 60 && !k; i++) k = t.step(p, DT, { x: 0, y: 50.1, z: 0 }, true, 0, 0, false, false);
    expect(k).toBe('sunk');
    const plan = planRescue(p, 'sunk', { x: 0, y: 50.1, z: 0 }, null);
    expect(isOpenGround(p, plan.spot!.x, plan.spot!.y, plan.spot!.z)).toBe(true);
  });
});

describe('rescues never cross a wall or a closed gate', () => {
  it('buried in a block beside a closed gate: the rescue stays on this side', async () => {
    const p = await Physics.create();
    p.addStatic([box(0, 49.5, 0, 30, 0.5, 30), box(3.2, 54, 0, 3, 4, 3)]); // the floor; an 8 m block at x 0.2..6.2
    // a 30 m quest gate across x = 0 (built the way the game builds one)
    const gs = new GateSolids(p, [{ kind: 'gate', x: 0, y: 50, z: 0, rot: 0, data: { id: 'g', w: 30 } }]);
    gs.sync({});
    p.refreshQueries();
    const hero = { x: 1, y: 50, z: 0 };
    expect(spotFault(p, hero.x, hero.y, hero.z)).toBe('buried');
    // without the reach test the nearest open ground is 1.6 m away, through the gate
    const blind = findOpenGround(p, hero.x, hero.y, hero.z);
    expect(blind!.x).toBeLessThan(0);
    const plan = planRescue(p, 'buried', hero, null);
    expect(plan.via).toBe('near');
    expect(plan.spot!.x).toBeGreaterThan(0.2);
    expect(isOpenGround(p, plan.spot!.x, plan.spot!.y, plan.spot!.z)).toBe(true);
    // the gate opened: the way through is fair
    gs.set('g', true);
    p.refreshQueries();
    expect(planRescue(p, 'buried', hero, null).spot!.x).toBeLessThan(0);
  });
});

describe('the quest gates are solid before the save places the Courier', () => {
  it('a new game\'s pagoda gates are closed solids at boot, and the open-ground check sees them', () => {
    const spots = gateSpots(city.shafts.spots);
    expect(spots.length).toBeGreaterThan(0);
    for (const g of spots) {
      expect(gates.isOpen(g.id)).toBe(false);
      expect(spotFault(phys, g.x, g.y + 0.02, g.z)).toBe('buried');
    }
  });

  it('a save standing where a closed gate is loads onto open ground off it', () => {
    const g = gateSpots(city.shafts.spots)[0];
    const lv = 9;
    const saved: Checkpoint = { level: lv, x: g.x, y: g.y, z: g.z };
    const got = chooseLoadSpot(phys, saved, phys.stamp(lv), phys.stamp(lv), () => null, () => resolve(phys, `dock_${lv}`)!);
    expect(got.via).not.toBe('saved');
    expect(isOpenGround(phys, got.cp.x, got.cp.y, got.cp.z)).toBe(true);
  });

  it('progress that opened a gate builds it open', async () => {
    const p = await Physics.create();
    const g = gateSpots(city.shafts.spots)[0];
    const gs = addBootSolids(p, city.shafts, { [`used:${g.id}`]: true });
    expect(gs.isOpen(g.id)).toBe(true);
    expect(gateSpots(city.shafts.spots).filter((s) => !gs.isOpen(s.id)).length).toBe(gateSpots(city.shafts.spots).length - 1);
  });
});

describe('every designed spot, at the exact height it teleports to, is open ground the Courier walks out of', () => {
  /** stands 2 s untouched without a stuck state, and walks at least 2 m some way in 1 s */
  const walksOut = (p: Physics, s: Spot) => {
    expect(drive(p, s, 2, still).kind).toBeNull();
    expect(Math.max(...DIRS8.map((a) => drive(p, s, 1, way(a)).moved))).toBeGreaterThan(2);
  };

  it('the Dragon Line\'s level-1 landing was 0.5 m inside a box; Game.travelSpot puts it on top', () => {
    const pl = city.levels.get(1)!.places.get('dock_1')!;
    // the shipped travel(): the raw place + (2.5, 0.4, 2.5)
    expect(spotFault(phys, pl.x + 2.5, pl.y + 0.4, pl.z + 2.5)).toBe('buried');
    const t = resolve(phys, 'dock_1')!;
    expect(spotFault(phys, t.x, t.y + 0.05, t.z)).toBeNull();
  });

  for (let L = 1; L <= 9; L++) {
    it(`Dragon Line landing on level ${L} (Game.travelSpot: dock_${L} settled, +0.05)`, () => {
      const t = resolve(phys, `dock_${L}`)!;
      const at = { x: t.x, y: t.y + 0.05, z: t.z };
      expect(spotFault(phys, at.x, at.y, at.z)).toBeNull();
      walksOut(phys, at);
    });
  }

  it('the Square, the new game\'s and Taiping Ward\'s respawn (+0.05)', () => {
    const t = resolve(phys, 'square')!;
    const at = { x: t.x, y: t.y + 0.05, z: t.z };
    expect(spotFault(phys, at.x, at.y, at.z)).toBeNull();
    walksOut(phys, at);
  });

  for (const [name, ex] of Object.entries(RIDE_EXITS)) {
    it(`ride exit ${name} (core/rides.ts, as teleported)`, () => {
      expect(spotFault(phys, ex.x, ex.y, ex.z)).toBeNull();
      walksOut(phys, ex);
    });
  }
});

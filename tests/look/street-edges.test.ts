import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { Block } from '../../src/look/kit/block';
import { Shape } from '../../src/look/parts/shape';
import { build, dress, facade, winding } from '../../src/look/street/dress';
import { HEAD, faults, joinRails, onWay, preparedWay, type StreetPlan, type WayPoint } from '../../src/look/street/plan';
import { streetLook } from '../../src/look/street/look';
import { highest, overWay } from '../../src/look/street/over-way';
import { CUT, type StreetPrint } from '../../src/look/street/signs';
import { EDGES, TRIAL } from '../../src/look/street/trial';
import { inTheWay, whole } from './in-the-way';

it('projects every lens sample exactly as a single step, including coincident points and ties', () => {
  const bend: WayPoint[] = [
    { at: [-8, 2, -1], free: 4 }, { at: [0, 3, -1], free: 3 },
    { at: [0, 3, -1], free: 2 }, { at: [0, 5, 7], free: 6 },
    { at: [-8, 4, 7], free: 2.75 }, { at: [-4, 1, -5], free: 5 },
  ];
  for (const way of [[], bend.slice(0, 1), bend, EDGES.way, TRIAL.way]) {
    const project = preparedWay(way);
    for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
      const x = i * .5, z = j * 1.5;
      expect(project(x, z)).toEqual(onWay(way, x, z));
    }
  }
});

describe('a street\'s free way, its rock, rails, signs and ends', () => {
  it('leaves the free way free and every door clear, and would notice if it did not', () => {
    expect(inTheWay(TRIAL)).toEqual([]);
    const door = TRIAL.fronts[0]!; expect(inTheWay(TRIAL, (b) => b.draw('crates', [1.5, 0, -10], 0, { seed: 1 })).join()).toMatch(/in the way 16/); expect(inTheWay(TRIAL, (b) => b.draw('crates', [door.left[0] + .8, 0, 8 - 6], 0, { seed: 2 })).join()).toMatch(/before west 1 door 1/);
  });
  it('dresses rock and a rail: nothing in the way, no paving beyond the rail, and says what a bad one lacks', () => {
    expect(faults(EDGES)).toEqual([]); expect(inTheWay(EDGES)).toEqual([]); const rail = EDGES.fronts.find((f) => f.kind === 'rail')!;
    expect(faults({ ...EDGES, fronts: [{ ...rail, doors: TRIAL.fronts[0]!.doors.slice(0, 1) }] }).join()).toMatch(/rail has no doors/); expect(faults({ ...EDGES, fronts: [{ ...rail, kind: 'house' }] }).join()).toMatch(/roof is less than 3 m/);
    const beyond = (plan: StreetPlan): number => { const g = new Shape(); for (const p of dress(plan).pieces) build(p, new Block(), g); const at = g.build().attributes.position!; let far = 0; for (let i = 0; i < at.count; i++) if (at.getZ(i) < -2 && at.getZ(i) > -30) far = Math.max(far, at.getX(i)); return far; };
    expect(beyond(EDGES)).toBeLessThan(rail.left[0] + .02); expect(beyond({ ...EDGES, fronts: EDGES.fronts.filter((f) => f.kind !== 'rail') })).toBeGreaterThan(rail.left[0] + 2);
    const cost = dress(EDGES).pieces.map((p) => whole(p).triangles); console.log('rock and rail, triangles a piece:', JSON.stringify(cost)); for (const c of cost) expect(c).toBeLessThan(150_000);
  });
  it('hangs painted signs where they can be read: over shops, by doors, and out over the way above all heads', () => {
    const prints: StreetPrint[] = [], hung = dress(TRIAL).pieces.flatMap((p) => { build(p, new Block(), new Shape(), prints); return p.hung.filter((q) => q.part === 'painted'); }), out = hung.filter((q) => q.out);
    expect(out.length).toBeGreaterThan(0); expect(hung.length).toBeGreaterThan(out.length); expect(prints).toHaveLength(hung.length + out.length);
    for (const q of hung) { const [w, h] = CUT[q.sign!].size, way = onWay(TRIAL.way, q.at[0], q.at[2]); expect(Math.abs(q.tilt ?? 0)).toBeLessThanOrEqual(3); if (q.out) { expect(q.at[1] - h / 2 - way.y).toBeGreaterThan(HEAD); expect(way.off - w - .4).toBeGreaterThan(-.5); } }
    // no two on the page lie on each other
    const all = Object.values(CUT); all.forEach((a, i) => { expect(a.x + a.w).toBeLessThanOrEqual(2048); expect(a.y + a.h).toBeLessThanOrEqual(1024); for (const b of all.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true); });
  });
  it('shows the front of every step to whoever climbs, up or down the plan', () => {
    // the faces of the steps alone: upright, and across the way
    const drawn = (plan: StreetPlan): Shape => { const s = new Shape(); for (const p of dress(plan).pieces) p.draw(s, new Shape()); return s; }, seen = (s: Shape, z0: number, z1: number): { n: number; towards: number } => { const g = s.build(), at = g.attributes.position!, k = g.index!; let n = 0, towards = 0; for (let i = 0; i < k.count; i += 3) { const v = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(at as THREE.BufferAttribute, k.getX(i + j))) as [THREE.Vector3, THREE.Vector3, THREE.Vector3], up = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(), wide = Math.max(...v.map((q) => q.x)) - Math.min(...v.map((q) => q.x)); if (Math.abs(up.z) < .99 || wide < 4 || v.some((q) => q.z < z0 - .01 || q.z > z1 + .01)) continue; n++; if (up.z > 0) towards++; } return { n, towards }; };
    // (as they once were: seen from behind only, and from below one saw the sky through the stair)
    const wrong = new Shape(); wrong.quad([6, 0, -33], [-6, 0, -33], [-6, .17, -33], [6, .17, -33], { scan: 'plain' }); expect(seen(wrong, -38, -32)).toEqual({ n: 2, towards: 0 });
    const steps = { ...EDGES, fronts: [] }, down: StreetPlan = { ...steps, way: [...EDGES.way].reverse().map((p, i, all) => ({ at: p.at, free: p.free, steps: all[i + 1]?.steps })) };
    for (const plan of [steps, down]) { const { n, towards } = seen(drawn(plan), -38, -32); expect(n).toBe(28); expect(towards).toBe(n); }
  });
  it('leads a rail through to the next one round a corner, and not across the way or down a wall', () => {
    const rail = (id: string, left: readonly [number, number], right: readonly [number, number], y = 0) => ({ id, kind: 'rail' as const, left, right, foot: [y, y] as const, top: y, deep: 0, doors: [] }), way = [{ at: [0, 0, 0] as const, free: 3 }, { at: [0, 0, -20] as const, free: 3 }];
    const joins = (...fronts: StreetPlan['fronts']): string[] => joinRails({ id: 'j', seed: 1, way, fronts }).map((f) => f.id), a = rail('a', [3, -10], [3, 0]);
    expect(joins(a, rail('b', [3, -20], [3, -12]))).toEqual(['b to a']); expect(joins(a, rail('b', [3, -20], [3, -15]))).toEqual([]); expect(joins(a, rail('b', [3, -20], [3, -12], 2))).toEqual([]); expect(joins(rail('a', [1.6, -10], [1.6, 0]), rail('b', [-1.6, 0], [-1.6, -10]))).toEqual([]);
  });
  it('paves on to the wall that closes a way off, and no further than a way that stays open', () => {
    const wall = (at: number) => ({ id: 'end', left: [-6, at] as const, right: [6, at] as const, foot: [0, 0] as const, top: 9, deep: 6, ground: 'blank' as const, doors: [] }), way = [{ at: [0, 0, 12] as const, free: 7 }, { at: [0, 0, 1] as const, free: 1.8 }];
    const ends = (fronts: StreetPlan['fronts']): number => { const g = new Shape(); for (const p of dress({ id: 'end', seed: 3, way, fronts }).pieces) p.draw(new Shape(), g); const at = g.build().attributes.position!; let z = 99; for (let k = 0; k < at.count; k++) z = Math.min(z, at.getZ(k)); return z; };
    expect(ends([])).toBeCloseTo(1); expect(ends([wall(0)])).toBeCloseTo(0); expect(ends([wall(-6)])).toBeCloseTo(1);
  });
  it('hangs a lamp over the middle of the way every 9 m where walls stand on both sides, and none over a drop', () => {
    const wires = (plan: StreetPlan) => dress(plan).pieces.flatMap((p) => p.hung).filter((q) => q.part === 'wire'), all = wires(TRIAL); expect(all.length).toBeGreaterThan(3);
    for (const q of all) { const t = q.turn * Math.PI / 180, x = q.at[0] + Math.cos(t) * q.ask.out!, z = q.at[2] - Math.sin(t) * q.ask.out!, w = onWay(TRIAL.way, x, z); expect(w.off).toBeLessThan(.95); expect(q.at[1] - .9 - w.y).toBeGreaterThan(HEAD); }
    expect(wires({ ...EDGES, fronts: EDGES.fronts.filter((f) => f.kind !== 'house') })).toEqual([]);
  });
  it('gives the light no box that stands above a step, and leaves no gap under a flight', () => {
    for (const plan of [EDGES, TRIAL]) { const s = new Shape(), g = new Shape(); for (const p of dress(plan).pieces) p.draw(s, g); const at = g.build().attributes.position!, floors = dress({ ...plan, fronts: [] }).solids; let most = 0;
      for (let k = 0; k < at.count; k++) { const x = at.getX(k), y = at.getY(k), z = at.getZ(k); if (onWay(plan.way, x, z).off > 3) continue; let under = false; for (const q of floors) { const t = 2 * Math.atan2(q.rot!.y, q.rot!.w), u = (x - q.x) * Math.cos(t) - (z - q.z) * Math.sin(t), v = (x - q.x) * Math.sin(t) + (z - q.z) * Math.cos(t); if (Math.abs(u) > q.hx - .02 || Math.abs(v) > q.hz) continue; most = Math.max(most, q.y + q.hy - y); under ||= q.y - q.hy < y; } if (Math.abs(x) < 1e9 && !under && floors.some((q) => Math.hypot(q.x - x, q.z - z) < q.hx - .3)) throw new Error(`nothing under ${x} ${z}`); }
      expect(most).toBeLessThan(.02); }
  });
  it('hangs nothing where a front is to stay clear, and tells the lens what sticks out low', () => {
    const f = TRIAL.fronts[0]!, clear = [3, 9] as const, near = (plan: StreetPlan): number => dress(plan).pieces.flatMap((p) => p.hung).filter((q) => q.part !== 'door' && q.part !== 'wire' && q.part !== 'line' && q.part !== 'lanterns' && Math.abs(q.at[0] - f.left[0]) < 1.3 && Math.hypot(q.at[0] - f.left[0], q.at[2] - f.left[1]) > clear[0] && Math.hypot(q.at[0] - f.left[0], q.at[2] - f.left[1]) < clear[1]).length;
    expect(near(TRIAL)).toBeGreaterThan(3); expect(near({ ...TRIAL, fronts: [{ ...f, clear }, ...TRIAL.fronts.slice(1)] })).toBe(0);
    // (5.6 m over the ground, and beside a stair up to 9: the ground drops there, and whoever fights higher up has his lens that high over its foot. Without boxes there a balcony filled the picture)
    const { lens, solids } = streetLook(TRIAL); expect(lens.length).toBeGreaterThan(10); for (const q of lens) { expect(q.hx * q.hy * q.hz).toBeGreaterThan(0); const low = q.y - q.hy; expect(low - Math.max(...[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => highest(TRIAL.way, q.x + q.hx * i, q.z + q.hz * j))))).toBeLessThan(5.6); expect(low - onWay(TRIAL.way, q.x, q.z).y).toBeLessThan(9); } expect(solids.every((q) => !!q.rot)).toBe(true);
  });
  it('gives a stair that winds over itself an underside and a narrow edge, and a plain street neither', () => {
    const turns = (rise: number): StreetPlan => ({ id: 'w', seed: 2, fronts: [], way: [{ at: [0, 0, 0], free: 2, steps: 12 }, { at: [0, rise, -8], free: 2 }, { at: [3, rise, -8], free: 2, steps: 12 }, { at: [3, rise * 2, 0], free: 2 }] });
    const below = (plan: StreetPlan): { n: number; wide: number } => { const s = new Shape(), g = new Shape(); for (const p of dress(plan).pieces) p.draw(s, g); let n = 0, wide = 0; const q = s.build(), at = q.attributes.position!, k = q.index!, v = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(at as THREE.BufferAttribute, k.getX(i)); for (let i = 0; i < k.count; i += 3) if (v(i + 1).sub(v(i)).cross(v(i + 2).sub(v(i))).normalize().y < -.6) n++; const f = g.build().attributes.position!; for (let i = 0; i < f.count; i++) wide = Math.max(wide, -f.getX(i)); return { n, wide }; };
    expect(winding(turns(2.4))).toBe(true); expect(winding(TRIAL)).toBe(false); const up = below(turns(2.4)); expect(up.n).toBeGreaterThanOrEqual(6); expect(up.wide).toBeLessThan(2); expect(below({ ...EDGES, fronts: [] }).n).toBe(0);
  });
  it('gives a tower the same floors as a street, light enough and within its wall', () => {
    const b = new Block(), solids = facade(b, { left: [0, 0], right: [14, 0], from: 20, top: 40, seed: 3 }); expect(solids).toHaveLength(2); expect(b.triangles).toBeGreaterThan(3000); expect(b.triangles).toBeLessThan(90_000); expect(b.walls.panes.length).toBeGreaterThan(20); expect(b.walls.panes.filter((q) => q.lit > 0).length / b.walls.panes.length).toBeGreaterThan(.2);
    for (const q of b.walls.panes) { expect(q.at[1]).toBeGreaterThan(20); expect(q.at[1]).toBeLessThan(40); expect(q.at[0]).toBeGreaterThan(-.1); expect(q.at[0]).toBeLessThan(14.1); } console.log('a facade 14 m wide and 20 m high:', b.triangles, 'triangles');
  });
});

it('lets the height of the lens boxes rise beside a stair without a step', () => {
  // (one tread of the way at a time: the lens would jump where it rose at once)
  const way = [{ at: [0, 0, 20], free: 7 }, { at: [0, 0, 10], free: 7, steps: 16 }, { at: [0, 3, 2], free: 7 }, { at: [0, 3, -10], free: 7 }] as unknown as StreetPlan['way']; let most = 0, was = highest(way, 0, 20);
  for (let z = 19.9; z > -10; z -= 0.1) { const now = highest(way, 0, z); most = Math.max(most, Math.abs(now - was)); was = now; }
  expect(highest(way, 0, 19)).toBe(0); expect(highest(way, 0, -8)).toBe(3); expect(highest(way, 0, 9)).toBeGreaterThan(1.5); expect(most).toBeLessThan(0.3);
});

it('checks the walls beside each canopy separately, including a rotated wall and an open lane', () => {
  const way: WayPoint[] = [{ at: [0, 0, -10], free: 6 }, { at: [0, 0, 10], free: 6 }];
  const canopy = (z: number): Shape => {
    const s = new Shape();
    s.quad([-.6, 3, z - .6], [.6, 3, z - .6], [.6, 3, z + .6], [-.6, 3, z + .6], { scan: 'plain' });
    return s;
  };
  const a = canopy(-2), b = canopy(2);
  const wall = { x: 0, y: 3, z: -2, hx: 1.2, hy: 1.2, hz: 1.2, yaw: Math.PI / 4 };
  const open = overWay([b], [], way);
  expect(open.length).toBeGreaterThan(0);
  expect(overWay([a], [wall], way)).toEqual([]);
  expect(overWay([a, b], [wall], way)).toEqual(open);
  expect(overWay([b, a], [wall], way)).toEqual(open);
});

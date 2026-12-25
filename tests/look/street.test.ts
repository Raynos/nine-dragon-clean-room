import { describe, expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { arcades, dress } from '../../src/look/street/dress';
import { faults, longWay, type Front, type StreetPlan } from '../../src/look/street/plan';
import { TRIAL } from '../../src/look/street/trial';
import { whole } from './in-the-way';

describe('the street kit', () => {
  it('finds nothing wrong with the trial street, and says what is wrong with a bad one', () => {
    expect(faults(TRIAL)).toEqual([]); const f = TRIAL.fronts[0]!, bad = (change: Partial<typeof f>): string => faults({ ...TRIAL, fronts: [{ ...f, ...change }] }).join();
    expect(bad({ left: f.right, right: f.left })).toMatch(/turns its back/); expect(bad({ left: [-1, 8], right: [-1, -14] })).toMatch(/in the free way/); expect(bad({ doors: [{ ...f.doors[0]!, y: 1.4 }] })).toMatch(/sill/); expect(bad({ doors: [{ ...f.doors[0]!, to: undefined }] })).toMatch(/lead somewhere/); expect(bad({ doors: [{ ...f.doors[0]!, at: .3 }] })).toMatch(/does not fit/);
    expect(faults({ ...TRIAL, way: [{ at: [0, 0, 0], free: 4 }, { at: [0, 4, -10], free: 4 }] }).join()).toMatch(/too steep/); expect(faults({ ...TRIAL, bridges: [{ id: 'low', from: [-5, 2, 0], to: [5, 2, 0], wide: 2 }] }).join()).toMatch(/over the way/);
  });
  it('gives every door its place, open and shut as the list says', () => {
    const doors = dress(TRIAL).pieces.flatMap((p) => p.hung).filter((q) => q.part === 'door'), told = TRIAL.fronts.flatMap((f) => f.doors); expect(doors).toHaveLength(told.length);
    expect(doors.filter((q) => q.ask.open).map((q) => q.leads).sort()).toEqual(told.filter((d) => d.open).map((d) => d.to).sort());
  });
  it('cuts the street into pieces of 30 to 40 m, each light enough, the same every time', () => {
    const { pieces } = dress(TRIAL); expect(pieces.length).toBe(Math.round(longWay(TRIAL.way) / 35)); for (const p of pieces) { expect(p.to - p.from).toBeGreaterThan(28); expect(p.to - p.from).toBeLessThan(42); }
    const cost = pieces.map((p) => { const b = whole(p); return { walls: b.walls.triangles, all: b.triangles }; }); console.log('street kit, triangles a piece:', JSON.stringify(cost)); for (const c of cost) expect(c.all).toBeLessThan(200_000);
    expect(whole(dress(TRIAL).pieces[0]!).triangles).toBe(cost[0]!.all);
  });
  it('puts something in the way of light wherever a house stands', () => { const { solids } = dress(TRIAL); expect(solids.length).toBeGreaterThan(TRIAL.fronts.length * 2); for (const q of solids) for (const v of [q.x, q.y, q.z, q.hx, q.hy, q.hz]) expect(Number.isFinite(v)).toBe(true); });
});

it('draws the ground floor of a corner house wherever it is solid, and no wall across the shops of its other front', () => {
  // one house, 8 m wide and 9 deep: it looks out over the way (+z) and to its right (+x). To its left and behind it nothing stands
  const front = (id: string, left: Front['left'], right: Front['right'], deep: number): Front => ({ id, left, right, foot: [0, 0], top: 9, deep, corner: true, ground: 'shops', doors: [] });
  const plan: StreetPlan = { id: 'corner', seed: 7, bare: true, way: [{ at: [-20, 0, 6], free: 4 }, { at: [20, 0, 6], free: 4 }], fronts: [front('street', [0, 0], [8, 0], 9), front('side', [8, 0], [8, -9], 8)] };
  const walls = new Shape(), { pieces } = dress(plan); for (const p of pieces) p.draw(walls, new Shape()); const g = walls.build(), at = g.getAttribute('position'), ix = g.index!, upright: number[][][] = [];
  for (let t = 0; t < ix.count; t += 3) upright.push([0, 1, 2].map((k) => [at.getX(ix.getX(t + k)), at.getY(ix.getX(t + k)), at.getZ(ix.getX(t + k))]));
  /** how much wall lies in the plane where `axis` is `v`, between `a` and `b` along the other one, at these heights: over its windows and doors, if not said otherwise */
  const wall = (axis: 0 | 2, v: number, a: number, b: number, heights = [2.8]): number => { let n = 0; for (let k = 0; k < 40; k++) for (const y of heights) { const u = a + (b - a) * (k + .5) / 40, o = axis === 0 ? 2 : 0; if (upright.some((t) => { if (t.some((p) => Math.abs(p[axis]! - v) > .04)) return false; const side = (p: number[], q: number[]): number => (q[o]! - p[o]!) * (y - p[1]!) - (q[1]! - p[1]!) * (u - p[o]!), [d, e, f] = [side(t[0]!, t[1]!), side(t[1]!, t[2]!), side(t[2]!, t[0]!)]; return (d! > 0 && e! > 0 && f! > 0) || (d! < 0 && e! < 0 && f! < 0); })) n++; } return n / 40 / heights.length; };
  expect(wall(0, 0, -8.9, -1.7), 'its left side').toBe(1); expect(wall(2, -9, .1, 6.3), 'its back').toBe(1); expect(wall(0, 8, -8.9, -1.7, [.5, 1.5]), 'where its other front looks out').toBeLessThan(.6);
  const bare = wall(0, 0, -8.9, -1.7, [1.9]); expect(bare, 'and it is not bare: windows and doors in it').toBeLessThan(.85); expect(bare, 'but still a wall').toBeGreaterThan(.2);
});

it('stands on posts where its ground storey is open: a wall behind the shops, room to walk between the posts, and nothing else in the way', () => {
  const house: Front = { id: 'open', left: [0, 0], right: [10, 0], foot: [0, 0], top: 9, deep: 9, corner: true, ground: 'shops', doors: [], open: true }, plan: StreetPlan = { id: 'arcade', seed: 7, bare: true, way: [{ at: [-20, 0, 6], free: 4 }, { at: [20, 0, 6], free: 4 }], fronts: [house] };
  const low = arcades(plan).filter((q) => q.y - q.hy < 1), at = (x: number, z: number): boolean => low.some((q) => Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz); expect(low.length).toBeGreaterThan(4);
  for (let x = .1; x < 10; x += .2) expect(at(x, -1.7), `the back of its shops at ${x.toFixed(1)}`).toBe(true);
  for (const [x, z] of [[.3, -8.7], [9.7, -8.7]] as const) expect(at(x, z), 'a post at each corner').toBe(true);
  for (let x = 1; x < 9; x += .5) for (const z of [-2.8, -4, -7]) expect(at(x, z), `free under the house at ${x}, ${z}`).toBe(false);
  const posts = low.filter((q) => q.hx < .3 && q.hz < .3 && q.z < -8).map((q) => q.x).sort((a, b) => a - b); for (let i = 1; i < posts.length; i++) expect(posts[i]! - posts[i - 1]!).toBeLessThanOrEqual(6);
  expect(dress(plan).solids.some((q) => Math.abs(q.x - 5) < q.hx && Math.abs(q.z + 5) < q.hz && q.y - q.hy < 2), 'and light goes under it').toBe(false);
});

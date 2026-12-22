import { describe, expect, it } from 'vitest';
import { Block } from '../../src/look/kit/block';
import { Shape } from '../../src/look/parts/shape';
import { build, dress, type Piece } from '../../src/look/street/dress';
import { BEFORE, HEAD, faults, longWay, onWay, turnOf, type StreetPlan } from '../../src/look/street/plan';
import { TRIAL } from '../../src/look/street/trial';

type P3 = readonly [number, number, number];
/** what is lower than this one steps over */
const SILL = .3;
/** every edge of every triangle, as points no more than 20 cm apart */
function points(b: Block, ground: Shape | null, see: (p: P3) => void): void {
  for (const s of [b.walls, b.leaves, b.washing, b.awnings, b.goods, ...(ground ? [ground] : [])]) {
    if (!s.triangles) continue; const g = s.build(), at = g.attributes.position!, idx = g.index!, p = (i: number): P3 => [at.getX(i), at.getY(i), at.getZ(i)];
    for (let t = 0; t < idx.count; t += 3) { const c = [p(idx.getX(t)), p(idx.getX(t + 1)), p(idx.getX(t + 2))] as const; for (const [a, q] of [[c[0], c[1]], [c[1], c[2]], [c[2], c[0]]] as const) { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) / .2)); for (let i = 0; i < n; i++) see([a[0] + (q[0] - a[0]) * i / n, a[1] + (q[1] - a[1]) * i / n, a[2] + (q[2] - a[2]) * i / n]); } }
  }
}
/** what stands in the free way, and what stands before a door */
function inTheWay(plan: StreetPlan, add?: (b: Block) => void): string[] {
  const out = new Set<string>(), doors = plan.fronts.flatMap((f) => f.doors.map((d) => { const t = turnOf(f) * Math.PI / 180; return { d, x: f.left[0] + Math.cos(t) * d.at, z: f.left[1] - Math.sin(t) * d.at, t }; }));
  const look = (b: Block): void => points(b, null, ([x, y, z]) => {
    const q = onWay(plan.way, x, z); if (q.off < q.free / 2 - .02 && y > q.y + SILL && y < q.y + HEAD - .02) out.add(`in the way ${q.along.toFixed(0)} m along`);
    for (const { d, x: X, z: Z, t } of doors) { const u = (x - X) * Math.cos(t) - (z - Z) * Math.sin(t), v = (x - X) * Math.sin(t) + (z - Z) * Math.cos(t); if (Math.abs(u) < d.wide / 2 - .12 && v > .5 && v < BEFORE && y > d.y + SILL && y < d.y + 2.1) out.add(`before ${d.id}`); }
  });
  for (const p of dress(plan).pieces) { const b = new Block(); build(p, b, new Shape()); look(b); }
  if (add) { const b = new Block(); add(b); look(b); } return [...out];
}
const whole = (p: Piece): Block => { const b = new Block(); build(p, b); return b; };

describe('the street kit', () => {
  it('finds nothing wrong with the trial street, and says what is wrong with a bad one', () => {
    expect(faults(TRIAL)).toEqual([]); const f = TRIAL.fronts[0]!, bad = (change: Partial<typeof f>): string => faults({ ...TRIAL, fronts: [{ ...f, ...change }] }).join();
    expect(bad({ left: f.right, right: f.left })).toMatch(/turns its back/); expect(bad({ left: [-1, 8], right: [-1, -14] })).toMatch(/in the free way/); expect(bad({ doors: [{ ...f.doors[0]!, y: 1.4 }] })).toMatch(/sill/); expect(bad({ doors: [{ ...f.doors[0]!, to: undefined }] })).toMatch(/lead somewhere/); expect(bad({ doors: [{ ...f.doors[0]!, at: .3 }] })).toMatch(/does not fit/);
    expect(faults({ ...TRIAL, way: [{ at: [0, 0, 0], free: 4 }, { at: [0, 4, -10], free: 4 }] }).join()).toMatch(/too steep/); expect(faults({ ...TRIAL, bridges: [{ id: 'low', from: [-5, 2, 0], to: [5, 2, 0], wide: 2 }] }).join()).toMatch(/over the way/);
  });
  it('leaves the free way free and every door clear, and would notice if it did not', () => {
    expect(inTheWay(TRIAL)).toEqual([]);
    const door = TRIAL.fronts[0]!; expect(inTheWay(TRIAL, (b) => b.draw('crates', [1.5, 0, -10], 0, { seed: 1 })).join()).toMatch(/in the way 16/); expect(inTheWay(TRIAL, (b) => b.draw('crates', [door.left[0] + .8, 0, 8 - 6], 0, { seed: 2 })).join()).toMatch(/before west 1 door 1/);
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

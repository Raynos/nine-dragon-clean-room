// The street south of Station Road (D24): it goes on where the road ends, no railing stands in a house, and the street kit takes it as it is.
import { expect, test } from 'vitest';
import { card as road } from '../../src/districts/station-road/card';
import { card } from '../../src/districts/station-road-south/card';
import { east, west } from '../../src/districts/station-road-south/shapes';
import { BACK, FRONTS, KERB, LONG, on, PLAN } from '../../src/districts/station-road-south/plan';
import { PLAN as ROAD } from '../../src/districts/station-road/plan';
import { faults } from '../../src/look/street/plan';
import { Shape } from '../../src/look/parts/shape';
import { terrace } from '../../src/districts/station-road/along';

test('the street kit takes the plan as it is', () => { expect(faults(PLAN)).toEqual([]); });
test('it ends where Station Road begins, and their shutters are one', () => {
  const [x, y, z] = on(LONG, 0).at, a = ROAD.way[0]!.at; expect(Math.hypot(x - a[0], y - a[1], z - a[2])).toBeLessThan(.05);
  const there = road.ways!.find((w) => w.to === card.id)!, back = card.ways!.find((w) => w.to === road.id)!; expect(back.at).toEqual(there.at); expect(Math.abs(Math.cos(there.facing - back.facing) + 1)).toBeLessThan(1e-6); expect(back.wide).toBe(there.wide);
});
/** metres from a place to the house behind that front, in its plan */
const toHouse = (x: number, z: number, f: (typeof FRONTS)[number]): number => { const [a, b] = f.left, [c, d] = f.right, long = Math.hypot(c - a, d - b), u = ((x - a) * (c - a) + (z - b) * (d - b)) / long, v = ((x - a) * (d - b) - (z - b) * (c - a)) / long; return Math.hypot(Math.max(-u, 0, u - long), Math.max(-v, 0, v - f.deep)); };
const HOUSES = FRONTS.filter((f) => !f.id.includes(','));
test('no railing stands in a house, and between railing and house nobody falls through', () => {
  const all = [...west.PIECES, ...east.PIECES]; for (const { at: [x, , z] } of all) for (const f of HOUSES) expect(toHouse(x, z, f), `${x.toFixed(1)}, ${z.toFixed(1)} at the ${f.id}`).toBeGreaterThan(.3);
  for (const f of HOUSES) { const near = east.PIECES.map(({ at: [x, , z] }) => ({ z, d: toHouse(x, z, f) })), mid = (f.left[1] + f.right[1]) / 2; for (const side of [-1, 1]) expect(Math.min(...near.filter((q) => (q.z - mid) * side > 0).map((q) => q.d)), `${f.id}, ${side < 0 ? 'north' : 'south'}`).toBeLessThan(1.35); }
});
test('the raised ground beside the street carries him, a step above the paving, and lies on none of it', () => {
  const floors = terrace(new Shape(), new Shape(), { on, LONG }, KERB, BACK + .1);
  const under = (along: number, across: number): number[] => { const [x, y, z] = on(along, across).at; return floors.filter((b) => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz; }).map((b) => b.y + b.hy - y); };
  for (let a = .5; a < LONG; a += .7) { for (const c of [4, 6, 10, 16]) { const tops = under(a, c); expect(tops.length, `${a.toFixed(1)}, ${c}`).toBeGreaterThan(0); for (const t of tops) expect(t).toBeCloseTo(.1, 5); } expect(under(a, 3.3)).toEqual([]); }
});

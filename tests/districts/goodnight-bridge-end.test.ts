// The eastern end of Goodnight Bridge: no edge without a house or a railing, the street and the way over the court free, the stile's steps no higher than a stair's, and nobody stands in anything.
import { expect, test } from 'vitest';
import { people } from '../../src/districts/goodnight-bridge-end/people';
import { lines } from '../../src/districts/goodnight-bridge-end/shapes';
import { PLAN, SILLS, solidsOf, TREADS, WALLS } from '../../src/districts/goodnight-bridge-end/plan';
import { COURT, ENDS, FROM, HOMES, LOW, OVER, RAILS, STILE, TO } from '../../src/districts/goodnight-bridge-end/where';
import { DECK, MID } from '../../src/districts/goodnight-bridge/where';
import { wallSolids } from '../../src/districts/station-road/walls';
import { Shape } from '../../src/look/parts/shape';
import { faults } from '../../src/look/street/plan';

const houses = [...HOMES, ...([1, -1] as const).map((side) => ({ x0: OVER.x - OVER.half, x1: OVER.x + OVER.half, side, from: OVER.from, to: OVER.to }))];
const city = houses.map((h) => ({ x: (h.x0 + h.x1) / 2, y: DECK + 3, z: MID + h.side * (h.from + h.to) / 2, hx: (h.x1 - h.x0) / 2, hy: 3, hz: (h.to - h.from) / 2, yaw: 0 }));
const ours = [...solidsOf(), ...wallSolids(WALLS).map((q) => ({ ...q, y: q.y + LOW - 250.1 }))].filter((b) => b.tone !== 'floor' && !b.edge).map((b) => ({ ...b, yaw: b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0 }));
/** how far the nearest wall is from a place, for somebody who stands at this height */
const clear = (x: number, y: number, z: number): number => Math.min(...[...ours, ...city].filter((b) => b.y + b.hy > y + .35 && b.y - b.hy < y + 1.7).map((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); }));
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('at every edge of the deck there is a house or a railing, and over each railing the unseen edge', () => {
  for (const side of [-1, 1] as const) for (let x = FROM; x < (side > 0 ? TO : 170); x += .1) expect(houses.some((h) => h.side === side && x > h.x0 - .06 && x < h.x1 + .06) || RAILS.some((r) => r.side === side && x > r.x0 - .06 && x < r.x1 + .16), `${x.toFixed(1)} ${side}`).toBe(true);
  // (the annex, the deck's eastern end: four railings, open only at the stair's head, and two edges over the stair's side)
  expect(ENDS.length).toBe(4); const edges = solidsOf().filter((b) => b.edge); expect(edges.length).toBe(RAILS.length + ENDS.length + 2 + HOMES.length + 3);
  // (the last of them: over the court's nets and the homes' backs, each held from the court's middle or the deck's)
  const inner = [(COURT.nw[0] + COURT.se[0]) / 2, (COURT.nw[1] + COURT.se[1]) / 2] as const;
  for (const e of edges.slice(-(HOMES.length + 3))) { const t = 2 * Math.atan2(e.rot!.y, e.rot!.w), [x, z] = e.x > 150 ? inner : [e.x, MID]; expect(((e.x - x) * Math.sin(t) + (e.z - z) * Math.cos(t)) * e.edge!, `${e.x} ${e.z}`).toBeGreaterThan(0); }
  for (const [x, z, side] of [[170.2, -73, -1], [175.8, -60, 1]] as const) expect(clear(x, DECK, z), `${x} ${side}`).toBeLessThan(.2); expect(clear(TO, DECK, -73.6)).toBeGreaterThan(1.4);
});
test('the way is free from the street to the gate', () => {
  for (let x = FROM + .5; x < 172; x += .25) for (const q of [-1.5, 0, 1.5]) expect(clear(x, DECK, MID + q), `${x} ${q}`).toBeGreaterThan(1);
  const way = [[178.2, LOW, -79.6], [176.2, LOW, -81.4], [174, COURT.y, -82.6], [170.1, COURT.y, -84.9], [168.95, STILE.top, -88.05], [167.7, COURT.y, -91.5], [166.9, COURT.y, -92.9], [165.2, LOW, -93.9], [159, LOW, -96.7], [155.3, LOW, -95], [146, LOW, -94.1], [137.2, LOW, -94.4], [136.6, LOW, -95.7]] as const;
  for (const [x, y, z] of way) expect(clear(x, y, z), `${x} ${z}`).toBeGreaterThan(.45);
});
test('the stile is a stair one can go up, and so are the sills', () => {
  const ys = [COURT.y, ...TREADS.filter((t) => t.b0 > 0).map((t) => t.y).sort((a, b) => a - b), STILE.top]; for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeLessThan(.31); expect(SILLS.length).toBe(2);
});
test('nobody stands in a wall', () => { for (const { id, at } of people.stands) expect(clear(at.x, at.y, at.z), id).toBeGreaterThan(id === 'looks-on' || id === 'at-the-end' || id === 'calls-the-score' ? .18 : .25); for (const { id, along } of people.rounds) for (const { x, y, z } of along) expect(clear(x, y, z), id).toBeGreaterThan(.45); });
test('the chalk lines lie on the court, and none hangs over the landing beside it', () => {
  const s = new Shape(); lines(s); const at = s.build().getAttribute('position'), [x0, z0] = COURT.ne, side = (to: readonly [number, number]) => { const x = to[0] - x0, z = to[1] - z0, l = Math.hypot(x, z); return { x: x / l, z: z / l, l }; }, sides = [side(COURT.se), side(COURT.nw)]; expect(at.count).toBeGreaterThan(100);
  for (let i = 0; i < at.count; i++) for (const q of sides) { const m = (at.getX(i) - x0) * q.x + (at.getZ(i) - z0) * q.z; expect(m).toBeGreaterThan(0); expect(m).toBeLessThan(q.l); }
});

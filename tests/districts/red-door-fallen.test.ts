// Red Door's terrace after mission 6 (src/districts/red-door/fallen.ts): the heap is solid as it is drawn, the way along the rail is free, one can walk up
// the treads to its top, and whoever searches there has something under their feet.
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { fallen, ground, lamps, searchers, spots } from '../../src/districts/red-door/fallen';
import { Block } from '../../src/look/kit/block';
import { ALONG, spot } from '../../src/look/street/where';
import { Bot } from '../bot';
import { Place } from '../../src/core/place';

let phys: Physics; const f = fallen(), { solids } = f;
/** the first thing under a place, from `up` metres over the paving */
const under = (x: number, z: number, up = 14): number => { const [a, y, b] = spot(x + 11, z - 7.01, up), hit = phys.below(a, y, b, 30); return hit ? up - hit.t : NaN; };
beforeAll(async () => { phys = await Physics.create(); const [x, y, z] = spot(11, 0); phys.addStatic([{ x, y: y - 0.5, z, hx: 60, hy: 0.5, hz: 60 }]); phys.addStatic(solids, ground()); phys.step(); });

it('leaves two metres free along the rail, from the south to the north', () => {
  for (const [x, z] of [[20, 16], [14, 16.8], [8, 16.6], [8, 15.2], [0, 15], [0, 13.2], [-8, 13.2], [-8, 12.1], [-14, 11.8], [-14, 10.1], [-17, 10.4], /* and at the rail's corners, where it steps inwards */ [5.2, 13.8], [4.3, 13.8], [-2.8, 12.9], [-3.7, 12.9], [-10.8, 11], [-11.7, 11]] as const) expect(Math.abs(under(x, z)), `${x} ${z}`).toBeLessThan(0.12);
});
it('goes up by the treads, never higher than a step at once, to the boards on the top', () => {
  let was = 0; for (let z = 16.6; z > -0.2; z -= 0.1) { const y = under(13.5, z); expect(y - was, `at ${z.toFixed(1)}`).toBeLessThan(0.5); was = Math.max(y, was - 0.5); } expect(was).toBeGreaterThan(8);
});
it('lets the hero himself walk up them, by the forward key alone, wherever he starts across their width', () => {
  const place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 300, z: 0 } }), m = spots['heap-foot'];
  for (const off of [-0.4, 0, 0.4]) {
    const b = new Bot(place, { x: m.at.x + ALONG.u[0] * off, y: m.at.y, z: m.at.z + ALONG.u[1] * off }, m.facing); b.stick(-ALONG.out[0], -ALONG.out[1]);
    expect(b.run(8, () => b.hero.pos.y > spot(0, 0)[1] + 8), `${off} m beside the middle: ${(b.hero.pos.y - spot(0, 0)[1]).toFixed(1)} m high`).toBe(true); b.remove();
  }
});
it('leaves the lane its only way out, and nobody who climbs over the top is caught there', () => {
  const place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 300, z: 0 } }), at = (x: number, z: number) => { const [a, y, b] = spot(x + 11, z - 7.01, 0.05); return { x: a, y, z: b }; };
  const goes = (from: readonly [number, number], ...along: (readonly [number, number])[]): void => {
    const b = new Bot(place, at(...from)); let there = false;
    for (const [x, z] of along) { const to = at(x, z); there = b.run(5, () => { const dx = to.x - b.hero.pos.x, dz = to.z - b.hero.pos.z, l = Math.hypot(dx, dz); b.stick(dx / l, dz / l); return l < 0.7; }); expect(there, `from ${from} to ${x} ${z}`).toBe(true); } b.remove();
  };
  goes([-17.2, 11.3], [-17.4, 4], [-15, -6], [-14.6, -10.5], [-20, -12]); goes([-20, -12], [-14.6, -10.5], [-15, -6], [-17.4, 4], [-17.2, 11.3]); goes([13.5, 16.4], [13.5, 0], [3, -2.5], [-8, -4], [-14, -7], [-17.2, 11.3]);
});
it('holds up everybody who searches, and the two spots', () => {
  const all = [...searchers.stands.map((p) => [p.id, p.at] as const), ...searchers.rounds.flatMap((p) => p.along.map((a) => [p.id, a] as const)), ...Object.entries(spots).map(([k, m]) => [k, m.at] as const)];
  for (const [id, at] of all) { const hit = phys.below(at.x, at.y + 1.6, at.z, 4); expect(hit ? Math.abs(1.6 - hit.t) : 9, id).toBeLessThan(0.12); }
});
it('is drawn into the street\'s one block, with its lamps, and light enough', () => {
  const b = new Block(); f.draw(b); let n = 0; b.walls.each(() => { n++; }); expect(b.walls.lamps.length).toBeGreaterThan(7); expect(n).toBeLessThan(45000); expect(n).toBeGreaterThan(8000);
});
it('knows its lamps where nothing was drawn, the same as the drawn heap has', () => {
  const b = new Block(), known = lamps(), key = (l: { at: readonly number[] }) => l.at.map((v) => v.toFixed(2)).join(); f.draw(b); const drawn = new Set(b.walls.lamps.map(key));
  expect(known.length).toBeGreaterThan(5); for (const l of known) expect(drawn.has(key(l)), key(l)).toBe(true);
});

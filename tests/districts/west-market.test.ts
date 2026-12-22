// West Market's first street: its plan is sound, nothing stands in the way through it or on its named places, the hoist keeps to its
// tower, and it stays within what one street may cost.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/west-market/card';
import { byHand, paving } from '../../src/districts/west-market/dressing';
import { solidsOf } from '../../src/districts/west-market/look';
import { TOWER } from '../../src/districts/west-market/made';
import { heightAt } from '../../src/districts/west-market/moving';
import { FROM, PLAN, TO } from '../../src/districts/west-market/plan';
import { ROAD, outOf, road, spot } from '../../src/districts/west-market/where';
import { streetLook } from '../../src/look/street/look';
import { faults } from '../../src/look/street/plan';

type Flat = ReturnType<typeof solidsOf>[number];
/** m from a point to a solid thing, on the floor; none counts that begins over his head or ends under his feet */
const gap = (b: Flat, x: number, y: number, z: number): number => { if (b.y - b.hy > y + 1.8 || b.y + b.hy < y + .3) return Infinity; const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.hypot(Math.max(0, Math.abs(u) - b.hx), Math.max(0, Math.abs(v) - b.hz)); };

test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('a place is where its s and q say, there and back', () => { for (const s of [-30, -4, 0, 12.5, 39]) { const [x, , z] = spot(s, -9), q = outOf(x, z); expect(q.s).toBeCloseTo(s, 0); expect(q.q).toBeCloseTo(-9, 0); } });
test('the way through is free, 1.8 m to each side, from end to end', () => {
  const all = solidsOf(); for (let s = FROM; s <= TO; s += .5) { const r = road(s), near = Math.min(...all.map((b) => gap(b, r.x, ROAD, r.z))); expect(near, `${s} m from the bridge`).toBeGreaterThan(1.8); }
});
test('nobody is put into something solid at a named place', () => { const all = solidsOf(); for (const [name, { at }] of Object.entries(card.spots)) expect(Math.min(...all.map((b) => gap(b, at.x, at.y, at.z))), name).toBeGreaterThan(.45); });
test('the hoist goes from the ground to under its arm, and turns round there', () => { const all = Array.from({ length: 460 }, (_, i) => heightAt(i / 10)); expect(Math.min(...all)).toBeCloseTo(.35); expect(Math.max(...all)).toBeLessThan(TOWER.top - 3); for (let i = 1; i < all.length; i++) expect(Math.abs(all[i]! - all[i - 1]!)).toBeLessThan(.16); });
test('it costs no more than a street may', () => {
  const { look, lamps, none } = streetLook(PLAN, byHand); paving(look.wet); const all = [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet].reduce((n, s) => n + (s?.triangles ?? 0), 0);
  expect(none ?? 0).toBeFalsy(); expect(all).toBeGreaterThan(200_000); expect(all).toBeLessThan(700_000); expect(lamps.length).toBeLessThan(220);
}, 20_000);

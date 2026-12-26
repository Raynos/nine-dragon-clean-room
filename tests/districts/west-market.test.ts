// West Market's streets on the cliff: their plan is sound, nothing stands in the way through it or on its named places, the hoist keeps to its
// tower, and it stays within what one street may cost.
import { NORTH_GATE } from '../../src/districts/west-market/stalls';
import { expect, test } from 'vitest';
import { card } from '../../src/districts/west-market/card';
import { WEST, bridgeRails } from '../../src/districts/west-market/bridge';
import { byHand, paving } from '../../src/districts/west-market/dressing';
import { solidsOf } from '../../src/districts/west-market/look';
import { TOWER, roofedStall } from '../../src/districts/west-market/made';
import { Block } from '../../src/look/kit/block';
import { people } from '../../src/districts/west-market/people';
import { heightAt } from '../../src/districts/west-market/moving';
import { FROM, PLAN, TO, gapsTo, northRails } from '../../src/districts/west-market/plan';
import { card as terrace } from '../../src/districts/kitchen-line-arm/card';
import { ROAD, outOf, road, spot, SHUT, inRoom } from '../../src/districts/west-market/where';
import { streetLook } from '../../src/look/street/look';
import { faults } from '../../src/look/street/plan';

type Flat = ReturnType<typeof solidsOf>[number];
/** m from a point to a solid thing, on the floor; none counts that begins over his head or ends under his feet */
const gap = (b: Flat, x: number, y: number, z: number): number => { if (b.y - b.hy > y + 1.8 || b.y + b.hy < y + .3) return Infinity; const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.hypot(Math.max(0, Math.abs(u) - b.hx), Math.max(0, Math.abs(v) - b.hz)); };

/** the whole street, built once: it takes seconds */
let built: ReturnType<typeof streetLook> | undefined; const street = (): ReturnType<typeof streetLook> => (built ??= streetLook(PLAN, byHand));
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('a place is where its s and q say, there and back', () => { for (const s of [-30, -4, 0, 12.5, 39]) { const [x, , z] = spot(s, -9), q = outOf(x, z); expect(q.s).toBeCloseTo(s, 0); expect(q.q).toBeCloseTo(-9, 0); } });
test('the way through is free, 1.8 m to each side, from end to end, and between the posts of the painted gate 1.2 m', () => {
  const all = solidsOf(); for (let s = FROM; s <= TO; s += .5) { const r = road(s), near = Math.min(...all.map((b) => gap(b, r.x, ROAD, r.z))); expect(near, `${s} m from the bridge`).toBeGreaterThan(Math.abs(s - NORTH_GATE.s) < 2 ? 1.2 : 1.8); }
});
test('nobody is put into something solid at a named place', () => { const all = solidsOf(); for (const [name, { at }] of Object.entries(card.spots)) /* (the foot of the radio on its desk: nobody stands there) */ if (name !== 'radio-set') expect(Math.min(...all.map((b) => gap(b, at.x, at.y, at.z))), name).toBeGreaterThan(.45); });
/** by the hour: is he there, and are two of them ever there at once? */
const about = ({ hours: h }: { hours?: readonly [number, number] }, hour: number): boolean => !h || (h[0] <= h[1] ? hour >= h[0] && hour < h[1] : hour >= h[0] || hour < h[1]);
const together = (a: Parameters<typeof about>[0], b: Parameters<typeof about>[0]): boolean => Array.from({ length: 240 }, (_, i) => i / 10).some((h) => about(a, h) && about(b, h));
test('three of the market live by the hour: each is in one place at a time, works, eats at noon, has tea at four and sleeps', () => {
  const all = [...people.stands, ...people.rounds]; for (const who of ['rice', 'weigher', 'lamps']) {
    const day = all.filter((p) => p.hours && p.id.startsWith(who)), at = Array.from({ length: 240 }, (_, i) => day.filter((p) => about(p, i / 10)).length);
    expect(day.length, who).toBeGreaterThan(3); expect(Math.max(...at), who).toBe(1); expect(at.filter((n) => !n).length / 10, `${who} sleeps`).toBeGreaterThan(4); for (const h of [12.2, 16.5]) expect(at[h * 10], `${who} at ${h}`).toBe(1);
  }
});
test('everybody has room where they stand and walk, and a name of their own', () => {
  const all = solidsOf(), { stands, rounds } = people, ids = [...stands, ...rounds].map((p) => p.id), clear = (p: { x: number; y: number; z: number }): number => Math.min(...all.map((b) => gap(b, p.x, p.y, p.z)));
  expect(new Set(ids).size).toBe(ids.length); for (let hour = 0; hour < 24; hour += .25) expect([...stands, ...rounds].filter((p) => about(p, hour)).length, `at ${hour}`).toBeLessThanOrEqual(66);
  expect(stands.filter((p) => clear(p.at) < (p.role === 'sitter' ? .1 : .22)).map((p) => `${p.id} ${clear(p.at).toFixed(2)}`)).toEqual([]);
  for (const [i, a] of stands.entries()) for (const b of stands.slice(i + 1)) if (together(a, b)) expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${a.id} and ${b.id}`).toBeGreaterThan(.7);
  for (const { id, along, stops } of rounds) { for (const q of stops) expect(along[q.at], `${id} stops at ${q.at}`).toBeDefined(); for (let i = 1; i < along.length; i++) for (let k = 0; k <= 10; k++) { const a = along[i - 1]!, b = along[i]!, t = k / 10, d = clear({ x: a.x + (b.x - a.x) * t, y: Math.max(a.y, b.y), z: a.z + (b.z - a.z) * t }); expect(d, `${id} before point ${i}`).toBeGreaterThan(.45); } }
});
test('the railing opens to Kitchen Line\'s terrace where its card says, only while that is open, and nothing of ours stands there', () => {
  expect(gapsTo({ ...terrace, open: undefined })).toEqual([]); const gaps = gapsTo({ ...terrace, open: true }), open = northRails(gaps), ends = open.map((f) => [outOf(...f.right).s, outOf(...f.left).s] as const); expect(gaps.length).toBe(2);
  const all = solidsOf().filter((b) => !PLAN.fronts.some((f) => f.kind === 'rail' && Math.hypot((f.left[0] + f.right[0]) / 2 - b.x, (f.left[1] + f.right[1]) / 2 - b.z) < .02));
  for (const [a, b] of gaps) { expect(ends.every(([from, to]) => to < a + .05 || from > b - .05)).toBe(true); for (let s = a + .4; s < b - .4; s += .2) for (let q = 1; q < 5; q += .25) { const [x, , z] = spot(s, q); expect(Math.min(...all.map((k) => gap(k, x, ROAD, z))), `${s.toFixed(1)} ${q}`).toBeGreaterThan(.4); } }
});
test('the yard where Luk fights is empty: 12 m along the road, 9.4 m deep', () => {
  const all = solidsOf(); for (let s = 42.7; s <= 54.7; s += .5) for (let q = -14.7; q <= -5.3; q += .5) { const [x, y, z] = spot(s, q); expect(Math.min(...all.map((b) => gap(b, x, y, z))), `${s} ${q}`).toBeGreaterThan(.05); }
});
test('nobody walks nearer than 5 m to the ground Luk fights on', () => { for (const { id, along } of people.rounds) for (const p of along) { const { s, q } = outOf(p.x, p.z); if (s > 41 && s < 57) expect(q, id).toBeGreaterThan(-.5); } });
test('the lens keeps out of the cloth and roofs over the yard, where he may fight, not only of those over the road', () => {
  const { lens } = street(), out = lens.map((b) => ({ ...outOf(b.x, b.z), up: b.y - ROAD })).filter((p) => p.s > -14 && p.s < 10 && p.q < -6 && p.q > -14 && p.up > 1.9 && p.up < 4);
  expect(out.length).toBeGreaterThan(20); expect(out.some((p) => p.q < -11)).toBe(true);
}, 60_000);
test('the hoist goes from the ground to under its arm, and turns round there', () => { const all = Array.from({ length: 460 }, (_, i) => heightAt(i / 10)); expect(Math.min(...all)).toBeCloseTo(.35); expect(Math.max(...all)).toBeLessThan(TOWER.top - 3); for (let i = 1; i < all.length; i++) expect(Math.abs(all[i]! - all[i - 1]!)).toBeLessThan(.16); });
test('it costs no more than a street may', () => {
  const { look, lamps, none } = street(); paving(look.wet); const all = [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet].reduce((n, s) => n + (s?.triangles ?? 0), 0);
  expect(none ?? 0).toBeFalsy(); expect(all).toBeGreaterThan(200_000); expect(all).toBeLessThan(900_000); expect(lamps.length).toBeLessThan(340);
}, 60_000);
test('the poles of a stall\'s awning reach down to its floor, and not up into the sky', () => {
  const b = new Block({ ground: 250.15 }); b.at([0, 250, 0], 0, () => roofedStall(b, { seed: 307, wide: 2.4, cloth: 'teal', sells: 'tea', ground: 250.15 })); const g = b.walls.build(); g.computeBoundingBox(); const { min, max } = g.boundingBox!;
  expect(min.y).toBeGreaterThan(249.9); expect(max.y).toBeLessThan(253.2);
});
test("the radio mender's room: shut on every side with nothing to do in it, or open on every side", () => {
  const all = solidsOf(), closed = ([x, y, z]: readonly [number, number, number]): boolean => all.some((b) => gap(b, x, y, z) < .06), ways = [inRoom(-1.6, 2.22), inRoom(-3.22, .45, .4), /* (gap looks from .3 to 1.8 m over that place: under the beams of door and window) */ inRoom(.5, .1, 2.6)];
  for (const at of ways) expect(closed(at)).toBe(SHUT); expect(!!card.spots.radio).toBe(!SHUT); expect(people.stands.some((x) => x.id === 'mender')).toBe(!SHUT);
});
test('the railing goes round both corners between the road and the bridge from the square', () => {
  // (in the toll fight he was shoved and dodged out between the two, 51 m down: 24 December 2026)
  const solids = solidsOf(), rail = (id: string): (typeof PLAN.fronts)[number] => PLAN.fronts.find((f) => f.id === id)!, open: string[] = [];
  for (const [id, ends] of [['corner north', bridgeRails(WEST)[0]!], ['corner south', bridgeRails(WEST)[1]!]] as const) {
    const { left, right } = rail(id), t = ends.turn * Math.PI / 180, begins = [ends.at[0] - Math.cos(t) * ends.half[0], ends.at[2] + Math.sin(t) * ends.half[0]] as const, own = id === 'corner north' ? right : left; expect(Math.hypot(own[0] - begins[0], own[1] - begins[1]), id).toBeLessThan(.05);
    const long = Math.hypot(right[0] - left[0], right[1] - left[1]), ox = (right[0] - left[0]) / long, oz = (right[1] - left[1]) / long; for (let k = 0; k <= long; k += .1) { const x = left[0] + ox * k, z = left[1] + oz * k; if (Math.min(...solids.map((b) => gap(b, x, ROAD, z))) > .15) open.push(`${id} ${k.toFixed(1)}`); }
  }
  expect(open).toEqual([]);
});
test('north of the yard no bare sheet of its own stands before the city\'s cliff', () => {
  // (68 m long and 32 m high, it had no light up there: a black wall for whoever flew by, 25 December 2026)
  const rocks = PLAN.fronts.filter((f) => f.kind === 'rock'); expect(rocks.map((f) => f.id)).toEqual(['rock yard']); for (const { left, right } of rocks) for (const [x, z] of [left, right]) expect(outOf(x, z).s).toBeLessThan(15);
});

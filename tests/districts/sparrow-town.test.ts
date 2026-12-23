// Sparrow Town's first street: the way through is free, nobody is put into something solid, no rivet crosses the street, and its cost.
import { expect, test } from 'vitest';
import { SFX_IDS } from '../../src/audio/types';
import { card } from '../../src/districts/sparrow-town/card';
import { byHand } from '../../src/districts/sparrow-town/dressing';
import { people } from '../../src/districts/sparrow-town/people';
import { DARK, PLAN } from '../../src/districts/sparrow-town/plan';
import { Rivets } from '../../src/districts/sparrow-town/rivets';
import { shapes, solidsOf } from '../../src/districts/sparrow-town/shapes';
import { FLOOR, HALF, LONG, spot } from '../../src/districts/sparrow-town/where';
import { zone } from '../../src/districts/sparrow-town/zone';
import { streetShapes } from '../../src/look/street/look';
import { faults } from '../../src/look/street/plan';
import { shuts } from '../../src/zone/city/edge';

const all = solidsOf(), gap = (b: (typeof all)[number], x: number, y: number, z: number): number => { if (y + 1.8 < b.y - b.hy || y > b.y + b.hy) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
const clear = (x: number, y: number, z: number): number => Math.min(...all.map((b) => gap(b, x, y, z)));
/** metres out from the street's middle */ const out = (x: number, z: number): number => { const [x0, , z0] = spot(0, 0), [x1, , z1] = spot(0, 1); return (x - x0) * (x1 - x0) + (z - z0) * (z1 - z0); };
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('the way through is free, 1.3 m to each side', () => { for (let s = 1.6; s < LONG - 2; s += .5) { const [x, y, z] = spot(s, .5, .3); expect(clear(x, y, z), `${s} m`).toBeGreaterThan(1.3); } });
test('for the way-finder, too, the way through is open: no long solid shuts the floor beside it', () => {
  const boxes = shapes({ phone: false }).ground.solids.filter((b) => !b.edge).map(shuts), shut: string[] = [];
  for (let s = 1.6; s < LONG - 2; s += .5) for (const q of [.3, 1.2]) { const [x, y, z] = spot(s, q); if (boxes.some(({ min, max, on }) => x > min.x && x < max.x && y > min.y && y < max.y && z > min.z && z < max.z && (!on || on(x, y, z)))) shut.push(`${s.toFixed(1)}, ${q}`); }
  expect(shut).toEqual([]);
});
test('nobody is put into something solid', () => {
  for (const [name, { at }] of Object.entries(card.spots)) expect(clear(at.x, at.y, at.z), name).toBeGreaterThan(.3);
  expect(/* (whoever sits is on something solid: free from the seat up) */ people.stands.filter((p) => clear(p.at.x, p.at.y + (p.seat ? p.seat + .05 : 0), p.at.z) < .1).map((p) => p.id)).toEqual([]); for (const b of zone.camps[0]!.bands) for (const { at } of b) expect(clear(at.x, at.y, at.z)).toBeGreaterThan(.5);
  for (const { id, along } of people.rounds) for (let i = 1; i < along.length; i++) for (let k = 0; k <= 10; k++) { const a = along[i - 1]!, b = along[i]!, t = k / 10; expect(clear(a.x + (b.x - a.x) * t, a.y, a.z + (b.z - a.z) * t), `${id} ${i}`).toBeGreaterThan(.4); }
});
test('the rivets fly outside the rail, and their lamps flare one after another', () => {
  const r = new Rivets(), lamps = r.lamps(); for (const { at } of lamps) expect(out(at[0], at[2])).toBeGreaterThan(HALF + 1.5);
  const peak = lamps.map(() => [0, 0] as [number, number]); /* (one throw: the next one comes after 6.2 s) */ for (let t = 0; t < 6; t += .02) { r.draw(.02); lamps.forEach((l, i) => { const v = l.live(); if (v > peak[i]![0]) peak[i] = [v, t]; }); } for (let i = 1; i < 5; i++) expect(peak[i]![1]).toBeGreaterThan(peak[i - 1]![1]); expect(peak.every(([v]) => v > 40)).toBe(true);
});
test('it costs no more than it may; with the power out only what people make burns', () => {
  const lit = streetShapes(PLAN, byHand(false)), dark = streetShapes(DARK, byHand(true)), of = ({ look: l }: typeof lit): number => [...Object.values(l.shapes), l.green, l.cloth, l.awnings, l.goods].reduce((n, s) => n + (s?.triangles ?? 0), 0);
  console.log('triangles', of(lit), of(dark), 'lamps', lit.lamps.length, dark.lamps.length); expect(of(lit)).toBeLessThan(550_000); expect(dark.lamps.length).toBeLessThan(lit.lamps.length); expect(dark.lamps.length).toBeLessThan(20); expect(FLOOR).toBe(103);
}, 60_000);
test('every sound it asks for exists', () => {
  const known = new Set<string>([...SFX_IDS, 'bucket']), code = import.meta.glob<string>(['../../src/districts/sparrow-town/rivets.ts', '../../src/zone/open/rounds.ts'], { eager: true, query: '?raw', import: 'default' });
  const asked = Object.values(code).flatMap((c) => [...c.matchAll(/(?:says|sound)\(([^;]*?)(?:, |\))/g)].flatMap((m) => [...m[1]!.replace(/=== '\w+'/g, '').matchAll(/'(\w+)'/g)].map((q) => q[1]!))); expect(asked.length).toBeGreaterThan(6); expect(asked.filter((s) => !known.has(s))).toEqual([]);
});
test('the worker can draw it, and hand it over', async () => {
  const made = await shapes({ phone: false }); expect(() => structuredClone({ lamps: made.lamps, prints: made.prints, solids: made.solids, ground: made.ground })).not.toThrow(); expect(made.solids!.every((b) => [b.x, b.y, b.z, b.hx, b.hy, b.hz].every(Number.isFinite))).toBe(true);
  for (const { at } of made.lamps) expect(at.every(Number.isFinite)).toBe(true);
}, 60_000);
test('where he is sent to ask, somebody stands at every hour', () => {
  const asks = zone.jobs.flatMap((j) => (j.work?.kind === 'find' ? j.work.at : [])), always = people.stands.filter((p) => !p.hours && !p.beaten); expect(asks.length).toBeGreaterThan(2);
  expect(asks.filter((a) => !always.some((p) => Math.hypot(p.at.x - a.x, p.at.z - a.z) < 1.6)).map((a) => `${a.x.toFixed(1)}, ${a.z.toFixed(1)}`)).toEqual([]);
});

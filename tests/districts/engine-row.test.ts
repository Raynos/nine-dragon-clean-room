// Engine Row: the plan holds, the way is free, the shadow always comes before the gust, and the gust never blows over the open edge.
import { expect, test } from 'vitest';
import { BEAT, FORCE, Wheel } from '../../src/districts/engine-row/beat';
import { card } from '../../src/districts/engine-row/card';
import { wheel } from '../../src/districts/engine-row/engine';
import { people } from '../../src/districts/engine-row/people';
import { PLAN } from '../../src/districts/engine-row/plan';
import { shapes, solidsOf } from '../../src/districts/engine-row/shapes';
import { BEFORE, DECK, GUST, HUB, LIP, RADIUS, ROAD, WAY } from '../../src/districts/engine-row/where';
import { zone } from '../../src/districts/engine-row/zone';
import { faults } from '../../src/look/street/plan';

const all = solidsOf(), gap = (x: number, z: number): number => Math.min(...all.map((b) => { if (b.y - b.hy > ROAD + 1.8 || b.y + b.hy < ROAD + .2) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); }));
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('the way is free from end to end, and so is every named place', () => {
  WAY.slice(1).forEach((b, i) => { const a = WAY[i]!; for (let t = 0; t <= 1; t += .1) expect(gap(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), `${i} ${t.toFixed(1)}`).toBeGreaterThan(.9); });
  for (const [name, { at }] of Object.entries(card.spots)) expect(gap(at.x, at.z), name).toBeGreaterThan(.4);
});
test('first the shadow, then a pause, then the gust; a braked wheel stops, and so does its wind', () => {
  const w = new Wheel('x'); let shadow = -9, last = 0, gusts = 0; for (let t = 0; t < BEAT * 6; t += 1 / 60) { w.tick(1 / 60); if (w.shadow !== null) shadow = t; const g = w.gust; if (g > 0 && !last && t > BEAT) { gusts++; expect(t - shadow).toBeGreaterThan(.3); expect(t - shadow).toBeLessThan(1); } expect(g).toBeLessThanOrEqual(FORCE); last = g; }
  expect(gusts).toBeGreaterThanOrEqual(4); w.braked = true; for (let t = 0; t < 6; t += 1 / 60) w.tick(1 / 60); expect(w.pace).toBe(0); expect(w.gust).toBe(0);
});
test('the gust blows along the rail, and the rail stands unbroken beside it', () => { const line = LIP[1]!; for (let z = GUST.from[1]; z <= GUST.to[1]; z += .5) { const i = line.findIndex((p) => p[1] >= z), a = line[i - 1]!, b = line[i]!, k = (z - GUST.from[1]) / (GUST.to[1] - GUST.from[1]), rail = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); expect(rail - (GUST.from[0] + (GUST.to[0] - GUST.from[0]) * k)).toBeGreaterThan(1.5); } });
test('nobody on the deck is reached by a blade', () => { expect(DECK.y + 1.9 < HUB - RADIUS || DECK.v0 > BEFORE + .75).toBe(true); });
test('it costs no more than it may', () => {
  const { look, lamps } = shapes({ phone: false }), n = [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet].reduce((k, s) => k + (s?.triangles ?? 0), 0) + 5 * wheel().triangles; console.log('triangles', n, 'lamps', lamps.length); expect(n).toBeLessThan(550_000); expect(lamps.length).toBeLessThan(160);
}, 60_000);
test('everybody has room, and nobody stands where the gust runs', () => {
  for (const { id, at } of people.stands) { expect(gap(at.x, at.z), id).toBeGreaterThan(.2); expect(at.z > GUST.from[1] && at.z < GUST.to[1] && Math.abs(at.x - GUST.from[0]) < GUST.half, id).toBe(false); }
  for (const { id, along } of people.rounds) along.slice(1).forEach((b, i) => { const a = along[i]!; for (let t = 0; t <= 1; t += .05) expect(gap(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t), `${id} ${i}`).toBeGreaterThan(.3); });
});
test('the camp and the finds lie on free ground, off the gust, and the camp is well away from who stands about', () => {
  const [camp] = zone.camps, { min, max } = camp!.box; for (const b of camp!.bands) for (const f of b) expect(gap(f.at.x, f.at.z)).toBeGreaterThan(.4);
  for (const { id, at } of people.stands) expect(at.x > min.x && at.x < max.x && at.z > min.z && at.z < max.z, id).toBe(false); expect(max.x).toBeLessThan(GUST.from[0] - GUST.half);
  for (const h of zone.finds!.hidden ?? []) if ('on' in h && h.on!.at.y < ROAD + 1) expect(gap(h.on!.at.x, h.on!.at.z), h.id).toBeGreaterThan(.25);
});
test('every rivet of the round sits on the rail', () => {
  const [r] = zone.rounds!, line = LIP[1]!; for (let i = 0; i < r!.heads; i++) { const k = i / (r!.heads - 1), x = r!.from.x + (r!.to.x - r!.from.x) * k, z = r!.from.z + (r!.to.z - r!.from.z) * k, n = line.findIndex((p) => p[1] >= z), a = line[n - 1]!, b = line[n]!; expect(Math.abs(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) - x)).toBeLessThan(.12); }
  expect(gap(r!.start.x, r!.start.z)).toBeGreaterThan(.4);
});

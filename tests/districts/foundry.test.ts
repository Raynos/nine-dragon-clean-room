import { expect, test } from 'vitest';
import { BURNS, POUR, burns, heat } from '../../src/districts/foundry/beat';
import { touch } from '../../src/districts/foundry/burn';
import { people } from '../../src/districts/foundry/people';
import { shapes, solidsOf } from '../../src/districts/foundry/shapes';
import { card } from '../../src/districts/foundry/card';
import { zone } from '../../src/districts/foundry/zone';
import { CHANNEL, GLOWS, GRILLE, outOf, spot } from '../../src/districts/foundry/where';

test('the melt comes down the channel, stays while it runs and has cooled before the next pour', () => {
  const far = CHANNEL.to - CHANNEL.from, there = far / POUR.speed;
  expect(heat(0, 1)).toBe(1); expect(heat(far, there - 1)).toBeLessThan(BURNS); expect(heat(far, there + 1)).toBe(1); expect(heat(far, POUR.runs + there - .1)).toBe(1);
  // the last third of the time it bears him, all along
  for (const u of [0, far / 2, far]) { expect(heat(u, POUR.every * .67)).toBeLessThan(BURNS); expect(heat(u, POUR.every - .01)).toBeCloseTo(heat(u, 0), 1); }
  expect(burns(CHANNEL.from + 3, 1)).toBe(false);
});
test('nobody stands or walks in what is solid or in the melt, and the grille lies free beside the channel', () => {
  const own = solidsOf(), at = [...people.stands.map((p) => ({ id: p.id, ...p.at })), ...people.rounds.flatMap((r) => r.along.map((p) => ({ id: r.id, ...p })))];
  const hit = (p: { x: number; z: number }, by = .25) => own.some((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), x = p.x - b.x, z = p.z - b.z; return Math.abs(x * c - z * s) < b.hx + by && Math.abs(x * s + z * c) < b.hz + by; });
  at.push(...Object.entries(card.spots).filter(([id]) => id !== 'plate').map(([id, m]) => ({ id, ...m.at })), ...zone.camps.flatMap((c) => c.bands.flat().map((f) => ({ id: f.own!.id, ...f.at }))));
  expect(at.filter((p) => hit(p)).map((p) => p.id)).toEqual([]);
  expect(GRILLE.q - GRILLE.half - .1).toBeGreaterThan(CHANNEL.q + CHANNEL.half + CHANNEL.kerb + .5); const [x, , z] = spot(GRILLE.s, GRILLE.q); expect(hit({ x, z }, 1)).toBe(false);
});
test('the melt\'s lamps are the first of the street, and all of it is light enough for a phone', () => {
  const s = shapes({ phone: false }); GLOWS.forEach((g, i) => { expect(s.lamps[i]!.at[0]).toBeCloseTo(spot(g.s, g.q)[0], 5); });
  const n = Object.values(s.look.shapes).reduce((a, q) => a + q.triangles, 0) + s.look.wet!.triangles; expect(n).toBeGreaterThan(20_000); expect(n).toBeLessThan(400_000); expect(s.lamps.length).toBeLessThan(40);
});
test('whoever steps into the melt goes back to the side he came from, and over it he is safe', () => {
  const [x, y, z] = spot(32, CHANNEL.q), o = outOf(x, z); expect(o.s).toBeCloseTo(32, 1); expect(o.q).toBeCloseTo(CHANNEL.q, 1);
  const way = touch({ x, y: y + .05, z }, 1)!; expect(outOf(x + way.x, z + way.z).q).toBeGreaterThan(CHANNEL.q + .9); expect(touch({ x, y: y + .4, z }, 1)).toBeNull(); expect(touch({ x: x + 2, y, z }, 1)).toBeNull();
});

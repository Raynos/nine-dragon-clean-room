import { afterAll, beforeAll, expect, test } from 'vitest';
import { card } from '../../src/districts/foundry/card';
import { people } from '../../src/districts/foundry/people';
import { type Flat, shapes, solidsOf } from '../../src/districts/foundry/shapes';
import { HOLE, STAIR } from '../../src/districts/foundry/stair';
import { FLOOR, spot } from '../../src/districts/foundry/where';

// The stair from the Black Streets, open: whether it is so in the game, stair.ts says.
const was = STAIR.open; beforeAll(() => { STAIR.open = true; }); afterAll(() => { STAIR.open = was; });
const [W, E] = HOLE.x, [N, S] = HOLE.z, over = (o: Flat, x: number, z: number, by = 0): boolean => { const c = Math.cos(o.yaw), n = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * n) < o.hx + by && Math.abs(dx * n + dz * c) < o.hz + by; };
test('nothing of ours lies in the hole, and the paving bears him all round it', () => {
  const all = solidsOf(), floors = all.filter((o) => Math.abs(o.y + o.hy - (FLOOR - .03)) < .001);
  for (let x = W + .05; x < E; x += .1) for (let z = N + .05; z < S; z += .1) expect(all.filter((o) => over(o, x, z)).length, `${x.toFixed(2)} ${z.toFixed(2)}`).toBe(0);
  for (let s = 26; s < 48; s += .2) for (let q = -8; q <= 8; q += .2) { const [x, , z] = spot(s, q); if (x > W - .15 && x < E + .15 && z > N - .02 && z < S + .15) continue; expect(floors.some((o) => over(o, x, z)), `${s.toFixed(1)} ${q.toFixed(1)}`).toBe(true); }
});
test('the flight that passes under our floor has its headroom', () => { for (const o of solidsOf()) for (let x = -60; x < W; x += .2) for (let z = 113.9; z < 115.2; z += .2) if (over(o, x, z)) expect(o.y - o.hy).toBeGreaterThan(64.939); });
test('he steps out to the north over the whole width, and nobody stands or walks where the hole is', () => {
  const own = solidsOf().filter((o) => o.y + o.hy > FLOOR); for (let x = W + .3; x <= E - .3; x += .1) for (let z = N - 1.5; z <= N + .3; z += .1) expect(own.some((o) => over(o, x, z, .28)), `${x.toFixed(2)} ${z.toFixed(2)}`).toBe(false);
  const at = [...people.stands.map((p) => p.at), ...people.rounds.flatMap((r) => r.along), ...Object.values(card.spots).map((m) => m.at)]; expect(at.filter((p) => p.x > W - .5 && p.x < E + .5 && p.z > N - .5 && p.z < S + .5)).toEqual([]);
});
test('no paving is drawn over it, and all of it stays light enough', () => {
  const { look, lamps } = shapes({ phone: false }), mesh = look.wet!.build(), p = mesh.getAttribute('position'), index = mesh.getIndex()!;
  // (looked down on: does a triangle of the paving cover a place in the hole?)
  const covers = (x: number, z: number): boolean => { for (let i = 0; i < index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k)), side = (q: number, r: number): number => (p.getX(r) - p.getX(q)) * (z - p.getZ(q)) - (p.getZ(r) - p.getZ(q)) * (x - p.getX(q)), d = [side(a!, b!), side(b!, c!), side(c!, a!)]; if (d.every((v) => v > 0) || d.every((v) => v < 0)) return true; } return false; };
  for (const x of [W + .1, (W + E) / 2, E - .1]) for (const z of [N + .15, 112.4, 113.35, 114.3, S - .15]) expect(covers(x, z), `${x} ${z}`).toBe(false); expect(covers(W - 1, 113)).toBe(true); expect(covers((W + E) / 2, N - .5)).toBe(true);
  expect(lamps.length).toBeLessThan(40); expect(Object.values(look.shapes).reduce((a, q) => a + q.triangles, 0)).toBeLessThan(400_000);
});

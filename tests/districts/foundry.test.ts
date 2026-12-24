import { expect, test } from 'vitest';
import { BURNS, POUR, burns, heat, passes, since, tap } from '../../src/districts/foundry/beat';
import { touch } from '../../src/districts/foundry/burn';
import { ANVILS, left } from '../../src/districts/foundry/sound';
import { people } from '../../src/districts/foundry/people';
import { shapes, solidsOf } from '../../src/districts/foundry/shapes';
import { HOLE, STAIR } from '../../src/districts/foundry/stair';
import { card } from '../../src/districts/foundry/card';
import { zone } from '../../src/districts/foundry/zone';
import { CHANNEL, DEEP, FLOOR, FURNACE, GLOWS, GRILLE, OPEN, SHOPS, outOf, spot } from '../../src/districts/foundry/where';

test('the melt comes down the channel, stays while it runs and has cooled before the next pour', () => {
  const far = CHANNEL.to - CHANNEL.from, there = far / POUR.speed;
  expect(heat(0, 1)).toBe(1); expect(heat(far, there - 1)).toBeLessThan(BURNS); expect(heat(far, there + 1)).toBe(1); expect(heat(far, POUR.runs + there - .1)).toBe(1);
  // the last third of the time it bears him, all along
  for (const u of [0, far / 2, far]) { expect(heat(u, POUR.every * .67)).toBeLessThan(BURNS); expect(heat(u, POUR.every - .01)).toBeCloseTo(heat(u, 0), 1); }
  expect(burns(CHANNEL.from + 3, 1)).toBe(false);
});
test('nobody stands or walks in what is solid or in the melt, and the grille lies free beside the channel', () => {
  const own = /* (not the floor he stands on) */ solidsOf().filter((b) => b.y + b.hy > FLOOR), at = [...people.stands.map((p) => ({ id: p.id, ...p.at })), ...people.rounds.flatMap((r) => r.along.map((p) => ({ id: r.id, ...p })))];
  const hit = (p: { x: number; z: number }, by = .25) => own.some((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), x = p.x - b.x, z = p.z - b.z; return Math.abs(x * c - z * s) < b.hx + by && Math.abs(x * s + z * c) < b.hz + by; });
  at.push(...Object.entries(card.spots).filter(([id]) => id !== 'plate').map(([id, m]) => ({ id, ...m.at })), ...zone.camps.flatMap((c) => c.bands.flat().map((f) => ({ id: f.own!.id, ...f.at }))));
  expect(at.filter((p) => hit(p)).map((p) => p.id)).toEqual([]);
  expect(GRILLE.q - GRILLE.half - .1).toBeGreaterThan(CHANNEL.q + CHANNEL.half + CHANNEL.kerb + .5); const [x, , z] = spot(GRILLE.s, GRILLE.q); expect(hit({ x, z }, 1)).toBe(false);
});
test('the melt\'s lamps are the first of the street, and all of it is light enough for a phone', () => {
  const s = shapes({ phone: false }); GLOWS.forEach((g, i) => { expect(s.lamps[i]!.at[0]).toBeCloseTo(spot(g.s, g.q)[0], 5); }); const [fx, , fz] = spot(FURNACE.s, FURNACE.q), f = s.lamps[GLOWS.length]!.at; expect(Math.hypot(f[0] - fx, f[2] - fz)).toBeLessThan(3);
  const n = Object.values(s.look.shapes).reduce((a, q) => a + q.triangles, 0) + s.look.wet!.triangles; expect(n).toBeGreaterThan(20_000); expect(n).toBeLessThan(400_000); /* (one of them over the board to the dyers' lift, one in the passage to the slag road; a phone takes the strongest six) */ expect(s.lamps.length).toBeLessThan(42);
});
test('the tap opened by hand begins a new pour, closed it ends this one, and by itself it opens again', () => {
  const go = (s: number): void => { for (let i = 0; i < s * 10; i++) passes(.1); }; tap(false); go(90); expect(heat(5)).toBeLessThan(BURNS); tap(true); expect(since()).toBe(0); go(4); expect(heat(5)).toBe(1); expect(heat(19)).toBeLessThan(BURNS);
  tap(false); go(20); expect(heat(0)).toBeLessThan(.6); go(POUR.every); expect(heat(0, .7)).toBe(1); expect(since()).toBeLessThan(POUR.every);
});
test('every forge has a note of its own, and is not heard from the far end of the street', () => {
  expect(new Set(ANVILS.map((a) => a.note)).size).toBe(ANVILS.length); expect(ANVILS.length).toBeGreaterThan(3); const a = ANVILS[0]!.at; expect(left(a, a, 7)).toBe(1); expect(left(a, { ...a, z: a.z + 60 }, 7)).toBeLessThan(.02);
});
test('whoever steps into the melt goes back to the side he came from, and over it he is safe', () => {
  const [x, y, z] = spot(32, CHANNEL.q), o = outOf(x, z); expect(o.s).toBeCloseTo(32, 1); expect(o.q).toBeCloseTo(CHANNEL.q, 1);
  const way = touch({ x, y: y + .05, z }, 1)!; expect(outOf(x + way.x, z + way.z).q).toBeGreaterThan(CHANNEL.q + .9); expect(touch({ x, y: y + .4, z }, 1)).toBeNull(); expect(touch({ x: x + 2, y, z }, 1)).toBeNull();
});
test('from the bend nobody gets behind the workshops, past the gate or over the river: only down the street', () => {
  const walls = [...solidsOf().filter((b) => b.hy > .5), ...SHOPS.map((o) => ({ x: o.x, z: o.z, hx: o.wide / 2, hz: DEEP / 2, yaw: o.turn * Math.PI / 180 }))], C = .3, R = .25, seen = new Set<string>(), [x0, , z0] = spot(62, 1), queue: [number, number][] = [[0, 0]], out: string[] = [];
  const shut = (x: number, z: number): boolean => walls.some((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.hx + R && Math.abs(dx * s + dz * c) < b.hz + R; });
  for (let p = queue.pop(); p; p = queue.pop()) { const [i, k] = p, key = `${i} ${k}`; if (seen.has(key)) continue; seen.add(key); const x = x0 + i * C, z = z0 + k * C; if (shut(x, z)) continue; const o = outOf(x, z); if (o.s > 87) continue; if (Math.abs(o.q) > 15 || z < 74) { out.push(`${x.toFixed(1)} ${z.toFixed(1)}`); if (out.length > 3) break; continue; } queue.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); }
  expect(out).toEqual([]); const [gx, , gz] = [card.spots.gate!.at.x, 0, card.spots.gate!.at.z]; expect([...seen].some((q) => { const [i, k] = q.split(' ').map(Number); return Math.hypot(x0 + i! * C - gx, z0 + k! * C - gz) < .5; })).toBe(true);
});
test('nobody jumps over the railing at the bend: behind it is a ledge he would be stuck on', () => {
  const high = solidsOf().filter((o) => o.y - o.hy < FLOOR + .1 && o.y + o.hy > FLOOR + 6), holds = (x: number, z: number): boolean => high.some((o) => { const c = Math.cos(o.yaw), n = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * n) < o.hx && Math.abs(dx * n + dz * c) < o.hz; });
  // straight out from the street, every quarter of a metre: each way crosses something high
  for (let s = OPEN.from; s <= OPEN.to; s += .25) { let held = false; for (let q = OPEN.q - 1; q < OPEN.q + 1 && !held; q += .04) { const [x, , z] = spot(s, q); held = holds(x, z); } expect(held, `at ${s}`).toBe(true); }
});
test('the paving bears him everywhere, over the slits between the decks of the city as well', () => {
  const floors = solidsOf().filter((o) => Math.abs(o.y + o.hy - (FLOOR - .03)) < .001);
  for (let s = 2; s < 88; s += .5) for (let q = -6; q <= 6; q += 1) { const [x, , z] = spot(s, q); if (STAIR.open && x > HOLE.x[0] - .15 && x < HOLE.x[1] + .15 && z > HOLE.z[0] - .02 && z < HOLE.z[1] + .15) continue; expect(floors.some((o) => { const c = Math.cos(o.yaw), n = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * n) < o.hx && Math.abs(dx * n + dz * c) < o.hz; }), `at ${s}, ${q}`).toBe(true); }
});

// The pot line (src/districts/pot-line): nobody stands or walks in something solid, the train keeps to its rails and waits for whoever stands on them, the sand box is reached from its last car, and it
// costs what it may.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/pot-line/card';
import { people } from '../../src/districts/pot-line/people';
import { ground, shapes } from '../../src/districts/pot-line/shapes';
import { blocked, make, train } from '../../src/districts/pot-line/train';
import { CAR, CHEST, HALF, LANE, LAST, PILLARS, RAILS, round, SAND, STOPS, TOWER, WAY, Y } from '../../src/districts/pot-line/where';
import { zone } from '../../src/districts/pot-line/zone';
import { Physics } from '../../src/core/physics';

const pillars: Solid[] = PILLARS.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + 9, z, hx: .5, hy: 9, hz: .5 })), walls = [...ground().filter((s) => s.tone !== 'floor'), ...pillars];
const into = (p: Vec, r: number, list: readonly Solid[] = walls): Solid | undefined => list.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.8; });
const along = (line: readonly Vec[], r: number): string[] => line.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k): Vec => { const a = line[i]!, t = k / 20; return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }; }).filter((p) => into(p, r)).map((p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));
const out = (p: { x: number; z: number }): number => Math.hypot(p.x - TOWER.x, p.z - TOWER.z);

it('puts nobody into something solid or on the rails, and lets everybody by', () => {
  expect(people.stands.filter((p) => into(p.at, .2)).map((p) => p.id)).toEqual([]); for (const r of people.rounds) expect(along(r.along, .25), r.id).toEqual([]); for (const [name, { at }] of Object.entries(card.spots)) expect(into(at, .3), name).toBeUndefined();
  for (const c of zone.camps) for (const f of c.bands.flat()) { expect(into(f.at, .4), `${c.id} ${f.own?.name}`).toBeUndefined(); expect(f.own, c.id).toBeDefined(); expect(Math.abs(out(f.at) - RAILS.r), f.own?.name).toBeGreaterThan(1.5); expect(f.at.x > c.box!.min.x && f.at.x < c.box!.max.x && f.at.z > c.box!.min.z && f.at.z < c.box!.max.z, `${f.at.x}, ${f.at.z}`).toBe(true); }
  for (const way of [WAY, LANE]) expect(along(way.map(([x, z]) => ({ x, y: Y, z })), .42)).toEqual([]);
});
it('leaves the train its room, and has nothing solid in its way but the buffers', () => { expect(walls.filter((s) => s.hz !== .8 && s.z > 89 && Math.abs(out(s) - RAILS.r) < CAR.hx + Math.max(s.hx, s.hz) + .05).map((s) => `${s.x.toFixed(1)}, ${s.z.toFixed(1)}`)).toEqual([]); });
it('lets the last car stand by the sand box, a leap away', () => {
  const off = (SAND.deg - LAST) * Math.PI / 180 * RAILS.r; expect(Math.abs(off - CHEST.z)).toBeLessThan(.1); const gap = SAND.r - SAND.half - RAILS.r - CHEST.hx; expect(gap).toBeGreaterThan(CAR.hx - CHEST.hx + .05); expect(gap).toBeLessThan(1.4); expect(SAND.top - CAR.floor - CHEST.high).toBeLessThan(1.05); expect(card.spots['find 1']!.at.y).toBeCloseTo(Y + .05 + SAND.top);
});
it('waits for whoever stands before it on the rails, and for nobody beside them', () => {
  const on = (deg: number, m: number, r: number = RAILS.r) => { const [x, z] = round(deg + m * 180 / Math.PI / RAILS.r, r); return { x, y: Y, z }; };
  expect(blocked(0, 1, on(0, HALF + 2))).toBe(true); expect(blocked(0, -1, on(0, HALF + 2))).toBe(false); expect(blocked(0, -1, on(0, -HALF - 2))).toBe(true); expect(blocked(0, 1, on(0, HALF + 2, 43))).toBe(false); expect(blocked(0, 1, on(0, HALF + 9))).toBe(false); expect(blocked(0, 1, on(0, 0))).toBe(false);
});
it('goes from the workshops to the heap and back by itself, and never leaves its rails', async () => {
  const phys = await Physics.create(), hero = { pos: { x: 0, y: 300, z: 0 }, grounded: true, vel: { x: 0, y: 0, z: 0 } }; let speed: number = CAR.pace; const ride = make(phys, 0, () => speed), been: number[] = [];
  for (let t = 0; t < 60 * 70; t++) { ride.tick(hero as never); if (ride.at !== null && been.at(-1) !== ride.at) been.push(ride.at); for (const c of ride.cars) { expect(Math.abs(out(c.pose) - RAILS.r)).toBeLessThan(.1); expect(c.pose.y).toBeCloseTo(Y + CAR.floor, 2); } }
  expect(been).toEqual([0, 1, 0]); while (ride.at !== null) ride.tick(hero as never); for (let t = 0; t < 200; t++) ride.tick(hero as never); speed = 0; for (let t = 0; t < 120; t++) ride.tick(hero as never); const { x } = ride.cars[0]!.pose; for (let t = 0; t < 60; t++) ride.tick(hero as never); expect(ride.cars[0]!.pose.x).toBe(x); speed = CAR.pace; for (let t = 0; t < 60; t++) ride.tick(hero as never); expect(ride.cars[0]!.pose.x).not.toBe(x);
  expect(STOPS[1] - STOPS[0]).toBeGreaterThan(80);
});
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids, prints } = made; expect(() => structuredClone({ lamps, solids, prints, ground: made.ground })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0), rolls = train().movers.reduce((q, m) => q + m.shape.triangles, 0); console.log('triangles', n, 'train', rolls, 'lamps', lamps!.length); expect(n).toBeLessThan(120_000); expect(rolls).toBeLessThan(20_000); for (const l of lamps!) expect(l.at.every(Number.isFinite)).toBe(true);
}, 60_000);

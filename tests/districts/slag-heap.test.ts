// The slag heap (src/districts/slag-heap): nobody stands or walks in something solid, the topmost bale can be climbed, the ladle does what the smoke says, and it costs what it may.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/slag-heap/card';
import { people } from '../../src/districts/slag-heap/people';
import { pours, TURN } from '../../src/districts/slag-heap/pour';
import { ground, shapes } from '../../src/districts/slag-heap/shapes';
import { HEAP, PUMP, SCRAP, SOUTH, TANK, WAY, Y } from '../../src/districts/slag-heap/where';
import { zone } from '../../src/districts/slag-heap/zone';
import { tankOf } from '../../src/zone/open/stoker';

const walls = ground().filter((s) => s.tone !== 'floor');
const into = (p: Vec, r: number, list: readonly Solid[] = walls): Solid | undefined => list.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.8; });
const along = (line: readonly Vec[], r: number): string[] => line.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k): Vec => { const a = line[i]!, t = k / 20; return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }; }).filter((p) => into(p, r)).map((p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));

it('puts nobody into something solid, and lets everybody by', () => {
  expect(people.stands.filter((p) => into(p.at, .2)).map((p) => p.id)).toEqual([]); for (const [name, { at }] of Object.entries(card.spots)) expect(into(at, .3), name).toBeUndefined();
  for (const c of zone.camps) for (const f of c.bands.flat()) { expect(into(f.at, .4), `${c.id} ${f.own?.name}`).toBeUndefined(); expect(f.at.x > c.box!.min.x && f.at.x < c.box!.max.x && f.at.z > c.box!.min.z && f.at.z < c.box!.max.z, c.id).toBe(true); }
  for (const way of [WAY, SOUTH]) expect(along(way.map(([x, z]) => ({ x, y: Y, z })), .5)).toEqual([]);
});
it('has bales that one can climb, one after the other, to what lies on the last', () => { const steps = SCRAP.slice(0, 3); let was = 0; for (const [, , , , , top] of steps) { expect(top - was).toBeLessThan(1.05); was = top; } expect(card.spots['find 1']!.at.y).toBeCloseTo(Y + .05 + was, 1); });
it('has the tank where he pumps', () => { const { tank, pump } = tankOf(card.spots.stoker!); expect(Math.hypot(tank.x - TANK.x, tank.z - TANK.z)).toBeLessThan(.1); expect(Math.hypot(pump.x - PUMP[0], pump.z - PUMP[1])).toBeLessThan(.1); });
it('tips its ladle once a turn, and the heap is brightest then', () => { expect(pours(0).runs).toBe(0); expect(pours((TURN.pours + TURN.empty) / 2)).toMatchObject({ over: 1, runs: 1, hot: 1 }); expect(pours(TURN.all - .1).hot).toBeLessThan(.5); for (let t = 0; t < 48; t += .1) { const { hot } = pours(t); expect(hot).toBeGreaterThan(.3); expect(hot).toBeLessThanOrEqual(1); } });
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids, prints } = made; expect(() => structuredClone({ lamps, solids, prints, ground: made.ground })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0); console.log('triangles', n, 'lamps', lamps!.length); expect(n).toBeLessThan(400_000); expect(lamps![0]!.at[0]).toBeCloseTo(HEAP.x); expect(lamps![0]!.power).toBe(260); for (const l of lamps!) expect(l.at.every(Number.isFinite)).toBe(true);
}, 60_000);

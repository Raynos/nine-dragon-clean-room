// The casting floor (src/districts/casting-floor): nobody stands or walks in something solid or in a pillar, the topmost moulding box can be climbed, the iron runs in turn, and it costs what it may.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/casting-floor/card';
import { heat, taps, TURN } from '../../src/districts/casting-floor/flow';
import { people } from '../../src/districts/casting-floor/people';
import { ground, shapes } from '../../src/districts/casting-floor/shapes';
import { BED, BOXES, PILLARS, ROUND, WAY, Y } from '../../src/districts/casting-floor/where';
import { zone } from '../../src/districts/casting-floor/zone';

const pillars: Solid[] = PILLARS.x.flatMap((x) => PILLARS.z.map((z): Solid => ({ tone: 'wall', x, y: Y + 9, z, hx: PILLARS.half, hy: 9, hz: PILLARS.half }))), walls = [...ground().filter((s) => s.tone !== 'floor'), ...pillars];
const into = (p: Vec, r: number, list: readonly Solid[] = walls): Solid | undefined => list.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.8; });
const along = (line: readonly Vec[], r: number): string[] => line.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k): Vec => { const a = line[i]!, t = k / 20; return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }; }).filter((p) => into(p, r)).map((p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));

it('puts nobody into something solid, and lets everybody by', () => {
  expect(people.stands.filter((p) => into(p.at, .2)).map((p) => p.id)).toEqual([]); for (const r of people.rounds) expect(along(r.along, .25), r.id).toEqual([]); for (const [name, { at }] of Object.entries(card.spots)) expect(into(at, .3), name).toBeUndefined();
  for (const c of zone.camps) for (const f of c.bands.flat()) { expect(into(f.at, .4), `${c.id} ${f.own?.name}`).toBeUndefined(); expect(f.own, `${c.id}`).toBeDefined(); expect(f.at.x > c.box!.min.x && f.at.x < c.box!.max.x && f.at.z > c.box!.min.z && f.at.z < c.box!.max.z, c.id).toBe(true); }
  for (const way of [WAY, ROUND]) expect(along(way.map(([x, z]) => ({ x, y: Y, z })), .5)).toEqual([]);
});
it('stands in no pillar of the city', () => { expect(ground().filter((s) => s.tone !== 'floor' && into({ x: s.x, y: s.y - s.hy, z: s.z }, 0, pillars)).length).toBe(0); });
it('has boxes that one can climb, one after the other, to what lies on the last', () => { let was = 0; for (const [, , , , top] of BOXES.slice(0, 3)) { expect(top - was).toBeLessThan(1.05); was = top; } expect(card.spots['find 1']!.at.y).toBeCloseTo(Y + .05 + was, 1); });
it('taps one furnace after the other, and the iron reaches the last pig white and is dark before the next', () => {
  expect([0, 5, 12].every((t) => taps(t) && !taps(t - TURN.later))).toBe(true); const last = BED.z1 - 55 + BED.long; expect(last / TURN.pace).toBeLessThan(TURN.runs + 1); expect(heat(last / TURN.pace + .1, last)).toBeGreaterThan(.9); expect(heat(TURN.all - .1, 1)).toBeLessThan(.1); for (let t = 0; t < 92; t += .3) for (const far of [0, 5, 12]) { expect(heat(t, far)).toBeGreaterThan(.06); expect(heat(t, far)).toBeLessThanOrEqual(1); }
});
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids, prints } = made; expect(() => structuredClone({ lamps, solids, prints, ground: made.ground })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0); console.log('triangles', n, 'lamps', lamps!.length); expect(n).toBeLessThan(200_000); expect(lamps![0]!.at[0]).toBeCloseTo(BED.x); for (const l of lamps!) expect(l.at.every(Number.isFinite)).toBe(true);
}, 60_000);

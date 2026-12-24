// Where the Foundry's workers live (src/districts/foundry-homes): nobody stands or walks in something solid, whoever is asked for is there, nothing hangs in the way, and it costs what it may.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/foundry-homes/card';
import { tall } from '../../src/districts/foundry-homes/chimneys';
import { crane, ROUND } from '../../src/districts/foundry-homes/crane';
import { indoors } from '../../src/districts/foundry-homes/indoors';
import { people } from '../../src/districts/foundry-homes/people';
import { ground, shapes } from '../../src/districts/foundry-homes/shapes';
import { SEATS, SHIFT, Shift } from '../../src/districts/foundry-homes/shift';
import { CRANE, HIGH, WAY, Y } from '../../src/districts/foundry-homes/where';
import { zone } from '../../src/districts/foundry-homes/zone';

const walls = ground().filter((s) => s.tone !== 'floor');
/** the solid thing somebody at a place, `r` thick, stands in */
const into = (p: Vec, r: number, list: readonly Solid[] = walls): Solid | undefined => list.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .35 && b.y - b.hy < p.y + 1.7; });
const along = (line: readonly Vec[], r: number): string[] => line.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k): Vec => { const a = line[i]!, t = k / 20; return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }; }).filter((p) => into(p, r)).map((p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));

it('puts nobody into something solid, and lets everybody by', () => {
  expect(people.stands.filter((p) => p.seat === undefined && into(p.at, .2)).map((p) => p.id)).toEqual([]);
  for (const r of people.rounds) expect(along(r.along, .3), r.id).toEqual([]); for (const c of people.crowd!.places) expect(along(c.along, .3)).toEqual([]);
  for (const [name, { at }] of Object.entries(card.spots)) if (name !== 'tea-keeper') expect(into(at, .3), name).toBeUndefined(); expect(into(zone.board!, .3)).toBeUndefined();
  expect(along(WAY.map(([x, z]) => ({ x, y: Y, z })), .5)).toEqual([]);
});
it('hangs its washing over everybody\'s head', () => { for (const [, , , , up] of HIGH) expect(up).toBeGreaterThan(5.5); });
it('has somebody wherever he is sent to ask or to give, at every hour', () => {
  const always = people.stands.filter((p) => !p.hours && !p.beaten), near = (a: Vec): boolean => always.some((p) => Math.hypot(p.at.x - a.x, p.at.z - a.z) < 1.6);
  for (const { work } of zone.jobs) { if (work?.kind === 'find') expect(work.at.filter((a) => !near(a))).toEqual([]); if (work?.kind === 'bring') expect(near(work.give.at)).toBe(true); }
  expect(indoors).toHaveLength(3);
});
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids, prints } = made; expect(() => structuredClone({ lamps, solids, prints, ground: made.ground })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0); console.log('triangles', n, 'lamps', lamps!.length); expect(n).toBeLessThan(400_000); for (const l of lamps!) expect(l.at.every(Number.isFinite)).toBe(true);
}, 60_000);
it('changes the shift at every whistle: one goes, the other comes in and sits down, and nobody walks through a wall', () => {
  const s = new Shift(), wrong = new Set<string>(); expect(SEATS.length).toBeGreaterThanOrEqual(13); expect(s.now().length).toBe(13); let least = 99, up = 0;
  for (let t = 0; t < SHIFT.every * 3; t += .1) {
    s.moves(.1, null); least = Math.min(least, s.now().length); up = Math.max(up, s.up);
    for (const a of s.now()) { expect(Number.isFinite(a.pos.x + a.pos.z + a.facing)).toBe(true); if (a.doing !== 'sit' && Math.hypot(a.pos.x + 170.4, (a.pos.z - 131) / 2) > 5.4 && into(a.pos, .15)) wrong.add(`${a.pos.x.toFixed(1)}, ${a.pos.z.toFixed(1)}`); }
  }
  expect([...wrong]).toEqual([]); expect(s.whistles).toBe(3); expect(least).toBeGreaterThanOrEqual(12); expect(up).toBeGreaterThan(2.2); expect(s.now().filter((a) => a.doing === 'sit').length).toBeGreaterThanOrEqual(13);
});
it('carries the ladle over everybody\'s head and never through a wall', () => {
  for (let t = 0; t < ROUND; t += .25) { const { z, full } = crane(t); expect(full).toBeGreaterThan(0); expect(into({ x: CRANE.x, y: CRANE.rim - 1.9, z }, .95, walls.filter((b) => Math.abs(b.x - CRANE.x) > .4 || b.hx > .5))).toBeUndefined(); }
  expect(tall(false)).toBeNull(); expect(Object.keys(tall(true)!.shapes)).toHaveLength(1);
});

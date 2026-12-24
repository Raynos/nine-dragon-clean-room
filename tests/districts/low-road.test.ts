// The low road's western half (src/districts/low-road): the lantern makers stand in nobody's way, nobody stands or walks in something solid, and it costs what it may.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { MAKERS, solids } from '../../src/districts/low-road/makers';
import { people } from '../../src/districts/low-road/people';
import { shapes } from '../../src/districts/low-road/shapes';
import { CAMP, WAY, Y } from '../../src/districts/low-road/where';

/** the solid thing somebody at a place, `r` thick, stands in */
const into = (p: Vec, r: number, list: readonly Solid[]): Solid | undefined => list.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .35 && b.y - b.hy < p.y + 1.7; });
const along = (line: readonly Vec[], r: number): string[] => line.slice(1).flatMap((b, i) => Array.from({ length: 41 }, (_, k): Vec => { const a = line[i]!, t = k / 40; return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }; }).filter((p) => into(p, r, solids())).map((p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));

it('keeps the way free for him, and the wick men\'s place free for a fight', () => {
  expect(along(WAY.map(([x, z]) => ({ x, y: Y, z })), .9)).toEqual([]);
  expect(solids().filter((b) => Math.hypot(b.x - CAMP.x, b.z - CAMP.z) < 6)).toEqual([]);
});
it('puts nobody into what the makers have there', () => {
  expect(people.stands.filter((p) => p.seat === undefined && into(p.at, .2, solids())).map((p) => p.id)).toEqual([]);
  for (const r of people.rounds) expect(along(r.along, .3), r.id).toEqual([]); for (const c of people.crowd!.places) expect(along(c.along, .3)).toEqual([]);
});
it('hangs every lantern over his head', () => { for (const q of MAKERS) if (q.what === 'row') expect(q.up! - q.wide! * .05).toBeGreaterThan(3.6); });
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids: hard } = made; expect(() => structuredClone({ lamps, solids: hard })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0); console.log('triangles', n, 'lamps', lamps!.length); expect(n).toBeLessThan(400_000);
}, 60_000);

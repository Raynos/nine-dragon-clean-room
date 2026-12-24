// The wheel makers' street (D23), while it waits: the street kit takes its plan, and its shapes can be made.
import { expect, test } from 'vitest';
import { QUARTER } from '../../src/districts/wheel-makers/plan';
import { ground, shapes, stood } from '../../src/districts/wheel-makers/shapes';
import { card } from '../../src/districts/wheel-makers/card';
import { people } from '../../src/districts/wheel-makers/people';
import { zone } from '../../src/districts/wheel-makers/zone';
import type { Vec } from '../../src/core/hook';
import { faults } from '../../src/look/street/plan';

test('the street kit takes the plan as it is', () => { expect(faults(QUARTER.plan)).toEqual([]); });
test('it is made, and what stands in it stops him', async () => { expect(ground().length).toBeGreaterThan(5); expect(stood().length).toBeGreaterThan(20); expect(Object.keys(await shapes({} as never)).length).toBeGreaterThan(0); }, 60_000);

test('it draws no more than a street may', async () => {
  const { look, lamps } = await shapes({ phone: false } as never) as unknown as { look: Record<string, unknown> & { shapes: Record<string, { triangles?: number }> }; lamps: unknown[] };
  const all = [...Object.values(look.shapes), ...['green', 'cloth', 'awnings', 'goods', 'wet'].map((k) => look[k] as { triangles?: number } | undefined)], n = all.reduce((sum, q) => sum + (q?.triangles ?? 0), 0);
  console.log('wheel-makers', n, 'triangles', lamps.length, 'lamps'); expect(n).toBeGreaterThan(10_000); expect(n).toBeLessThan(400_000); expect(lamps.length).toBeLessThan(180);
}, 60_000);

test('nobody stands or walks in something solid, his enemies keep to the count house, and what is hidden can be reached', () => {
  const walls = ground().filter((s) => s.tone !== 'floor'), into = (p: Vec, r: number) => walls.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.6; });
  expect(people.stands.filter((p) => into(p.at, .2)).map((p) => p.id)).toEqual([]); for (const [name, { at }] of Object.entries(card.spots)) expect(into(at, .25), name).toBeUndefined();
  for (const r of people.rounds) for (const [i, b] of r.along.slice(1).entries()) for (let k = 0; k <= 20; k++) { const a = r.along[i]!, t = k / 20; expect(into({ x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }, .25), `${r.id} ${i} ${k}`).toBeUndefined(); }
  for (const c of zone.camps) for (const f of c.bands.flat()) { expect(f.own, c.id).toBeDefined(); expect(into(f.at, .4), `${c.id} ${f.own?.name}`).toBeUndefined(); expect(f.at.x > c.box!.min.x && f.at.x < c.box!.max.x && f.at.z > c.box!.min.z && f.at.z < c.box!.max.z).toBe(true); }
});

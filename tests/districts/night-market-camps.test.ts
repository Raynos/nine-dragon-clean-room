// The market's three gangs: none for whoever is new, all three after the mission in states.json; each contract asks for exactly the men of its gang, and nobody of them, nor of those who come
// afterwards, stands in what stands there.
import { afterAll, expect, test } from 'vitest';
import { LIES } from '../../src/kit/wreck-hall';
import { settle } from '../../src/zone/city/district';
import { BAR, CAMPS, come, JOBS, people } from '../../src/districts/night-market/camps';
import { solids } from '../../src/districts/night-market/camps-look';
import states from '../../src/districts/night-market/states.json';
import { zoneNow } from '../../src/districts/night-market/zone';

afterAll(() => { settle(() => false); });
test('nobody new meets a gang where he begins', () => {
  settle(() => false); expect(come()).toBe(false); expect(zoneNow().camps).toEqual([]); const errands = zoneNow().jobs.length;
  settle((m) => m === states.gangs); expect(zoneNow().camps).toHaveLength(3); expect(zoneNow().jobs).toHaveLength(errands + 3);
});
test('a contract asks for as many as its gang has', () => {
  for (const c of CAMPS) { const j = JOBS.find((q) => q.counts({ den: c.id } as never))!; for (const b of c.bands) expect(b).toHaveLength(j.of); }
});
test('everybody has room to stand', () => {
  const things = [...solids().map((q) => ({ x: q.x + LIES.x, z: q.z + LIES.z, hx: q.hx, hz: q.hz })), { x: BAR.x, z: (BAR.z0 + BAR.z1) / 2, hx: .06, hz: (BAR.z1 - BAR.z0) / 2 }, /* the columns */ ...[[-19, 114], [21, 134]].map(([x, z]) => ({ x: x!, z: z!, hx: .8, hz: .8 }))], bad: string[] = [];
  for (const { at } of [...CAMPS.flatMap((c) => c.bands.flat()), ...people.stands]) for (const q of things) if (Math.abs(at.x - q.x) < q.hx + .3 && Math.abs(at.z - q.z) < q.hz + .3) bad.push(`${at.x}, ${at.z} in what stands at ${q.x.toFixed(2)}, ${q.z.toFixed(2)}`);
  for (const { box: { min, max }, bands } of CAMPS) for (const { at } of bands.flat()) if (at.x < min.x || at.x > max.x || at.z < min.z || at.z > max.z) bad.push(`${at.x}, ${at.z} is out of his camp`);
  expect(bad).toEqual([]);
});

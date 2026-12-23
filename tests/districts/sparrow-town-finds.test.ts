// What there is to find in Sparrow Town's first street lies where he can get at it.
import { expect, test } from 'vitest';
import { solidsOf } from '../../src/districts/sparrow-town/shapes';
import { FLOOR } from '../../src/districts/sparrow-town/where';
import { zone } from '../../src/districts/sparrow-town/zone';

test('a viewpoint and six finds, each on free ground that he can step up to, and none beside another', () => {
  const { views, hidden } = zone.finds!, all = [...views, ...hidden].map((f) => ({ id: f.id, at: f.on!.at })); expect([views.length, hidden.length]).toEqual([1, 6]);
  const free = (x: number, z: number, r: number): boolean => !solidsOf().some((b) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw), u = Math.abs(dx * c - dz * s), v = Math.abs(dx * s + dz * c); return b.y - b.hy < FLOOR + 1.6 && b.y + b.hy > FLOOR + .3 && u < b.hx + r && v < b.hz + r; });
  for (const { id, at } of all) {
    expect(free(at.x, at.z, .12), id + ' lies in something solid').toBe(true);
    const near = Array.from({ length: 24 }, (_, i) => i * Math.PI / 12).filter((a) => free(at.x + Math.sin(a) * .9, at.z + Math.cos(a) * .9, .32)); expect(near.length, id + ': nowhere to stand beside it').toBeGreaterThan(2);
    for (const o of all) if (o.id !== id) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z), id + ' and ' + o.id).toBeGreaterThan(3.5);
  }
});

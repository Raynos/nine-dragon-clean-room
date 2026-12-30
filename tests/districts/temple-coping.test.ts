import { expect, test } from 'vitest';
import { shapes } from '../../src/districts/temple-street/shapes';
import { AT, LEDGE, OVER, edge, toCity } from '../../src/districts/temple-street/where';
import { rig } from '../bot';

test('the gorge coping bears weight up to its bevel, then gives way to open air', async () => {
  const { ground } = shapes({ phone: false });
  const place = await rig(ground!.solids.map(b => ({ ...b, x: b.x+AT.x, y: b.y+AT.y, z: b.z+AT.z })));
  try {
    for (let s: number = LEDGE[0]+.04; s < 54; s += .179) {
      // The slab to Lady Sung's terrace crosses this line at the north opening.
      if (s > OVER.north-.5 && s < OVER.south+.5) continue;
      const down = (q: number) => {
        const { x, y, z } = toCity(edge(s) + q, .092, s);
        return place.phys.cast(x, y, z, 0, -1, 0, .42);
      };
      for (const q of [.024, .226]) {
        const hit = down(q);
        expect(hit?.t, 'stone just in from the drip at ' + s).toBeCloseTo(.081, 3);
        expect(hit!.ny).toBeGreaterThan(.999);
      }
      const out = down(.38);
      expect(out?.t, 'air outside the stone at ' + s + ' ' + JSON.stringify(out?.collider.translation())).toBeUndefined();
    }
  } finally { place.phys.world.free(); }
});

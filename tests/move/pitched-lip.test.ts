import { expect, it } from 'vitest';
import { panelStop } from '../../src/districts/dragon-gate/eaves';
import { findLip } from '../../src/move/feel-walls';
import { box, floor, yard } from './hands';

const slant = (run = 1.2) => panelStop({
  at: [0, 2.49 + run * .175, -4 - run * .5], yaw: 0,
  wide: 3, run, drop: run * .35, depth: .09, floor: 'wood',
});

it('allows the step up the pitch behind the fingers, only on the same slope with room overhead', async () => {
  for (const [where, pieces] of [
    ['open', [slant()]],
    ['beam', [slant(), box(0, 4.15, -4.78, .4, .1, .45)]],
    ['higher shelf', [slant(.27), box(0, 2.67, -4.79, 2, .03, .51)]],
  ] as const) {
    const { phys } = await yard([floor(0), ...pieces]);
    try {
      const lip = findLip(phys, { x: 0, y: 1, z: -3.63 }, 0, -1, .45, 2.2, .55);
      expect(lip?.z, where).toBeCloseTo(-4, 1);
      if (where !== 'open') {
        expect(lip!.stand, where).toBeNull();
        continue;
      }
      expect(lip!.stand?.y).toBeGreaterThan(lip!.y + .11);
      const { x, y, z } = lip!.stand!;
      const below = phys.cast(x, y + .2, z, 0, -1, 0, .4);
      expect(below!.collider.handle).toBe(lip!.collider.handle);
      expect(below!.t).toBeCloseTo(.22, 1);
    } finally { phys.world.free(); }
  }
});

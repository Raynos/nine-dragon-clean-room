import { expect, it } from 'vitest';
import { shapes } from '../../src/districts/dragon-gate/shapes';
import { findLip, fits, OFF_WALL } from '../../src/move/feel-walls';
import { yard } from '../move/hands';

// On the west tailor's door the lip used to be the floor above. The roof
// went straight through his chest while he hung from that one.
it.each([false, true])('grips the tile nose over the tailor without closing his door, phone %s', async phone => {
  const { ground } = shapes({ phone });
  const { phys } = await yard(ground.solids);
  const z = 117.06;
  const lip = findLip(phys, { x: -17.75, y: 251.2, z }, -1, 0, .45, 2.2, .55);
  expect(lip).toBeTruthy();
  expect(Math.abs(lip!.x + 18.21)).toBeLessThan(.04);
  expect(Math.abs(lip!.y - 253.01)).toBeLessThan(.05);
  expect(lip!.nx).toBeGreaterThan(.96);
  expect(fits(phys, lip!.x + OFF_WALL, lip!.y - 1.92, z)).toBe(true);
  for (let x = -17; x >= -18.8; x -= .1) expect(fits(phys, x, 250.09, z)).toBe(true);
});

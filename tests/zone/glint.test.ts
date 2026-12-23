// The glint over a find: as it was at hand, no star over the street from afar.
import { expect, it } from 'vitest';
import { glintAt } from '../../src/zone/open/explore';

it('is a metre wide up to forty metres off, fades from there, and is gone at sixty', () => {
  for (const d of [3, 14, 25, 40]) expect(glintAt(d), `${d} m`).toEqual({ wide: 1, light: 1 });
  expect(glintAt(50).wide).toBeCloseTo(1.25); expect(glintAt(50).light).toBeCloseTo(0.5); expect(glintAt(60)).toEqual({ wide: 0, light: 0 });
});

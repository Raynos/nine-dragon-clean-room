import { expect, test } from 'vitest';
import { PLAN } from '../../src/districts/dragon-gate/plan';
import { streetShapes } from '../../src/look/street/look';
import { pools } from '../../src/look/street/pools';

test('every open shop of the square throws its light out: as many lamps as before, the shops\' own ones 2.3 m before their wall', () => {
  const { lamps } = streetShapes(PLAN, () => {}), out = pools(PLAN, lamps), shops = lamps.filter((l) => l.kind === 'room' && l.power === 32);
  expect(out.length).toBe(lamps.length); expect(shops.length).toBeGreaterThan(12); expect(out.filter((l) => l.power === 62).length).toBe(shops.length);
  for (const [i, l] of lamps.entries()) { const o = out[i]!; if (o.power !== 62) { expect(o).toBe(l); continue; } expect(Math.hypot(o.at[0] - l.at[0], o.at[2] - l.at[2])).toBeCloseTo(1.15); }
}, 30_000);

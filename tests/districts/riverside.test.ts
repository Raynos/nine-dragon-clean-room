// The west quay: the river's round, and that what comes and goes with it is ground he can walk on.
import { expect, it } from 'vitest';
import { BAR, STEPS, lies, solids } from '../../src/districts/riverside/bar';
import { HIGH, LOW, SHUTS, OPENS, level, warns } from '../../src/districts/riverside/tide';
import { STREET, by } from '../../src/districts/riverside/where';

it('rises and falls twice a day, never over the quay, and says so before', () => {
  expect(level(3)).toBeCloseTo(LOW); expect(level(9)).toBeCloseTo(HIGH); expect(level(15)).toBeCloseTo(LOW); expect(level(21)).toBeCloseTo(HIGH); expect(HIGH).toBeLessThan(STREET);
  for (const h of OPENS) expect(warns((h + 23.9) % 24)).toBe('up'); for (const h of SHUTS) expect(warns((h + 23.9) % 24)).toBe('down'); expect(warns(3)).toBeNull();
  for (let h = 0; h < 24; h += 0.05) expect(Math.abs(level(h + 0.05) - level(h))).toBeLessThan(0.15);
});
it('the bar is dry at low water and under it at high, and the steps go down to it without a jump', () => {
  for (let z = BAR.from + 6; z < BAR.to - 6; z += 1) for (const out of [2, 4, 6]) { expect(lies(z, out)).toBeGreaterThan(LOW); expect(lies(z, out)).toBeLessThan(HIGH - 0.4); }
  const on = solids(), top = (z: number, out: number): number => { const p = by(z, out); return Math.max(BAR.edge.y - 3, ...on.filter((b) => { const a = 2 * Math.atan2(b.rot!.y, b.rot!.w), x = p.x - b.x, q = p.z - b.z; return Math.abs(x * Math.cos(a) - q * Math.sin(a)) <= b.hx && Math.abs(x * Math.sin(a) + q * Math.cos(a)) <= b.hz; }).map((b) => b.y + b.hy)); };
  for (const { z } of STEPS) { let was = STREET; for (let out = 8.2; out > 2; out -= 0.1) { const y = top(z, out); expect(Math.abs(y - was), `${z}, ${out.toFixed(1)}`).toBeLessThan(0.3); was = y; } }
});

// Talk A of mission 19 on Red Door's terrace (src/one/m19/plan.ts): the way from the rail to Shing's gift is free of Kang's shut door, his table and the gift itself.
// The first gift stood behind the door, and who went there by keys stood before it for good.
import { expect, it } from 'vitest';
import { GIFT_STANDS, PLAN } from '../../src/one/m19/plan';
import { SHUT, STANDS } from '../../src/one/m7/set';

/** half his width, and some (m) */
const HALF = 0.45;
it('leads him from the rail round the door to the gift, and he can take the band from where the gift lets him stand', () => {
  const all = [...STANDS, SHUT, GIFT_STANDS], off = (x: number, z: number): number => Math.min(...all.map((b) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(z - b.z) - b.hz))));
  const { him, round, gift, near } = PLAN; let taken = false;
  for (const [a, b] of [[him, round], [round, gift]] as const) for (let k = 0; k <= 1 && !taken; k += 0.01) { const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; expect(off(x, z), `${x.toFixed(2)} ${z.toFixed(2)}`).toBeGreaterThan(HALF); taken = Math.hypot(x - gift.x, z - gift.z) < near; }
  expect(taken).toBe(true); const k = 0.5; expect(off(him.x + (-1.9 - him.x) * k, him.z + (20.4 - him.z) * k), 'and the first place lay behind the door').toBeLessThan(HALF);
});

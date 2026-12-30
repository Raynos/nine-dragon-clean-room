import { expect, it } from 'vitest';
import { helmetRain } from '../../src/foes/clips/helmet-rain';

it('reserves the zinc, the dry normal and the name tape while rain beads on the helmet', () => {
  const half = 512 * 128 * 4;
  const normal = new Uint8ClampedArray(half * 2).fill(73);
  helmetRain(normal);
  expect(normal.subarray(0, half).every(v => v === 73)).toBe(true);
  let drops = 0, overTape = 0, highs = 0, lows = 0, scratched = false;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 512; x++) {
    const p = half + (y * 512 + x) * 4;
    if (normal[p] !== 73 || normal[p + 1] !== 73) scratched = true;
    const u = normal[p + 2] - 128, v = normal[p + 3] - 128;
    if (u || v) {
      drops++;
      if (Math.abs(x - 259) <= 20 && Math.abs(y - 43) <= 12) overTape++;
      if (v > 65) highs++;
      if (v < -65) lows++;
    }
  }
  expect(overTape).toBe(0);
  expect(scratched).toBe(false);
  expect(drops).toBeGreaterThan(3900);
  expect(drops).toBeLessThan(8900);
  expect(Math.min(lows, highs)).toBeGreaterThan(480);
});

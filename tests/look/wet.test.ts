import { describe, expect, it } from 'vitest';
import { bakeNoise } from '../../src/look/noise';

/** the sum of src/look/near/wet.ts `water`, reckoned here on the noise it reads */
const holds = (much: number): number => {
  const { data, width, height } = bakeNoise().image as { data: Uint8Array; width: number; height: number }, ch = data.length / width / height, at = (x: number, y: number): number => data[((Math.floor(y * height) % height) * width + (Math.floor(x * width) % width)) * ch]! / 255;
  let some = 0, n = 0; for (let x = 0; x < 200; x += 1.3) for (let y = 0; y < 200; y += 1.7, n++) if (much * .62 + at(x * .071, y * .071) * .75 + at(x * .61, y * .61) * .12 - .65 * .34 - .68 > .1) some++; return some / n;
};
describe('wet ground', () => {
  it('has puddles without rain, on about a quarter of it, and never lies all under water', () => { expect(holds(.62)).toBeGreaterThan(.12); expect(holds(.62)).toBeLessThan(.4); expect(holds(.15)).toBeLessThan(.02); });
});

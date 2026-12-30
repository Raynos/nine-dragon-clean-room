import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { KIOSKS } from '../../src/districts/dragon-gate/plan';

// Before this pass all ten lamps reached straight through the stalls.
// Probe the image by the actual places where the tables and their poles stand.
it('shades the paving beneath the stalls, right out to the feet, and leaves the aisle open', () => {
  const path = 'src/districts/dragon-gate/shade.bin';
  const data = existsSync(path) ? gunzipSync(readFileSync(path)) : null;
  const blocked = (x: number, z: number, channel = 0) => {
    const i = Math.floor((x + 21) * 32) + 44 * 32 * Math.floor((z - 82) * 32);
    return data ? data[i * 2 + channel]! / 255 : 0;
  };
  for (const [x, z] of KIOSKS) {
    expect(blocked(x, z), `under the lamp at ${x}, ${z}`).toBeGreaterThan(.6);
    expect(blocked(x, z, 1)).toBeGreaterThan(.8);
  }
  // The lamp suspended over the counter casts beyond the apron.
  expect(blocked(-13.92, 113.57, 1)).toBeGreaterThan(.78);
  expect(blocked(-13, 113.57, 1)).toBeLessThan(.1);
  // The paving extends beyond the map on three sides.
  for (const [x, z] of [[-21, 120], [22.99, 102], [0, 145.99]] as const) {
    expect([blocked(x, z), blocked(x, z, 1)]).toEqual([0, 0]);
  }
  expect(blocked(-13.34,113)).toBeGreaterThan(.84);
  expect(blocked(-13.18,113)).toBeLessThan(blocked(-13.34,113));
  expect(blocked(-14.35,113.35)).toBeGreaterThan(.65);
  expect(blocked(-11.4,113)).toBeLessThan(.09);
  expect(blocked(-11.4,108)).toBeLessThan(.09);
  expect(data?.length).toBe(44 * 32 * 64 * 32 * 2);
});

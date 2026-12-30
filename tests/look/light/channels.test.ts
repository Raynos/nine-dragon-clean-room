import { RedFormat, LinearMipmapLinearFilter } from 'three/webgpu';
import { expect, it } from 'vitest';
import { channels, SPAN, TILE } from '../../../src/look/light/channels';

it('gives every storm a connected return stroke, fine branches and room for the scattered light', () => {
  const map = channels(), { width, height } = map.image, data = map.image.data!;
  expect([width, height]).toEqual([2 * TILE, 2 * TILE]);
  expect([map.format, map.generateMipmaps, map.minFilter]).toEqual([RedFormat, true, LinearMipmapLinearFilter]);
  expect(data.byteLength).toBeLessThanOrEqual(1024 * 1024);
  const prints = [];
  for (let k = 0; k < 4; k++) {
    let dim = 0, hot = 0, min = TILE, max = 0;
    const at = (k % 2) * TILE + (k >> 1) * width * TILE;
    for (let y = 0; y < TILE; y++) {
      let brightest = 0;
      for (let x = 0; x < TILE; x++) {
        const v = data[at + y * width + x];
        if (v === 0) continue;
        min = Math.min(min, x); max = Math.max(max, x);
        brightest = Math.max(brightest, v);
        if (v > 150) hot++;
        else if (v > 12) dim++;
      }
      // Clear gutters prevent filtering a second channel into the first.
      if (y < 8 || y >= TILE - 8) expect(brightest).toBe(0);
      const metres = y * SPAN / TILE;
      if (metres > 130 && metres < 1060) expect(brightest).toBeGreaterThan(148);
    }
    expect(min).toBeGreaterThan(8); expect(max).toBeLessThan(TILE - 8);
    expect(max - min).toBeGreaterThan(.34 * TILE);
    expect(dim).toBeGreaterThan(hot);
    expect(hot).toBeGreaterThan(.7 * TILE);
    prints.push(dim);
  }
  expect(new Set(prints).size).toBe(4);
  map.dispose();
});

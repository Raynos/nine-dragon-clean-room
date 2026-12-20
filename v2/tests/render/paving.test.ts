import { describe, expect, it } from 'vitest';
import { footprints, type Footprints } from '../../src/look/footprints';
import type { PlacePart } from '../../src/look/place';
import { weathering } from '../../src/look/weathering';

const ground = 250;
const floor: PlacePart = { shade: 'floor', x: -81, y: ground - 0.3, z: 9, hx: 6, hy: 0.3, hz: 5 };
const wall: PlacePart = { shade: 'wall', x: -83, y: ground + 2, z: 9, hx: 0.15, hy: 2, hz: 2 };
const bake = (...parts: PlacePart[]) => footprints([{ parts: [floor, ...parts] }], ground)!;
function at({ origin, scale, map }: Footprints, x: number, z: number): number {
  const { data, width, height } = map.image;
  return data![Math.floor((z - origin.y) * scale.y * height) * width + Math.floor((x - origin.x) * scale.x * width)];
}

describe('paving contact shadows', () => {
  it('follows the foot of the wall and decays across the apron', () => {
    const f = bake(wall);
    const near = at(f, -82.82, 9), mid = at(f, -82.55, 9);
    expect(near).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(0);
    expect(at(f, -82, 9)).toEqual(0);
    expect(at(f, -83, 12)).toEqual(0);
    expect(bake(wall, wall).map.image.data).toEqual(f.map.image.data);
  });

  it('rounds the footprint of a column and ignores upper walks, people and proxy geometry', () => {
    const post = { ...wall, hx: 1, hz: 1, drum: true };
    const f = bake(post);
    expect(at(f, -82.08, 9)).toBeGreaterThan(at(f, -82.08, 9.92));
    const empty = bake({ ...wall, ghost: true }, { ...wall, shade: 'folk' }, { ...wall, y: wall.y + 3 },
      { ...wall, rot: { x: 0, y: 0.6, z: 0, w: 0.8 } }, { ...wall, y: ground - 5 });
    expect(empty.map.image.data!.some(Boolean)).toBe(false);
  });

  it('uses only the designated floor elevation and caps the longest side of the map', () => {
    expect(footprints([{ parts: [floor] }], ground + 3)).toBeUndefined();
    expect(footprints([{ parts: [wall] }], ground)).toBeUndefined();
    const large = bake({ ...floor, hx: 1000 });
    expect(large.map.image.width).toBeLessThanOrEqual(1792);
    expect(large.map.image.data!.byteLength).toBe(large.map.image.width * large.map.image.height);
  });
});

it('shares a single mipmapped bake of mineral flecks, runoff, cracks and relief', () => {
  const texture = weathering();
  expect(weathering()).toBe(texture);
  expect(texture.generateMipmaps).toBe(true);
  const { width, height } = texture.image, data = texture.image.data!;
  expect(width).toBe(height);
  expect(data.byteLength).toBeLessThanOrEqual(1024 * 1024);
  for (let channel = 0; channel < 4; channel++) {
    let min = 255, max = 0;
    for (let i = channel; i < data.length; i += 4) {
      min = Math.min(min, data[i]);
      max = Math.max(max, data[i]);
    }
    expect(max - min).toBeGreaterThan(100);
  }
});

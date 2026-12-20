import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { citySky } from '../../src/look/street-day';

// A low awning over half a street, with a single opening to its right.
// Keep the direct sun colour black to measure just the redirected skylight.
function underAwning(blocked: boolean, k: number) {
  const nx = 11, ny = 4, nz = 9, n = nx * ny * nz;
  const solid = new Uint8Array(8 * n), sky = new Float32Array(n);
  const acc = new Float32Array(n * 3), direction = new Float32Array(n * 4);
  const at = (x: number, y: number, z: number) => (z * 2 * ny + y) * 2 * nx + x;
  for (let z = 0; z < 2 * nz; z++) {
    for (let x = 0; x <= 11; x++) solid[at(x, 4, z)] = 1;
    if (blocked) solid[at(10, 3, z)] = 1;
  }
  citySky({ nx, ny, nz }, solid, sky, { dir: new Vector3(0, 1, 0), color: [0, 0, 0], k }, acc, direction);
  const i = (4 * ny + 1) * nx + 4;
  return { open: sky[i], red: acc[3 * i], blue: acc[3 * i + 2], court: acc[3 * (i + 3) + 2] };
}

it('allows cool daylight into a covered bay only through an unblocked side', () => {
  const day = underAwning(false, 1);
  expect(day.open).toBe(0);
  expect(day.blue).toBeGreaterThan(day.red);
  expect(day.red).toBeGreaterThan(0);
  expect(day.court).toBe(0);
  expect(underAwning(true, 1).blue).toBe(0);
  expect(underAwning(false, 0).blue).toBe(0);
});

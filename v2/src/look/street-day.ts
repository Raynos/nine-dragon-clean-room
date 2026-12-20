// Sky and first bounce for a whole stack. Work from the roofs down in each
// direction, remembering the visibility from the next cell along the ray.
// A sweep costs the same in an empty station hall as in a crowded alley.
import type { Vector3 } from 'three/webgpu';

interface Sun { dir: Vector3; color: [number, number, number]; k: number }
interface Volume { nx: number; ny: number; nz: number }

// In half-cell steps per vertical cell. The diagonal and axial sets are
// weighted so each ring contributes the same over all azimuths.
const RING = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function citySky(grid: Volume, solid: Uint8Array, sky: Float32Array, sun: Sun, acc: Float32Array, dir: Float32Array): void {
  const { nx, ny, nz } = grid, ox = nx * 2, oy = ny * 2, oz = nz * 2;
  const layer = nx * ny, row = ox * oy;
  const seen = new Uint8Array(solid.length);
  const ax = sun.dir.x / Math.max(sun.dir.y, 0.15), az = sun.dir.z / Math.max(sun.dir.y, 0.15);
  // The first opaque half-cell behind each ray gets direct sun. Keep that
  // value for the surfaces that send it back into the street.
  for (let y = oy - 1; y >= 0; y--) {
    const dx = Math.round((y + 1) * ax) - Math.round(y * ax), dz = Math.round((y + 1) * az) - Math.round(y * az);
    const step = ox + dx + dz * row;
    for (let z = 0; z < oz; z++) {
      const border = y === oy - 1 || z + dz < 0 || z + dz >= oz;
      let v = z * row + y * ox;
      for (let x = 0; x < ox; x++, v++) seen[v] = border || x + dx < 0 || x + dx >= ox ? 1 : solid[v + step] ? 0 : seen[v + step];
    }
  }
  sky.fill(0);
  // At the beginning of each pass the moving plane faces the sky.
  // 1 sees daylight directly, 2 sees a sunlit wall, 0 lies in shade.
  const previous = new Uint8Array(nx * nz), current = new Uint8Array(nx * nz);
  const sweep = (sx: number, sz: number, weight: number) => {
    let from = previous, into = current;
    from.fill(1);
    for (let y = ny - 1; y >= 0; y--) {
      const dx = Math.round(sx * (y + 1)) - Math.round(sx * y), dz = Math.round(sz * (y + 1)) - Math.round(sz * y);
      const across = dz * nx + dx, up = ox + dz * row + dx;
      for (let z = 0; z < nz; z++) {
        const edge = z + dz < 0 || z + dz >= nz;
        let v = z * layer + nx * y, p = z * nx;
        let h = (z * 2 + 1) * row + (2 * y + 1) * ox + 1;
        for (let x = 0; x < nx; x++, v++, p++, h += 2) {
          if (solid[h]) { into[p] = seen[h] * 2; sky[v] = -1; continue; }
          const open = y === ny - 1 || edge || x + dx < 0 || x + dx >= nx;
          const mid = h + up;
          const light = open ? 1 : solid[mid] ? seen[mid] * 2 : from[p + across];
          into[p] = light;
          if (light === 1) sky[v] += weight;
          if (light === 2) {
            const w = weight * sun.k * 3.1, c = v * 3, d = v * 4;
            acc[c] += w * sun.color[0]; acc[c + 1] += w * sun.color[1]; acc[c + 2] += w * sun.color[2];
            dir[d] += w * sx * 0.56; dir[d + 1] += w * 0.72; dir[d + 2] += w * sz * 0.56; dir[d + 3] += w;
          }
        }
      }
      const temp = from; from = into; into = temp;
    }
  };
  sweep(0, 0, 0.1);
  for (const [x, z] of RING) {
    sweep(x * 0.5, z * 0.5, 0.0625);
    sweep(x, z, 0.05);
  }
  // Floor bounce. A sunlit slab lights the first few metres above it, where
  // the lamps and interiors also contribute.
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    let warmth = 0;
    for (let y = 0; y < ny; y++) {
      const v = z * layer + y * nx + x, h = (2 * z + 1) * row + 2 * y * ox + 2 * x + 1;
      if (solid[h]) warmth = seen[h] * sun.k * 2.2;
      if (solid[h + ox]) { warmth = seen[h + ox] * sun.k * 2.2; continue; }
      if (warmth < 0.025) continue;
      const c = v * 3, d = v * 4;
      acc[c] += warmth * sun.color[0]; acc[c + 1] += warmth * sun.color[1]; acc[c + 2] += warmth * sun.color[2];
      dir[d + 1] -= warmth; dir[d + 3] += warmth;
      warmth *= 0.62;
    }
  }
}

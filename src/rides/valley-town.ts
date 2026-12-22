// The town on the valley's slopes (row K28): the city's model gives the great houses there and the rock between them; this fills the rock.
// Up every cliff climb houses one on the other, each a little back from the one below and none quite over it; on the terraces they stand in
// clumps with trees between, high up there are towers against the sky, and the bottom is full to the river's edge. Boxes for the tower kit,
// which dresses them (valley-bake.ts). Nothing one can walk on, and nothing near the line: the bake asks clear.ts.
import { Rng, vnoise } from '../core/rng';
import { FLOOR, FRONTS, HOMES, type P3, type Piece } from '../look/towers/clothe';
import type { Face, Ground } from './rail-wild';

/** `stands`: what is there already. `faces`: the two cliffs with the tunnels' mouths in them */
export function town(ground: Ground, stands: readonly Piece[], faces: readonly Face[]): Piece[] {
  const { step, n, x0, z0, heights: h } = ground, rng = new Rng('valley town'), r = (a: number, b: number): number => a + (b - a) * rng.next(), out: Piece[] = [], hue = (): P3 => FRONTS[Math.floor(rng.next() * FRONTS.length)];
  // (what stands already is found by cells of 16 m)
  const W = 16, cells = new Map<number, Piece[]>(); for (const b of stands) { if (Math.min(b.hx, b.hz) < 1.5 || b.hy < 2) continue; const e = Math.hypot(b.hx, b.hz); for (let i = Math.floor((b.x - e) / W); i <= Math.floor((b.x + e) / W); i++) for (let k = Math.floor((b.z - e) / W); k <= Math.floor((b.z + e) / W); k++) { const id = i * 4099 + k, l = cells.get(id); if (l) l.push(b); else cells.set(id, [b]); } }
  const taken = (x: number, y: number, z: number): boolean => !!cells.get(Math.floor(x / W) * 4099 + Math.floor(z / W))?.some((b) => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), dx = x - b.x, dz = z - b.z; return Math.abs(y - b.y) < b.hy && Math.abs(dx * c + dz * s) < b.hx + 1 && Math.abs(dz * c - dx * s) < b.hz + 1; });
  const put = (x: number, low: number, z: number, hx: number, floors: number, hz: number, yaw: number, dye = hue()): void => { const hy = floors * FLOOR / 2; if (!taken(x, low + hy, z)) out.push({ x, y: low + hy, z, hx, hy, hz, yaw, kind: HOMES, hue: dye }); };
  /** houses up a wall, from `low` to `high`: `at` gives the wall's place there, (nx, nz) is the way out of it */
  const climb = (at: (y: number) => readonly [number, number], nx: number, nz: number, low: number, high: number): void => {
    const yaw = Math.atan2(-nx, nz), end = high + r(-6, 13); let y = Math.floor(low / FLOOR) * FLOOR, dye = hue();
    while (y < end) {
      const floors = 2 + Math.floor(rng.next() * 5); if (rng.next() < 0.2) { y += FLOOR * floors; continue; }
      const [x, z] = at(Math.min(high, y + floors * FLOOR / 2)), hx = r(3.4, 7.2), hz = r(3, 5.4), off = hz * 0.55 + r(-0.8, 2.4), along = r(-2.8, 2.8); if (rng.next() < 0.4) dye = hue();
      put(x + nx * off - nz * along, y, z + nz * off + nx * along, hx, floors, hz, yaw + r(-0.07, 0.07), dye); y += FLOOR * floors;
    }
  };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1], low = Math.min(a, b, c, d), high = Math.max(a, b, c, d), x = x0 + (i + 0.5) * step, z = z0 + (j + 0.5) * step;
    if (high < -20) continue;
    if (high - low > 14) {
      if (rng.next() < 0.24) continue; const gx = -(b + d - a - c) / 2, gz = -(c + d - a - b) / 2, l = Math.hypot(gx, gz) || 1, nx = gx / l, nz = gz / l;
      climb((y) => { const k = (0.5 - (y - low) / (high - low)) * step; return [x + nx * k, z + nz * k]; }, nx, nz, Math.max(low, 0), high);
    } else {
      const y = (a + b + c + d) / 4, bottom = y < 20, clump = vnoise(x * 0.03 + 11, z * 0.03 + 4); if (rng.next() > (bottom ? 0.6 : clump > 0.42 ? 0.72 : 0.22)) continue;
      const tall = y > 250 && rng.next() < 0.3, floors = tall ? 7 + Math.floor(rng.next() * 15) : bottom ? 2 + Math.floor(rng.next() * 9) : 2 + Math.floor(rng.next() * rng.next() * 8), yaw = (vnoise(x * 0.012, z * 0.012 + 40) - 0.5) * 2.6 + r(-0.1, 0.1), X = x + r(-2, 2), Z = z + r(-2, 2), hx = r(3, 5.6), hz = r(3, 5), dye = hue(), foot = Math.floor(low / FLOOR) * FLOOR;
      put(X, foot, Z, hx, floors, hz, yaw, dye); if (floors > 4 && rng.next() < 0.6) put(X + r(-1.5, 1.5), foot + floors * FLOOR, Z + r(-1.5, 1.5), hx * r(0.55, 0.85), 1 + Math.floor(rng.next() * 3), hz * r(0.55, 0.85), yaw, dye);
    }
  }
  // the cliffs over and beside the tunnels: the train comes straight at them
  for (const f of faces) for (const side of [1, -1]) for (let z = 13; z < 66; z += r(7, 11)) if (rng.next() < 0.82) climb((y) => { const [x] = f.at(side * z, y); return [x, side * z]; }, f.out, 0, 118 + r(0, 20), 288);
  return out;
}

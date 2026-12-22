// What one sees from the top of the wall, under the station: the valley with the city's real houses in it, a patch of streets without one light where the river goes
// under, and across the gap the New Tower, floor on floor of small warm windows.
import { hash2 } from '../../core/rng';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import far from './far.json';
import houses from './houses.json';

/** the platform lies so high in the wall's own metres, for the city beyond is measured from it */
export const UP = 46;
export const TOWER = { x: -75, z: 128, r: 13, foot: -70, floors: 46, high: 3.1 };
/** the streets without a light */
export const PATCH = { x: -38, z: 96, r: 40 };
const BLIND: Paint = { scan: 'plain', tint: [0.03, 0.04, 0.05], wet: 0.8 };
export function valley(): Shape {
  const s = new Shape(), pane = (k: number): Paint => ({ scan: 'plain', tint: k > 0.7 ? [1, 0.86, 0.62] : k > 0.25 ? [1, 0.7, 0.38] : [0.62, 0.86, 1], glow: 0.35 + 0.4 * k });
  // rock, decks and roofs
  for (const q of far.boxes) { const [x, y, z, a, u, c, yaw, n, r, g, b] = q; if (!n) s.at([x, y + UP, z], -yaw, () => s.box([-a / 2, -u / 2, -c / 2], [a / 2, u / 2, c / 2], { scan: 'concrete-dark', tint: [r * 1.6, g * 1.6, b * 1.6], grime: 0.8 }, { skip: 'y' })); }
  // the houses one sees from up here, with their windows: only on the sides that look this way, and none lit in the dark streets
  for (const q of houses.houses) {
    const [x, y, z, a, u, c, yaw, n, high, first, along, across, glow, seed, r, g, b] = q, dark = Math.hypot(x - PATCH.x, z - PATCH.z) < PATCH.r, turn = (-yaw * Math.PI) / 180, sin = Math.sin(turn), cos = Math.cos(turn), sees = (nx: number, nz: number): boolean => (cos * nx + sin * nz) * x + (cos * nz - sin * nx) * (z + 12) < 0;
    s.at([x, y + UP, z], -yaw, () => {
      s.box([-a / 2, -u / 2, -c / 2], [a / 2, u / 2, c / 2], { scan: 'concrete-stained', tint: [r * 1.6, g * 1.6, b * 1.6], grime: 0.8 }, { skip: 'y' });
      for (const [w, out, side, m] of [[a, c / 2, 0, along], [a, -c / 2, 1, along], [c, a / 2, 2, across], [c, -a / 2, 3, across]] as const) {
        if (side < 2 ? !sees(0, Math.sign(out)) : !sees(Math.sign(out), 0)) continue; const o = out + Math.sign(out) * 0.04, wide = w / m, half = Math.min(0.6, wide * 0.3), flip = side === 1 || side === 2 ? -1 : 1;
        for (let f = 0; f < n; f++) for (let k = 0; k < m; k++) {
          const y0 = -u / 2 + first + f * high + 0.9; if (y0 + 1.3 > u / 2) continue; const t = (k + 0.5) * wide - w / 2, h = hash2(seed + f * 13 + side, k), on = !dark && h < glow, at = (e: number, v: number): V3 => (side < 2 ? [t + e * flip * half, v, o] : [o, v, t + e * flip * half]);
          s.quad(at(-1, y0), at(1, y0), at(1, y0 + 1.3), at(-1, y0 + 1.3), on ? pane(h / glow) : BLIND);
        }
      }
    });
  }
  // the New Tower
  const { x, z, r, foot, floors, high } = TOWER, n = 32, at = (k: number, y: number, out: number): V3 => { const a = (k / n) * Math.PI * 2; return [x + Math.sin(a) * out, y + UP, z + Math.cos(a) * out]; }, top = foot + floors * high, WALL: Paint = { scan: 'concrete-plain', tint: [1.2, 1.16, 1.08], grime: 0.25 };
  for (let k = 0; k < n; k++) { s.quad(at(k, foot - 60, r), at(k + 1, foot - 60, r), at(k + 1, top, r), at(k, top, r), WALL); for (let f = 0; f < floors; f++) { if (hash2(k, f) < 0.16) continue; const y = foot + f * high; s.quad(at(k + 0.2, y + 0.9, r + 0.12), at(k + 0.8, y + 0.9, r + 0.12), at(k + 0.8, y + 2.3, r + 0.12), at(k + 0.2, y + 2.3, r + 0.12), pane(0.3 + 0.35 * hash2(f, k))); } }
  for (const y of [foot + 15 * high, foot + 30 * high, top]) for (let k = 0; k < n; k++) { s.quad(at(k, y - 0.5, r + 0.6), at(k + 1, y - 0.5, r + 0.6), at(k + 1, y + 0.4, r + 0.6), at(k, y + 0.4, r + 0.6), WALL); s.quad(at(k, y + 0.4, r + 0.6), at(k + 1, y + 0.4, r + 0.6), at(k + 1, y + 0.4, y === top ? 0.1 : r), at(k, y + 0.4, y === top ? 0.1 : r), WALL); }
  return s;
}

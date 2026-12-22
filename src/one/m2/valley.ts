// What one sees from the top of the wall, under the station: the valley with the city's real houses in it, a patch of streets without one light where the river goes
// under, and across the gap the New Tower, floor on floor of small warm windows.
import { hash2 } from '../../core/rng';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import far from './far.json';

/** the platform lies so high in the wall's own metres, for the city beyond is measured from it */
const UP = 46;
export const TOWER = { x: 26, z: 118, r: 13, foot: -70, floors: 46, high: 3.1 };
/** the streets without a light */
export const PATCH = { x: -38, z: 96, r: 40 };
export function valley(): Shape {
  const s = new Shape(), pane = (k: number): Paint => ({ scan: 'plain', tint: k > 0.7 ? [1, 0.86, 0.62] : k > 0.25 ? [1, 0.7, 0.38] : [0.62, 0.86, 1], glow: 0.35 + 0.4 * k });
  far.boxes.forEach((q, i) => {
    const [x, y, z, a, u, c, yaw, n, r, g, b] = q as [number, number, number, number, number, number, number, number, number, number, number], dark = Math.hypot(x - PATCH.x, z - PATCH.z) < PATCH.r;
    s.at([x, y + UP, z], -yaw, () => {
      s.box([-a / 2, -u / 2, -c / 2], [a / 2, u / 2, c / 2], { scan: n ? 'concrete-stained' : 'concrete-dark', tint: [r * 1.6, g * 1.6, b * 1.6], grime: 0.8 }, { skip: 'y' }); if (!n || dark) return;
      const high = u / n; for (const [w, out, side] of [[a, c / 2, 0], [a, -c / 2, 1], [c, a / 2, 2], [c, -a / 2, 3]] as const) for (let f = 0; f < n; f++) for (let k = 0.9; k < w - 0.9; k += 2.3) {
        const h = hash2(i * 97 + f * 13 + side, Math.round(k * 10)); if (h > 0.24) continue; const v = h / 0.24, t = k - w / 2, y0 = -u / 2 + f * high + 0.9, p = (d: number, e: number): V3 => (side < 2 ? [d, e, out + Math.sign(out) * 0.04] : [out + Math.sign(out) * 0.04, e, d]), flip = side === 1 || side === 2;
        const [l, m] = flip ? [t + 1, t] : [t, t + 1]; s.quad(p(l, y0), p(m, y0), p(m, y0 + 1.3), p(l, y0 + 1.3), pane(v));
      }
    });
  });
  // the New Tower
  const { x, z, r, foot, floors, high } = TOWER, n = 32, at = (k: number, y: number, out: number): V3 => { const a = (k / n) * Math.PI * 2; return [x + Math.sin(a) * out, y + UP, z + Math.cos(a) * out]; }, top = foot + floors * high, WALL: Paint = { scan: 'concrete-plain', tint: [1.2, 1.16, 1.08], grime: 0.25 };
  for (let k = 0; k < n; k++) { s.quad(at(k, foot - 60, r), at(k + 1, foot - 60, r), at(k + 1, top, r), at(k, top, r), WALL); for (let f = 0; f < floors; f++) { if (hash2(k, f) < 0.16) continue; const y = foot + f * high; s.quad(at(k + 0.2, y + 0.9, r + 0.12), at(k + 0.8, y + 0.9, r + 0.12), at(k + 0.8, y + 2.3, r + 0.12), at(k + 0.2, y + 2.3, r + 0.12), pane(0.3 + 0.35 * hash2(f, k))); } }
  for (const y of [foot + 15 * high, foot + 30 * high, top]) for (let k = 0; k < n; k++) { s.quad(at(k, y - 0.5, r + 0.6), at(k + 1, y - 0.5, r + 0.6), at(k + 1, y + 0.4, r + 0.6), at(k, y + 0.4, r + 0.6), WALL); s.quad(at(k, y + 0.4, r + 0.6), at(k + 1, y + 0.4, r + 0.6), at(k + 1, y + 0.4, y === top ? 0.1 : r), at(k, y + 0.4, y === top ? 0.1 : r), WALL); }
  return s;
}

// Only for tools/look/bake-valley.mjs and its test: what one sees from the top of the wall (valley.ts), dressed with the tower kit. No page loads this.
// Three lists, for each has lamps of its own: the city, the streets without one light, and the New Tower.
import { vnoise } from '../../core/rng';
import { dice } from '../../look/stand/street';
import { clothe, FLOOR, FRONTS, GLOW, HOMES, type P3, type Piece, PLAIN } from '../../look/towers/clothe';
import { pack } from '../../look/towers/mesh';
import { shaded } from '../../look/towers/shade';
import { joined } from '../../look/towers/shipped';
import far from './far.json';
import houses from './houses.json';
import { PATCH, TOWER, UP } from './valley';

/** where the lens leans over the two of them */
export const EYES: readonly P3[] = [[-2, 49, -12], [0, 49, -12], [2, 48, -12]];
/** the city between and behind what its model has there: it climbs away from him, and leaves the way to the New Tower open */
function more(): Piece[] {
  const r = dice(2202), out: Piece[] = [], [ex, ey, ez] = EYES[1], to = Math.atan2(TOWER.x - ex, TOWER.z - ez);
  for (const [near, step, low, high] of [[70, 13, -95, -30], [100, 14, -80, -8], [135, 15, -60, 14], [170, 17, -45, 34], [215, 20, -30, 62], [275, 26, -10, 88], [350, 34, 10, 120]] as const) for (let a = -1.25; a < 1.2; a += step / near * (0.85 + r() * 0.4)) {
    const d = near * (0.92 + r() * 0.18), x = ex + Math.sin(a) * d, z = ez + Math.cos(a) * d, wide = step * (0.62 + r() * 0.3), deep = step * (0.6 + r() * 0.25), hill = vnoise(a * 2.2 + 7, near * 0.013), open = Math.abs(a - to) < TOWER.r * 1.5 / 160 + wide / 2 / d && d < 175 ? -34 : Infinity;
    if (Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.r + step || z < 40) continue; const dark = Math.hypot(x - PATCH.x, z - PATCH.z) < PATCH.r; if (dark && r() < 0.4) continue;
    // two or three boxes on each other, none quite above the one below
    const top = Math.min(open, dark ? -30 : Infinity, low + (high - low) * hill * (0.55 + r() * 0.6)) + UP, floors = 5 + Math.floor(r() * 12), hue = FRONTS[Math.floor(r() * FRONTS.length)]; let y = Math.floor((top - floors * FLOOR) / FLOOR) * FLOOR, w = wide / 2, q = deep / 2;
    out.push({ x, y: y - 60, z, hx: w * 1.04, hy: 60, hz: q * 1.04, yaw: -a + (r() - 0.5) * 0.4, kind: HOMES, hue });
    for (let left = floors; left > 0;) { const n = Math.min(left, 3 + Math.floor(r() * 6)); out.push({ x: x + (r() - 0.5) * 2.5, y: y + n * FLOOR / 2, z: z + (r() - 0.5) * 2.5, hx: w, hy: n * FLOOR / 2, hz: q, yaw: -a + (r() - 0.5) * 0.3, kind: HOMES, hue: r() < 0.4 ? FRONTS[Math.floor(r() * FRONTS.length)] : hue }); y += n * FLOOR; left -= n; w *= 0.8 + r() * 0.2; q *= 0.8 + r() * 0.2; }
  }
  return out;
}
/** floor on floor of small warm windows, all of them new: a ring of flat fronts with a balcony on every third floor, terraces with lamps, and a crown of light */
function newTower(): Piece[] {
  const { x, z, r, foot, floors, high } = TOWER, n = 20, out: Piece[] = [], low = Math.floor((foot + UP) / FLOOR) * FLOOR, top = low + Math.round(floors * high / FLOOR) * FLOOR, WALL: P3 = [0.62, 0.58, 0.52], ring = (y: number, hy: number, at: number, thick: number, hue: P3, kind: Piece['kind'] = PLAIN): void => { for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * 2 * Math.PI; out.push({ x: x + Math.sin(a) * (at - thick), y, z: z + Math.cos(a) * (at - thick), hx: at * Math.tan(Math.PI / n), hy, hz: thick, yaw: -a, kind, hue }); } };
  ring((low - 60 + top) / 2, (top - low + 60) / 2, r, 1.2, WALL, HOMES); for (let y = low; y < top; y += FLOOR * 3) ring(y, 0.16, r + 0.7, 0.6, [0.5, 0.48, 0.45]);
  for (const y of [low + 15 * FLOOR, low + 30 * FLOOR, top]) { ring(y, 0.7, r + 2, 1.4, [0.56, 0.53, 0.48]); ring(y - 0.85, 0.08, r + 1.9, 0.12, [1, 0.62, 0.3], GLOW); }
  ring(top + 5, 5, r * 0.66, 1.2, WALL, HOMES); ring(top + 10.4, 0.5, r * 0.72, 1, [0.56, 0.53, 0.48]); ring(top + 9.7, 0.1, r * 0.725, 0.1, [1, 0.62, 0.3], GLOW); out.push({ x, y: top + 10, z, hx: r * 0.5, hy: 0.4, hz: r * 0.5, kind: PLAIN, hue: WALL }, { x, y: top + 19, z, hx: 0.2, hy: 9, hz: 0.2, kind: PLAIN, hue: [0.3, 0.3, 0.3] }, { x, y: top + 28, z, hx: 0.25, hy: 0.25, hz: 0.25, kind: GLOW, hue: [1, 0.1, 0.08] });
  return out;
}
export function bake() {
  const box = ([x, y, z, a, u, c, yaw]: readonly number[], hue: P3, kind: Piece['kind']): Piece => ({ x, y: y + UP, z, hx: a / 2, hy: u / 2, hz: c / 2, yaw: yaw * Math.PI / 180, kind, hue }), k = 1.5;
  // (the great round block before him is bare concrete in the model: people live in it. Nobody has a light there, it lies in the dark streets)
  const lived = (b: Piece): Piece => b.hy < 3.5 || Math.max(b.hx, b.hz) < 1.3 ? b : { ...b, kind: HOMES, hx: Math.max(b.hx, 1.65), hz: Math.max(b.hz, 1.65) };
  const own = [...far.boxes.filter((q) => !q[7]).map((q) => lived(box(q, [q[8] * k, q[9] * k, q[10] * k], PLAIN))), ...houses.houses.map((q) => box(q, [q[14] * k, q[15] * k, q[16] * k], HOMES)), ...more()];
  const all = shaded([...own, ...clothe(own, EYES, { near: 60, reach: 170, clear: 6, down: 230, up: 60, seed: 'from the wall' })], own, { sun: [0.3, 1, -0.4], dull: 0.3 }), dark = (b: Piece): boolean => Math.hypot(b.x - PATCH.x, b.z - PATCH.z) < PATCH.r + 3;
  return { ...joined({ town: pack(all.filter((b) => !dark(b)), EYES), dark: pack(all.filter(dark), EYES), tower: pack(newTower(), EYES) }), blocks: all };
}

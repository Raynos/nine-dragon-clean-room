// What hangs across the inside of the Drum, so that it is no round hole with a town about it: beams from wall to wall at several heights, none
// through the middle, with sheds, lines and lamps on them; and sails under ring 2 that catch the drips. Seen, not walked: nothing here is
// solid, and nothing hangs lower than 14 m over the hall or in the way of the four stairs (18 to 24 m from the middle there).
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { COLD, TEAL, WARM, lantern, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Set4 } from '../../one/m4/build';
import { P, type Paint, type V3 } from '../../one/m4/paints';

/** `y` over the hall's floor, `deg` the way it runs, `off` how far it passes the middle, `shed` where along it one stands (m from its own middle) */
interface Beam { y: number; deg: number; off: number; shed?: number }
const BEAMS: readonly Beam[] = [{ y: 17, deg: 24, off: 9, shed: 5 }, { y: 24, deg: 118, off: -11, shed: -4 }, { y: 31, deg: 70, off: 7 }, { y: 44, deg: 152, off: 12, shed: 3 }, { y: 49, deg: 40, off: -8, shed: -6 }, { y: 53, deg: 96, off: 4 }];
const REACH = 24.2, TIN: Paint = { ...P.roof, tint: [0.5, 0.42, 0.38] };

/** a shed of tin and boards hung under and over its beam, somebody at home or not */
function shed(s: Set4, seed: number): void {
  const { shape } = s, r = (k: number): number => hash2(seed + 900, k), lit = seed % 2 ? 0.7 : 0, holes: Hole[] = [[-1.5, 0.95, -0.2, 1.95], [0.5, 0.95, 1.5, 1.95]];
  shape.box([-2.3, -0.16, -1.5], [2.3, 0, 1.5], P.planks);
  for (const deg of [0, 180]) shape.at([0, 0, 0], deg, () => { shape.at([0, 0, 1.4], 0, () => { wallWith(shape, [-2.2, 0, 2.2, 2.5], holes, seed % 3 ? P.brick : P.roof, 0.12); for (const [x0, y0, x1, y1] of holes) window(shape, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit, room: r(1) < 0.5 ? ROOMS.workshop : ROOMS.living }); }); });
  for (const x of [-2.2, 2.2]) shape.box([x - 0.05, 0, -1.4], [x + 0.05, 2.5, 1.4], P.brick); shape.box([-2.5, 2.5, -1.8], [2.5, 2.58, 1.8], TIN);
  for (const x of [-2, 2]) for (const z of [-1.3, 1.3]) shape.tube([[x, 2.58, z], [x * 0.25, 7.5, z * 0.2]], 0.018, P.iron, 5);
  shape.at([1.9, -0.35, 1.55], 0, () => lantern(shape, { size: 0.26, colour: seed % 2 ? [1, 0.4, 0.14] : [0.2, 0.9, 0.8] })); if (lit) shape.lamp({ at: [0, 1.6, 2.2], colour: WARM, power: 10, reach: 7, kind: 'room' });
}
/** one stretch of canvas between four points, sagging, seen from both sides */
function sail(s: Set4, a: V3, b: V3, c: V3, d: V3, paint: Paint, sag: number): void {
  const at = (u: number, v: number): V3 => { const m = (k: 0 | 1 | 2): number => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v; return [m(0), m(1) - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * sag, m(2)]; }, n = 6;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n)] as const; s.shape.quad(q[0], q[1], q[2], q[3], paint); s.shape.quad(q[3], q[2], q[1], q[0], paint); }
}
/** Two old water mains, each crooked from wall to wall and over the middle, so that whoever looks up from the hall sees no round hole. Their ends
 *  are where the stairs are 11 m and more away from them. `houses`: the knees a shed hangs under */
const MAINS: readonly { y: number; wide: number; knees: readonly (readonly [number, number])[]; houses: readonly number[] }[] = [
  { y: 33, wide: 0.95, knees: [[24.6, -4.3], [10, 5.5], [-3, -4.5], [-12, 3], [-23.5, 8.5]], houses: [1, 3] },
  { y: 21, wide: 0.75, knees: [[8.5, 23.4], [-7.5, 9], [5.5, -3], [-3, -13], [-10.5, -22.4]], houses: [1, 2] },
];
function main(s: Set4, n: number): void {
  const { shape } = s, { y, wide, knees, houses } = MAINS[n]!, skin: Paint = { ...P.iron, tint: n ? [0.34, 0.42, 0.38] : [0.55, 0.32, 0.2], grime: 1 };
  shape.tube(knees.map(([x, z], i): V3 => [x, y + (i % 2) * 0.5, z]), wide, skin, 12);
  for (const [i, [x, z]] of knees.entries()) {
    const to = knees[i + 1]; if (to) for (const f of [0.12, 0.5, 0.88]) { const dx = to[0] - x, dz = to[1] - z, l = Math.hypot(dx, dz), at = (q: number): V3 => [x + dx * (f + q / l), y + ((i % 2) + ((i + 1) % 2 - (i % 2)) * f) * 0.5, z + dz * (f + q / l)]; shape.tube([at(-0.12), at(0.12)], wide + 0.12, P.iron, 12); }
    if (houses.includes(i)) shape.at([x, y - wide - 3.1, z], i * 50 + n * 30, () => shed(s, i * 2 + n + 1));
  }
}
export function hung(s: Set4): void {
  const { shape } = s; for (const n of MAINS.keys()) main(s, n);
  for (const [i, { y, deg, off, shed: at }] of BEAMS.entries()) {
    const half = Math.sqrt(REACH * REACH - off * off), r = (k: number): number => hash2(i + 800, k);
    shape.at([0, y, 0], deg, () => {
      // two flanges and a web of bars
      for (const h of [0, 0.7]) shape.box([-half, h, off - 0.14], [half, h + 0.1, off + 0.14], P.iron); const n = Math.round(half / 0.9);
      for (let k = 0; k < n; k++) { const x0 = -half + (2 * half * k) / n, x1 = -half + (2 * half * (k + 1)) / n; shape.tube([[x0, k % 2 ? 0.7 : 0.1, off], [x1, k % 2 ? 0.1 : 0.7, off]], 0.035, P.iron, 5); }
      if (at !== undefined) shape.at([at, 0.86, off], 0, () => shed(s, i));
      // a line of washing under it, or of lamps
      const from = at === undefined ? -half * 0.7 : at > 0 ? -half * 0.8 : 1, long = half * 0.75, line = (t: number): V3 => [from + long * t, -0.3 - Math.sin(t * Math.PI) * 0.7, off + 0.3]; shape.tube([0, 0.25, 0.5, 0.75, 1].map(line), 0.008, P.black, 4);
      for (let k = 1; k < 9; k++) { const [x, h, z] = line(k / 9); if (i % 2) { if (r(k) < 0.8) shape.box([x - 0.3 - r(k + 9) * 0.2, h - 0.7 - r(k + 20) * 0.5, z - 0.012], [x + 0.3, h, z + 0.012], { ...P.cloth, tint: ([[0.34, 0.27, 0.19], [0.1, 0.2, 0.24], [0.36, 0.1, 0.07], [0.3, 0.3, 0.27]] as const)[Math.floor(r(k + 30) * 4)]! }); } else if (k % 2) { const c = k % 4 === 1 ? WARM : i ? TEAL : COLD; shape.tube([[x, h, z], [x, h - 0.12, z]], 0.012, P.black, 4); shape.box([x - 0.05, h - 0.24, z - 0.05], [x + 0.05, h - 0.12, z + 0.05], { scan: 'plain', tint: c, glow: 0.8 }, { bevel: 0.02 }); if (k === 5) shape.lamp({ at: [x, h - 0.5, z], colour: c, power: 9, reach: 9, kind: 'lamp' }); } }
    });
  }
  // the sails, one over the other with gaps: old lorry canvas, patched, green where the water stands in it
  const point = (deg: number, r: number, y: number): V3 => [Math.sin((deg * Math.PI) / 180) * r, y, Math.cos((deg * Math.PI) / 180) * r];
  for (const [i, [deg, wide, y]] of ([[10, 58, 57.5], [82, 52, 59], [150, 60, 56.5], [214, 50, 58.5], [286, 56, 57]] as const).entries()) {
    const paint: Paint = { ...P.cloth, tint: ([[0.2, 0.18, 0.13], [0.09, 0.15, 0.13], [0.24, 0.13, 0.08], [0.12, 0.15, 0.17], [0.19, 0.17, 0.14]] as const)[i]! };
    sail(s, point(deg - wide / 2, 24, y), point(deg + wide / 2, 24, y + 0.6), point(deg + wide / 2 + 14, 5, y - 1.5), point(deg - wide / 2 - 14, 5, y - 2), paint, 2.2);
    for (const [a, r] of [[deg - wide / 2, 24], [deg + wide / 2, 24]] as const) shape.tube([point(a, r, y), point(a, 25.2, y + 1.6)], 0.02, P.black, 4);
  }
  sail(s, [-6.5, 54.6, -6.5], [6.5, 55.2, -6.5], [6.5, 54.4, 6.5], [-6.5, 55, 6.5], { ...P.cloth, tint: [0.15, 0.14, 0.11] }, 1.4);
}

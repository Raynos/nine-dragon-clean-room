// What hangs across the inside of the Drum, so that it is no round hole with a town about it: beams from wall to wall at several heights, none
// through the middle, with sheds, lines and lamps on them; and sails under ring 2 that catch the drips. Seen, not walked: nothing here is
// solid, and nothing hangs lower than 14 m over the hall or in the way of the four stairs (18 to 24 m from the middle there).
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { COLD, TEAL, WARM, balcony, cooler, lantern, pipes, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';

/** `y` over the hall's floor, `deg` the way it runs, `off` how far it passes the middle, `shed` where along it one stands (m from its own middle) */
interface Beam { y: number; deg: number; off: number; shed?: number }
const BEAMS: readonly Beam[] = [{ y: 17, deg: 24, off: 9, shed: 5 }, { y: 24, deg: 118, off: -11, shed: 9 }, { y: 31, deg: 70, off: 7 }, { y: 44, deg: 152, off: 12, shed: 3 }, { y: 49, deg: 40, off: -8, shed: -6 }, { y: 53, deg: 96, off: 4 }];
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
/** The long house: somebody built between the walls because there was no floor left. Three parts, each a little askew to the one before it, over the middle and
 *  from side to side, on steel ropes from ring 1's rim. It stays within 20 m of the middle: the stairs begin at 21. `along`: m from its own middle */
const HOUSE = { x: -1.5, z: -0.75, y: 25.6, deg: 57 } as const;
const ROOMS3: readonly { along: number; aside: number; askew: number; long: number; wide: number; storeys: number; wall: Paint; lit: number }[] = [
  { along: -11.4, aside: 0.5, askew: 7, long: 11.4, wide: 5.6, storeys: 1, wall: P.roof, lit: 0.55 }, { along: 0, aside: -0.4, askew: -5, long: 10.6, wide: 5, storeys: 2, wall: { ...P.teal, tint: [0.7, 0.78, 0.74] }, lit: 0.7 }, { along: 11.2, aside: 0.7, askew: 6, long: 11, wide: 6, storeys: 1, wall: P.brick, lit: 0.5 }];
function longHouse(s: Set4): void {
  const { shape } = s, c = Math.cos((HOUSE.deg * Math.PI) / 180), n = Math.sin((HOUSE.deg * Math.PI) / 180), kinds = [ROOMS.living, ROOMS.workshop, ROOMS.herbs, ROOMS.living];
  shape.at([HOUSE.x, HOUSE.y, HOUSE.z], HOUSE.deg, () => {
    // two girders under all of it, and between them what every house here has: pipes
    for (const z of [-1.7, 1.7]) { shape.box([-17, -0.75, z - 0.14], [17, -0.62, z + 0.14], P.iron); shape.box([-17, -0.3, z - 0.14], [17, -0.17, z + 0.14], P.iron); shape.box([-17, -0.62, z - 0.03], [17, -0.3, z + 0.03], P.iron); }
    shape.tube([[-15, -0.95, 0.3], [-4, -1.05, 0.5], [6, -0.95, -0.4], [15.5, -1.05, 0]], 0.13, { ...P.iron, tint: [0.5, 0.3, 0.2] }, 8);
    for (const [i, { along, aside, askew, long, wide, storeys, wall, lit }] of ROOMS3.entries()) shape.at([along, 0, aside], askew, () => {
      const r = (k: number): number => hash2(i * 100 + 950, k), l = long / 2, w = wide / 2, high = storeys * 2.6; shape.box([-l - 0.3, -0.16, -w - 0.35], [l + 0.3, 0, w + 0.35], P.planks); for (let k = 0; k < 6; k++) shape.box([-l + 0.6 + (k * (long - 1.2)) / 5 - 0.07, -0.34, -w - 0.3], [-l + 0.6 + (k * (long - 1.2)) / 5 + 0.07, -0.16, w + 0.3], P.wood);
      for (const [side, deg] of [0, 180].entries()) shape.at([0, 0, 0], deg, () => shape.at([0, 0, w], 0, () => {
        const holes: Hole[] = [], far = Math.floor(long / 2.6); for (let f = 0; f < storeys; f++) for (let k = 0; k < far; k++) if (r(side * 40 + f * 9 + k) < 0.8) { const x = -l + 0.7 + k * 2.6; holes.push([x, f * 2.6 + 0.85, x + 1.5, f * 2.6 + 2.05]); }
        wallWith(shape, [-l, 0, l, high], holes, wall, 0.12); for (const [k, [x0, y0, x1, y1]] of holes.entries()) window(shape, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit: r(side * 40 + k + 20) < lit ? 0.8 : 0, room: kinds[(k + i) % 4]!, cage: r(k + 30) < 0.2 });
        if (storeys > 1) shape.at([side ? 1.4 : -1.2, 2.7, 0.02], 0, () => balcony(shape, { wide: 3.6, out: 0.8, kind: 'rail', plants: 2, seed: 950 + side })); shape.at([l - 0.35, 0, 0.02], 0, () => pipes(shape, { from: -0.6, to: high, count: 2, radius: 0.05 }));
      }));
      for (const x of [-l, l]) shape.box([x - 0.06, 0, -w], [x + 0.06, high, w], wall); shape.box([-l - 0.35, high, -w - 0.5], [l + 0.35, high + 0.09, w + 0.5], TIN); shape.at([-l + 1.4, high + 0.09, -0.6], 90, () => cooler(shape)); if (i !== 1) shape.tube([[l - 1.7, high + 0.1, 0.4], [l - 1.7, high + 1.5, 0.4]], 0.6, P.iron, 14, true);
      // under its floor a lantern and a bare bulb, so that the boards are seen from the water; at a window the room's own light
      shape.at([l * 0.6, -0.9, w * 0.5], 0, () => lantern(shape, { size: 0.3, colour: i === 1 ? [0.2, 0.9, 0.8] : [1, 0.42, 0.15] })); shape.lamp({ at: [-l * 0.35, -1.7, -w * 0.3], colour: i === 1 ? TEAL : WARM, power: 15, reach: 9, kind: 'lamp' }); shape.lamp({ at: [0, 1.6, w + 0.9], colour: WARM, power: 9, reach: 6, kind: 'room' });
    });
  });
  // the ropes, from the girders' ends and the high part's corners to the rim over them
  for (const [along, aside] of [[-16.8, -1.7], [-16.8, 1.7], [-6, -2.6], [-6, 2.6], [6, -2.6], [6, 2.6], [16.8, -1.7], [16.8, 1.7]] as const) { const x = HOUSE.x + along * c + aside * n, z = HOUSE.z - along * n + aside * c, far = Math.abs(along) > 10, a = Math.atan2(x, z) + (far ? Math.sign(along * aside) * 0.12 : 0), to: V3 = far ? [Math.sin(a) * 24.2, 37, Math.cos(a) * 24.2] : [x * 0.9, 48, z * 0.9]; shape.tube([[x, HOUSE.y + (far ? -0.2 : 0), z], to], 0.03, P.iron, 5); }
}
/** Washing on long lines that part like a fan, across the way the long house runs: three from poles on the pillars' beam (its top at 16.6), and three from
 *  poles at ring 1's rail, so that whoever stands there does not look over an empty round hole. Clear of the four stairs' heads */
const LINES: readonly (readonly [from: number, to: number, y: number, y1: number, r: number, foot: number])[] = [[62, -78, 19.4, 20, 17.6, 16.6], [62, -100, 20, 19, 17.6, 16.6], [118, -100, 19.2, 19.6, 17.6, 16.6], [25, -165, 43.4, 43, 24.6, 38.8], [25, 179, 42.9, 43.3, 24.6, 38.8], [-2, -165, 43.2, 42.6, 24.6, 38.8]];
function washing(s: Set4): void {
  const { shape } = s, on = (deg: number, far: number): readonly [number, number] => [Math.sin((deg * Math.PI) / 180) * far, Math.cos((deg * Math.PI) / 180) * far];
  for (const [i, [a, b, y0, y1, far, foot]] of LINES.entries()) {
    const [ax, az] = on(a, far), [bx, bz] = on(b, far), long = Math.hypot(bx - ax, bz - az), at = (t: number): V3 => [ax + (bx - ax) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 1, az + (bz - az) * t], r = (k: number): number => hash2(i + 980, k), n = 40; shape.tube([[ax, foot, az], [ax, y0 + 0.15, az]], 0.06, P.iron, 7); shape.tube([[bx, foot, bz], [bx, y1 + 0.15, bz]], 0.06, P.iron, 7);
    shape.tube(Array.from({ length: 13 }, (_, k) => at(k / 12)), 0.014, P.black, 4); let t = 1.2 / long;
    for (let k = 0; t < 1 - 2.4 / long; k++) { const wide = 0.5 + r(k) * 1.5, drop = 0.6 + r(k + n) * (wide > 1.2 ? 1.3 : 0.6), [x, y, z] = at(t + wide / 2 / long); if (r(k + 2 * n) < 0.86) shape.at([x, y, z], (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI, () => shape.box([-wide / 2, -drop, -0.012], [wide / 2, 0, 0.012], { ...P.cloth, tint: ([[0.5, 0.47, 0.4], [0.14, 0.27, 0.32], [0.46, 0.13, 0.09], [0.42, 0.42, 0.38], [0.5, 0.36, 0.14], [0.2, 0.32, 0.24]] as const)[Math.floor(r(k + 3 * n) * 6)]! })); t += (wide + 0.12 + r(k + 4 * n) * 0.35) / long; }
    const [x, y, z] = at(0.45); shape.at([x, y - 0.5, z], 0, () => lantern(shape, { size: 0.24, colour: [1, 0.42, 0.15] })); shape.lamp({ at: [x, y - 0.9, z], colour: i % 3 === 1 ? COLD : WARM, power: 12, reach: 9, kind: 'lamp' });
  }
}
export function hung(s: Set4): void {
  const { shape } = s; longHouse(s); washing(s); for (const n of MAINS.keys()) main(s, n);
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

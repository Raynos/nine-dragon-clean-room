// What stands round Red Door in the drawn city, in the frame of this mission's block (city.json: middle, lengths, turn, colour, what it is, storeys).
// It is only looked at; nobody gets there. The near houses are finished with floors and windows, the far ones with their lit windows.
// The falling house has a cut of its own (house-city.json): what he sees on his way down, what that stands on, and the rock under it.
import { uniform } from 'three/tsl';
import * as THREE from 'three/webgpu';
import { hourAt, toSun } from '../../look/light/hours';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { clothe, HOMES, PLAIN, TIN, type P3, type Piece } from '../../look/towers/clothe';
import { towers, type Towers } from '../../look/towers/mesh';
import drawn from './city.json';
import fallen from './house-city.json';

type Row = [x: number, y: number, z: number, long: number, high: number, wide: number, turn: number, r: number, g: number, b: number, is: 'h' | 'c' | 'p' | 'm' | 'w' | 's', storeys: number, /** degrees that a sloping bar's end leans up */ tilt?: number];
const SCAN = { h: 'concrete-stained', c: 'concrete-dark', p: 'plaster-mossy', m: 'metal-flaking', w: 'wood-dark', s: 'paving-slabs' } as const;
const dice = (a: number, b: number): number => { const v = Math.sin(a * 91.17 + b * 47.71) * 43758.5453; return v - Math.floor(v); };
const CONCRETE: Paint = { scan: 'concrete-plain', grime: 0.8 }, LIT: Paint = { scan: 'plain', tint: [1, 0.66, 0.34], glow: 0.35 }, DARK: Paint = { scan: 'plain', tint: [0.03, 0.045, 0.05], wet: 0.6 }, UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** the light on the city's towers at that hour */
export function airAt(clock: number, lit = 0.3, power = 0.5, bearing?: number): Towers['air'] { const own = hourAt(clock), h = bearing === undefined ? own : { ...own, bearing }, k = 2 / Math.PI, v = (c: readonly number[], m: number) => uniform(new THREE.Vector3(c[0]! * m, c[1]! * m, c[2]! * m)); return { lit: uniform(lit), power: uniform(power), sky: v(h.sky, k), ground: v(h.sun, 0.11 * k), sun: v(h.sun, k), way: v(toSun(h), 1), rim: uniform(14) }; }
/** The same pieces as the city's own towers, with their balconies, washing, pipes and signs (../../look/towers). `line`: from where they are seen. Bars that slope aren't among them: around() draws those */
export function dressed(line: readonly P3[], air: Towers['air'], up = 0, rows = drawn as unknown as Row[], /** the place's own ground (m): what the city has at the same height would shimmer through it, and goes a little lower */ ground?: { y: number; x: number; z0: number; z1: number }): THREE.Object3D {
  const all = rows.filter((r) => !r[12]).map(([x, y, z, l, h, w, turn, r, g, b, is, storeys]): Piece => ({ x, y: y + up, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: (-turn * Math.PI) / 180, kind: storeys ? HOMES : is === 'm' ? TIN : PLAIN, hue: [r, g, b] }));
  if (ground) for (const b of all) { const far = Math.hypot(b.hx, b.hz); if (Math.abs(b.y + b.hy - ground.y) < 0.4 && Math.abs(b.x) < ground.x + far && b.z > ground.z0 - far && b.z < ground.z1 + far) b.y = ground.y - 0.5 - b.hy; }
  const mesh = towers([...all, ...clothe(all, line, { near: 75, reach: 170, clear: 7 })], { line, lamps: [], place: (at, own) => own.add(at.xyz), far: (c) => c, air }); mesh.frustumCulled = false; return mesh;
}
/** what stands round the falling house */
export const FALLEN = fallen.rows as unknown as Row[];
export const sloping = (rows = drawn as unknown as Row[]): Row[] => rows.filter((r) => r[12]);
export function around(s: Shape, up = 0, rows = drawn as unknown as Row[]): void {
  for (const [n, [x, y, z, l, h, w, turn, r, g, b, is, storeys, tilt = 0]] of rows.entries()) {
    // (the drawing's colours are what is seen, the scans' tints are on top of a grey of about 0.4)
    const paint: Paint = { scan: SCAN[is], tint: [r * 2.4, g * 2.4, b * 2.4], grime: 0.7 }, hx = l / 2, hy = h / 2, hz = w / 2, far = Math.hypot(x, z), near = far < 60;
    s.at([x, y + up, z], turn, () => {
      s.box([-hx, -hy, -hz], [hx, hy, hz], paint, { skip: tilt ? '' : 'y' }); if (!storeys) return;
      // its windows are on the sides that look to the block; near by on both of them
      const to = new THREE.Vector3(-x, 0, -z).applyAxisAngle(UP, (-turn * Math.PI) / 180).normalize(), tall = h / storeys;
      for (const [k, much, half, deep] of [['z', to.z, hx, hz], ['x', to.x, hz, hx]] as const) {
        if (Math.abs(much) < (near ? 0.35 : 0.7)) continue; const side = Math.sign(much), face = side * deep, cols = Math.max(1, Math.floor((2 * half) / 2.6)), box = (a: number, c: number, y0: number, y1: number, out: number, p: Paint, skip = ''): void => { const f0 = Math.min(face, face + side * out), f1 = Math.max(face, face + side * out); if (k === 'z') s.box([a, y0, f0], [c, y1, f1], p, { skip }); else s.box([f0, y0, a], [f1, y1, c], p, { skip }); };
        for (let f = 0; f < storeys; f++) {
          const low = -hy + f * tall; if (near) box(-half - 0.12, half + 0.12, low - 0.09, low + 0.09, 0.35, CONCRETE);
          for (let i = 0; i < cols; i++) { const d = dice(n * 7 + i + (k === 'x' ? 3 : 0), f), at = -half + ((2 * half) / cols) * (i + 0.5); if (!near && d < 0.72) continue; box(at - 0.55, at + 0.55, low + tall * 0.3, low + tall * 0.78, 0.05, d > 0.78 ? LIT : DARK, k === 'z' ? 'xXyYz'.replace('z', side > 0 ? 'z' : 'Z') : 'zZyYx'.replace('x', side > 0 ? 'x' : 'X')); }
        }
      }
    }, tilt ? new THREE.Quaternion().setFromAxisAngle(Z, (tilt * Math.PI) / 180) : undefined);
  }
}

/** Those of the drawn pieces that something carries, down to `ground` (m): the cut ends in the middle of the city, and what hung on a house outside it would hang in the air */
export function carried(ground: number, rows = drawn as unknown as Row[]): Row[] {
  const spots = rows.map(([x, , z, l, , w, turn]) => { const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), out: [number, number][] = []; for (let i = 0; i < 25; i++) { const u = ((i % 5) / 4 - 0.5) * l, v = (Math.floor(i / 5) / 4 - 0.5) * w; out.push([x + c * u + s * v, z - s * u + c * v]); } return out; });
  const over = ([x, , z, l, , w, turn]: Row, at: [number, number][]): boolean => { const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return at.some(([px, pz]) => Math.abs(c * (px - x) - s * (pz - z)) < l / 2 + 0.6 && Math.abs(s * (px - x) + c * (pz - z)) < w / 2 + 0.6); };
  const held = rows.map(([, y, , , h]) => y - h / 2 < ground), todo = held.flatMap((b, i) => (b ? [i] : []));
  while (todo.length) {
    const i = todo.pop()!, a = rows[i]; for (const [j, b] of rows.entries()) {
      if (held[j] || Math.abs(a[1] - b[1]) > (a[4] + b[4]) / 2 + 0.7 || Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.75 * (Math.max(a[3], a[5]) + Math.max(b[3], b[5])) + 1.5) continue;
      if (over(a, spots[j]) || over(b, spots[i])) { held[j] = true; todo.push(j); }
    }
  }
  return rows.filter((_, i) => held[i]);
}
/** what closes the last street at its far end: old houses across the way, with a gap for the sky */
export const ACROSS: readonly Row[] = [[37, 1, -6, 9, 34, 11, 4, 0.36, 0.3, 0.25, 'h', 11], [36, -4, 5.5, 8, 26, 9, -3, 0.4, 0.33, 0.24, 'p', 8], [38, -7, 15, 10, 19, 8, 2, 0.3, 0.29, 0.28, 'h', 6], [36, -9, 24, 8, 16, 8, -5, 0.38, 0.27, 0.22, 'c', 5], [50, 6, 1, 11, 46, 10, 7, 0.33, 0.3, 0.29, 'h', 15], [52, 1, 19, 12, 33, 10, -4, 0.35, 0.29, 0.25, 'p', 11], [33.6, 7.6, 5.5, 3, 2.6, 4, -3, 0.3, 0.26, 0.2, 'm', 1], [33, 1.2, -6, 1.2, 0.3, 9, 4, 0.3, 0.2, 0.15, 'm', 0]];
/** The lower town to the east of the falling house: the cut ends there, and from the open room one looks down over the torn edge. Their roofs lie under his floor, lower the nearer they are, with streets between them; none stands where the drawing has something (m, y 0 at the top of the block) */
export const EAST: readonly Row[] = [58, 76, 96, 120, 148].flatMap((x, k) => Array.from({ length: 9 + k }, (_, i): Row | null => {
  const d = (n: number): number => dice(k * 17 + i * 3.1, n), z = (i - (8 + k) / 2) * (11 + 2.2 * k) + 5 * (d(1) - 0.5), px = x + 7 * (d(2) - 0.5), long = 8 + 6 * d(3), wide = 8 + 5 * d(4), top = -17 + 3.4 * k + 9 * (d(5) - 0.5), high = 34 + 10 * d(6), storeys = Math.round(high / 3), warm = 0.27 + 0.13 * d(7);
  if (FALLEN.some((r) => Math.hypot(r[0] - px, r[2] - z) < (Math.max(r[3], r[5]) + Math.max(long, wide)) / 2 + 1.5 && r[1] + r[4] / 2 > top - high && r[1] - r[4] / 2 < top + 1)) return null;
  return [px, top - high / 2, z, long, high, wide, 14 * (d(8) - 0.5), warm, warm * 0.87, warm * 0.78, d(9) < 0.6 ? 'h' : 'p', storeys];
}).filter((r) => r !== null));
/** The town all round the block, for the roof: the cut of the city has holes there through which one saw nothing but sky down to his feet. Rings of houses, each higher than the one before it, so that they close to
 *  a skyline a little over the roof's rail; none stands where the drawing has something (m, y 0 at the roof) */
export const ROUND: readonly Row[] = [72, 96, 126, 162, 206, 258].flatMap((far, k) => { const n = Math.round((2 * Math.PI * far) / (17 + 3.5 * k)); return Array.from({ length: n }, (_, i): Row | null => {
  const d = (m: number): number => dice(k * 23 + i * 2.7, m + 40), turn = ((i + 0.6 * (d(1) - 0.5)) / n) * 2 * Math.PI, r = far + (10 + 3 * k) * (d(2) - 0.5), x = Math.sin(turn) * r, z = Math.cos(turn) * r, long = 9 + 2 * k + 7 * d(3), wide = 9 + 2 * k + 6 * d(4), top = [-27, -18, -8, 3, 16, 32][k] + (12 + 4 * k) * (d(5) - 0.5) + (d(9) > 0.86 ? 14 + 6 * k : 0), high = top + 78, warm = 0.25 + 0.15 * d(7);
  if ((drawn as unknown as Row[]).some((q) => q[3] * q[5] > 20 && Math.hypot(q[0] - x, q[2] - z) < (Math.max(q[3], q[5]) + Math.max(long, wide)) / 2 + 1 && q[1] + q[4] / 2 > -78 && q[1] - q[4] / 2 < top + 1)) return null;
  return [x, top - high / 2, z, long, high, wide, 40 * (d(8) - 0.5), warm, warm * 0.88, warm * 0.8, d(6) < 0.6 ? 'h' : 'p', Math.round(high / 3)];
}).filter((q) => q !== null); });
/** the neighbours of the falling house, and the cliff they are bolted to; not under `free`, where the place has its own ground */
export function neighbours(s: Shape, up: number, free: { x0: number; x1: number; z0: number; z1: number }, rows = FALLEN): void {
  // what stands behind the hole in the stair's wall: three old towers in the evening haze, each leaning its own way, so that he sees how far his own house has gone over
  for (const [n, [x, z, high, w, lean, r, g, b]] of ([[33, -9.8, 30, 6.5, 7.5, 0.34, 0.27, 0.22], [41, 5.4, 36, 8, -6.5, 0.36, 0.3, 0.26], [54, 9.5, 31, 8, 5, 0.33, 0.29, 0.27], [60, -3, 24, 8, 3, 0.36, 0.31, 0.29]] as const).entries()) s.at([x, 2, z], 0, () => {
    const paint: Paint = { scan: n % 2 ? 'concrete-stained' : 'plaster-mossy', tint: [r * 2.4, g * 2.4, b * 2.4], grime: 0.7 }, f0 = -w / 2; s.box([f0, -14, -w / 2], [w / 2, high, w / 2], paint); s.box([f0 + 1.5, high, -w / 4], [w / 4, high + 2.4, w / 5], paint); s.tube([[0, high + 2.4, 0], [0, high + 5.5, 0]], 0.05, DARK, 4, true);
    for (let y = -12; y < high - 1; y += 2.9) { s.box([f0 - 0.4, y - 0.1, -w / 2 - 0.1], [f0, y + 0.1, w / 2 + 0.1], CONCRETE); for (let u = -w / 2 + 0.6; u < w / 2 - 1.2; u += 1.9) { const d = dice(n * 31 + u * 7, y); s.box([f0 - 0.05, y + 0.8, u], [f0, y + 2.1, u + 1.1], d > 0.7 ? LIT : DARK); if (d < 0.25) s.box([f0 - 0.7, y + 0.2, u - 0.2], [f0 - 0.05, y + 1.1, u + 1.3], paint); } }
  }, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (lean * Math.PI) / 180));
  around(s, up, rows); const { x0, z0, step, nx, nz, heights } = fallen.ground, ROCK: Paint = { scan: 'rock-dark', tint: [1.5, 1.3, 1.1], grime: 0.5 }, at = (i: number, j: number): V3 => [x0 + i * step, heights[i * nz + j] + up, z0 + j * step];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) { const a = at(i, j + 1), b = at(i + 1, j + 1), c = at(i + 1, j), d = at(i, j); if (b[0] > free.x0 && a[0] < free.x1 && a[2] > free.z0 && c[2] < free.z1) continue; s.quad(a, b, c, d, ROCK, { u0: a[0], v0: a[2] }); }
}

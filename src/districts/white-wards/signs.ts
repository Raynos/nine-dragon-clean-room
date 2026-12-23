// The three signs over the walk: a tooth, an eye, a foot, enamel on steel, with a line of light bent round each. Nobody has to read here, and half of those
// who come can't. The light is drawn apart (`Glow`), because it breathes with the street, and because mission 14 turns each one off for a second.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { W } from './paint';

/** what is lit by itself, each in a mesh of its own colour */
export interface Glow { /** the air that forty machines draw, in a glass pipe */ air: Shape; cold: Shape; tooth: Shape; eye: Shape; foot: Shape }

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** a soft body through rings of points, each ring as many, anticlockwise seen from above, the lowest ring first */
export function loft(s: Shape, rings: readonly (readonly V3[])[], paint: Paint): void {
  const n = rings[0]!.length, id: number[][] = rings.map((ring, j) => ring.map((p, i) => {
    const a = sub(ring[(i + 1) % n]!, ring[(i + n - 1) % n]!), b = sub(rings[Math.min(rings.length - 1, j + 1)]![i]!, rings[Math.max(0, j - 1)]![i]!); let m = cross(b, a); if (Math.hypot(...m) < 1e-6) m = [0, j ? 1 : -1, 0]; const l = Math.hypot(...m);
    return s.point(p, [m[0] / l, m[1] / l, m[2] / l], i / n, p[1], paint); }));
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = id[j]![i]!, b = id[j]![k]!, c = id[j + 1]![k]!, d = id[j + 1]![i]!; s.tri(a, d, c); s.tri(a, c, b); }
}
const oval = (y: number, rx: number, rz: number, x = 0, n = 20, lift: (a: number) => number = () => 0): V3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), k = 1 / Math.pow(Math.abs(c) ** 2.6 + Math.abs(q) ** 2.6, 1 / 2.6); return [x + c * k * rx, y + lift(a), q * k * rz]; });
const ball = (s: Shape, [x, y, z]: V3, [rx, ry, rz]: V3, paint: Paint, n = 18, m = 9): void => loft(s, Array.from({ length: m }, (_, j) => { const a = -Math.PI / 2 + (Math.PI * (j + 0.02)) / (m - 0.96), c = Math.max(0.002, Math.cos(a)); return Array.from({ length: n }, (_, i): V3 => { const b = (i / n) * Math.PI * 2; return [x + Math.cos(b) * c * rx, y + Math.sin(a) * ry, z + Math.sin(b) * c * rz]; }); }), paint);
/** a line of light on both faces, on small clips */
function tube(s: Shape, g: Shape, line: readonly V3[], z: number, r = 0.017): void { for (const side of [1, -1]) { const at = line.map(([x, y]): V3 => [x, y, side * z]); g.tube(at, r, { scan: 'plain', tint: [1, 1, 1] }, 6); for (let k = 0; k < at.length; k += 5) s.tube([[at[k]![0], at[k]![1], side * (z - 0.09)], at[k]!], 0.008, W.chrome, 4); } }

/** 1.7 m high; the origin is its foot, its faces look along z */
export function tooth(s: Shape, g: Shape): void {
  const enamel: Paint = { scan: 'plain', tint: [0.86, 0.84, 0.76], wet: 0.7 }, cusp = (a: number): number => 0.07 * Math.cos(2 * a) * Math.cos(2 * a) - 0.03;
  for (const q of [-1, 1]) loft(s, [[0, 0.03, 0.03, 0.3], [0.12, 0.09, 0.08, 0.31], [0.35, 0.15, 0.13, 0.29], [0.62, 0.21, 0.19, 0.25], [0.86, 0.27, 0.24, 0.24]].map(([y, rx, rz, x]) => oval(y!, rx!, rz!, x! * q)), enamel);
  loft(s, [oval(0.6, 0.02, 0.05), oval(0.72, 0.3, 0.18), oval(0.84, 0.5, 0.27), oval(1.0, 0.58, 0.33), oval(1.2, 0.65, 0.37), oval(1.4, 0.68, 0.38), oval(1.54, 0.64, 0.35, 0, 20, cusp), oval(1.62, 0.5, 0.26, 0, 20, (a) => cusp(a) * 1.2), oval(1.56, 0.24, 0.12), oval(1.53, 0.01, 0.01)], enamel);
  tube(s, g, [[-0.3, 0.05, 0], [-0.42, 0.4, 0], [-0.5, 0.8, 0], [-0.62, 1.1, 0], [-0.66, 1.42, 0], [-0.52, 1.62, 0], [-0.3, 1.64, 0], [-0.1, 1.54, 0], [0.1, 1.54, 0], [0.3, 1.64, 0], [0.52, 1.62, 0], [0.66, 1.42, 0], [0.62, 1.1, 0], [0.5, 0.8, 0], [0.42, 0.4, 0], [0.3, 0.05, 0], [0.18, 0.3, 0], [0.1, 0.56, 0], [0, 0.64, 0], [-0.1, 0.56, 0], [-0.18, 0.3, 0], [-0.3, 0.05, 0]], 0.42);
}
/** 1.9 m wide, 1.1 high */
export function eye(s: Shape, g: Shape): void {
  ball(s, [0, 0.56, 0], [0.56, 0.5, 0.36], { scan: 'plain', tint: [0.84, 0.85, 0.83], wet: 0.8 }, 22, 11);
  const lid = (k: number): V3[] => Array.from({ length: 13 }, (_, i): V3 => { const u = -1 + i / 6; return [u * 0.95, 0.56 + k * 0.52 * Math.cos((u * Math.PI) / 2) ** 0.8, 0]; });
  for (const k of [1, -1]) { const l = lid(k); for (let i = 0; i < 12; i++) { const a = l[i]!, b = l[i + 1]!, at = (p: V3, z: number, up: number): V3 => [p[0], p[1] + up * k, z], q = [at(a, 0.24, 0), at(b, 0.24, 0), at(b, 0.24, 0.07), at(a, 0.24, 0.07)], w = q.map(([x, y]): V3 => [x, y, -0.24]), blue: Paint = { scan: 'metal-green', tint: [0.5, 1.0, 1.9], wet: 0.4, grime: 0.4 };
    const face = (f: readonly V3[], turn: boolean): void => { if (turn === k > 0) s.quad(f[0]!, f[1]!, f[2]!, f[3]!, blue); else s.quad(f[1]!, f[0]!, f[3]!, f[2]!, blue); }; face(q, true); face(w, false); face([w[3]!, w[2]!, q[2]!, q[3]!], false); face([w[0]!, w[1]!, q[1]!, q[0]!], true); } tube(s, g, l.map(([x, y]) => [x * 1.02, y + 0.04 * k, 0]), 0.3); }
  for (const side of [1, -1]) { s.tube([[0, 0.56, side * 0.3], [0, 0.56, side * 0.368]], 0.25, { scan: 'plain', tint: [0.05, 0.24, 0.42], wet: 0.8 }, 20, true); s.tube([[0, 0.56, side * 0.3], [0, 0.56, side * 0.374]], 0.11, W.rubber, 16, true); }
  tube(s, g, Array.from({ length: 21 }, (_, i): V3 => [Math.cos((i / 20) * Math.PI * 2) * 0.27, 0.56 + Math.sin((i / 20) * Math.PI * 2) * 0.27, 0]), 0.39);
}
/** 1.75 m high: the sole of a left foot, with the points on it that a hand presses */
export function foot(s: Shape, g: Shape): void {
  const half: readonly (readonly [y: number, left: number, right: number])[] = [[0, -0.05, 0.05], [0.05, -0.17, 0.17], [0.18, -0.24, 0.23], [0.36, -0.24, 0.22], [0.6, -0.2, 0.13], [0.82, -0.23, 0.09], [1.02, -0.3, 0.16], [1.2, -0.35, 0.28], [1.34, -0.33, 0.33], [1.44, -0.24, 0.32], [1.48, -0.1, 0.2]], skin: Paint = { scan: 'plain', tint: [0.8, 0.74, 0.62], wet: 0.5 };
  loft(s, half.map(([y, a, b]) => oval(y, (b - a) / 2, y === 0 || y > 1.47 ? 0.05 : 0.13, (a + b) / 2, 16)), skin); for (const [x, y, r] of [[0.24, 1.62, 0.13], [0.06, 1.63, 0.082], [-0.08, 1.59, 0.075], [-0.2, 1.52, 0.068], [-0.31, 1.43, 0.06]] as const) ball(s, [x, y, 0], [r, r * 1.2, 0.1], skin, 12, 7);
  tube(s, g, [...half.map(([y, a]): V3 => [a - 0.05, y, 0]), [0, 1.52, 0], ...[...half].reverse().map(([y, , b]): V3 => [b + 0.05, y, 0]), [-0.1, 0, 0]], 0.2);
  for (const side of [1, -1]) for (const [x, y, r] of [[0, 0.2, 0.05], [-0.06, 0.75, 0.035], [0.02, 1.02, 0.045], [-0.2, 1.2, 0.03], [0.2, 1.25, 0.035]] as const) s.tube([[x, y, side * 0.1], [x, y, side * 0.142]], r, W.red, 10, true);
}

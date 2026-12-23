// The city's own plain pieces drawn again in the street kit's surfaces, for what stands round a dressed street: walls, floors, arches, and houses
// with fronts toward whoever looks at them. The pieces come from tools/look/district-bodies.mjs, and the district's card hides the plain ones.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';

const RAD = Math.PI / 180;
export type V2 = readonly [number, number];
export const WALL: Paint = { scan: 'concrete-dark', tint: [0.8, 0.78, 0.74], wet: 0.4, grime: 0.8 }, STAINED: Paint = { scan: 'concrete-stained', tint: [0.66, 0.62, 0.56], wet: 0.35, grime: 0.9 }, ROOF: Paint = { scan: 'concrete-stained', tint: [0.62, 0.6, 0.57], wet: 0.7, grime: 0.9 };
export const RUST: Paint = { scan: 'metal-flaking', tint: [0.6, 0.22, 0.14], wet: 0.4, grime: 0.7 };
const STONE: Paint = { scan: 'paving-slabs', tint: [0.8, 0.77, 0.73], wet: 0.9, grime: 0.5 };
/** The whole floor of a street, instead of the kit's darker one: wet stone that gives the shops' light back. Its pattern lies in the city's metres, so pieces may
 * lie over one another at one height without a seam or a flicker */
export class Paving {
  readonly shape = new Shape();
  /** The same as something to stand on, 2 cm lower, as high as the city's own slabs. Those end on a slant here and there, and whoever stepped on to paving
   *  beyond them fell through it. Into the look's `ground` */
  readonly solids: Solid[] = [];
  /** four corners, x and z, against the clock as seen from above */
  quad(corners: readonly V2[], y: number): void { const [a, c, d, e] = corners.map(([x, z]): V3 => [x, y, z]); this.shape.quad(a!, c!, d!, e!, STONE, { uv: corners.map(([x, z]) => [x, -z] as const), normal: [0, 1, 0] });
    const xs = corners.map(([x]) => x), zs = corners.map(([, z]) => z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hy = 0.15;
    this.solids.push({ tone: 'floor', x: mx, y: y - 0.02 - hy, z: mz, hx: (x1 - x0) / 2, hy, hz: (z1 - z0) / 2, hull: corners.flatMap(([x, z]) => [x - mx, -hy, z - mz, x - mx, hy, z - mz]) });
  }
  flat(x0: number, z0: number, x1: number, z1: number, y: number): void { this.quad([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y); }
  /** along a way, so far to its left and to its right */
  strip(way: readonly V2[], left: number, right: number, y: number): void {
    const at = way.map((p, i) => { const q = way[Math.max(0, i - 1)]!, r = way[Math.min(way.length - 1, i + 1)]!, l = Math.hypot(r[0] - q[0], r[1] - q[1]), n = [(r[1] - q[1]) / l, -(r[0] - q[0]) / l] as const; return [[p[0] + n[0] * left, p[1] + n[1] * left], [p[0] - n[0] * right, p[1] - n[1] * right]] as const; });
    for (let i = 0; i + 1 < at.length; i++) this.quad([at[i]![0], at[i]![1], at[i + 1]![1], at[i + 1]![0]], y);
  }
}
/** the body of a railing the city doesn't have: the street kit only draws it, and he ran through */
export function railSolid({ left, right }: { left: V2; right: V2 }, y: number): Solid {
  const dx = right[0] - left[0], dz = right[1] - left[1], h = Math.atan2(-dz, dx) / 2; return { tone: 'wall', x: (left[0] + right[0]) / 2, y: y + 0.55, z: (left[1] + right[1]) / 2, hx: Math.hypot(dx, dz) / 2, hy: 0.55, hz: 0.06, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) } };
}
/** a bar from one end to the other: four sides, and its ends */
function bar(b: Block, [, x0, y0, z0, x1, y1, z1, up, across, yaw, steel]: readonly number[]): void {
  const d = [x1! - x0!, y1! - y0!, z1! - z0!] as const, l = Math.hypot(...d), flat = Math.hypot(d[0], d[2]), t = yaw! * RAD, k = across! / 2, h = up! / 2, paint = steel ? RUST : STAINED; if (l < 0.05) return;
  const s = flat > 1e-3 * l ? [-d[2] / flat, 0, d[0] / flat] as const : [Math.sin(t), 0, Math.cos(t)] as const, u = [(s[1] * d[2] - s[2] * d[1]) / l, (s[2] * d[0] - s[0] * d[2]) / l, (s[0] * d[1] - s[1] * d[0]) / l] as const;
  const at = (end: 0 | 1, a: number, c: number): V3 => { const e = end ? [x1!, y1!, z1!] : [x0!, y0!, z0!]; return [e[0]! + s[0] * a * k + u[0] * c * h, e[1]! + u[1] * c * h, e[2]! + s[2] * a * k + u[2] * c * h]; };
  const round: readonly V2[] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (let i = 0; i < 4; i++) { const p = round[i]!, q = round[(i + 1) % 4]!, c = [at(0, ...p), at(1, ...p), at(1, ...q), at(0, ...q)] as const, out: V3 = i % 2 ? [i === 1 ? -u[0] : u[0], i === 1 ? -u[1] : u[1], i === 1 ? -u[2] : u[2]] : i === 0 ? [s[0], 0, s[2]] : [-s[0], 0, -s[2]]; face(b, c, out, paint); }
  face(b, [at(0, 1, 1), at(0, -1, 1), at(0, -1, -1), at(0, 1, -1)], [-d[0] / l, -d[1] / l, -d[2] / l], paint); face(b, [at(1, 1, 1), at(1, -1, 1), at(1, -1, -1), at(1, 1, -1)], [d[0] / l, d[1] / l, d[2] / l], paint);
}
/** four corners in whichever order makes them look outward */
function face(b: Block, [p, q, r, s]: readonly [V3, V3, V3, V3], out: V3, paint: Paint): void {
  const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const, f = [s[0] - p[0], s[1] - p[1], s[2] - p[2]] as const, n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const;
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0) b.walls.quad(p, q, r, s, paint); else b.walls.quad(q, p, s, r, paint);
}
/** `seen`: from where a house at x, y, z is looked at. It gets a front on each side that faces one of these spots, and none if there are none */
export function again(b: Block, rows: readonly (readonly number[])[], seen: (x: number, y: number, z: number) => readonly V2[]): void {
  for (const row of rows) {
    if (row[0] === 4) { bar(b, row); continue; }
    const [what, x, y, z, l, h, w, yaw, half = 0, straight = 0, rise = 0] = row;
    const hx = l! / 2, hy = h! / 2, hz = w! / 2, paint = what === 1 ? ROOF : hy > 6 ? STAINED : WALL;
    b.walls.at([x!, y!, z!], yaw!, () => {
      if (what !== 3) { b.walls.box([-hx, -hy, -hz], [hx, hy, hz], paint, /* (no soft edges below the street, where nobody is near) */ y! - hy > 247 && y! - hy < 254 && Math.min(hx, hy, hz) > 0.2 ? { bevel: 0.05 } : {}); return; }
      const N = 10, under = (u: number): number => Math.min(hy, -hy + straight + rise * Math.sqrt(Math.max(0, 1 - (u / half) ** 2)));
      if (half < hx) for (const s of [-1, 1]) b.walls.box([s < 0 ? -hx : half, -hy, -hz], [s < 0 ? -half : hx, hy, hz], STAINED);
      for (let i = 0; i < N; i++) { const u0 = -half + 2 * half * i / N, u1 = -half + 2 * half * (i + 1) / N, a = under(u0), c = under(u1); b.walls.quad([u0, a, hz], [u1, c, hz], [u1, hy, hz], [u0, hy, hz], STAINED, { u0 }); b.walls.quad([u1, c, -hz], [u0, a, -hz], [u0, hy, -hz], [u1, hy, -hz], STAINED, { u0 }); b.walls.quad([u0, a, -hz], [u1, c, -hz], [u1, c, hz], [u0, a, hz], STAINED); }
    });
    if (what !== 2) continue; const from = seen(x!, y!, z!), t = yaw! * RAD; if (!from.length) continue;
    for (const [n, side, out] of [[0, hz, hx], [90, hx, hz], [180, hz, hx], [270, hx, hz]] as const) {
      // (its outward side, and the way along it as whoever stands before it sees it, from left to right)
      const a = t + n * RAD, o = [Math.cos(a), -Math.sin(a)] as const, r = [o[1], -o[0]] as const, m = [x! + o[0] * (out + 0.04), z! + o[1] * (out + 0.04)] as const; if (side < 1 || !from.some((p) => (p[0] - m[0]) * o[0] + (p[1] - m[1]) * o[1] > 1)) continue;
      facade(b, { left: [m[0] - r[0] * side, m[1] - r[1] * side], right: [m[0] + r[0] * side, m[1] + r[1] * side], from: y! - hy, top: y! + hy, seed: Math.abs(Math.round(x! * 10 + n + y!)) });
    }
  }
}

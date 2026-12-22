// Ground with one height a point, as triangles. On a slope that is a grid of 2 m. Where the height jumps, a cliff or a quay, a grid
// would draw a ramp 2 m wide, and a bridge that ends at the cliff would stop short of it. So the jump is looked for on every line
// of the grid, the square is cut there, and an upright face stands in the cut. What is drawn and what is solid are the same triangles.
import type { Land } from './ground';

/** land is sampled this far apart (m); 64 is a whole number of them */
export const GRID = 2;
/** a jump of less than this (m) is a slope: he steps up it anyway */
const JUMP = 0.5;
export type Tri = [number[], number[], number[]];

interface Cut { /** where on the line */ x: number; z: number; /** the height just before it and just after */ y0: number; y1: number }
/** the largest jump between two points, found to 0.1 mm */
export function jump(h: Land['height'], ax: number, az: number, ay: number, bx: number, bz: number, by: number): Cut | null {
  if (Math.abs(by - ay) < JUMP) return null;
  let lo = 0, hi = 1, y0 = ay, y1 = by;
  for (let n = 0; n < 15; n++) { const t = (lo + hi) / 2, y = h(ax + (bx - ax) * t, az + (bz - az) * t); if (Math.abs(y - y0) > Math.abs(y1 - y)) { hi = t; y1 = y; } else { lo = t; y0 = y; } }
  if (Math.abs(y1 - y0) < JUMP) return null; // (steep, and no cliff)
  const t = hi < 1e-3 ? 0 : lo > 1 - 1e-3 ? 1 : (lo + hi) / 2; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, y0, y1 };
}

export function landTris(l: Land, put: (t: Tri) => void): void {
  const nx = Math.round((l.x1 - l.x0) / GRID), nz = Math.round((l.z1 - l.z0) / GRID), high = new Float64Array((nx + 1) * (nz + 1)), X = (i: number) => l.x0 + i * GRID, Z = (k: number) => l.z0 + k * GRID;
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) high[i * (nz + 1) + k] = l.height(X(i), Z(k));
  const at = (i: number, k: number): number[] => [X(i), high[i * (nz + 1) + k], Z(k)], cuts = new Map<number, Cut | null>();
  /** the jump on the line from a point to the next in x, or in z: looked for once, so both squares beside it are cut at the same place */
  const cut = (i: number, k: number, inX: boolean): Cut | null => { const key = (i * (nz + 1) + k) * 2 + (inX ? 1 : 0); let c = cuts.get(key); if (c === undefined) { const a = at(i, k), b = inX ? at(i + 1, k) : at(i, k + 1); cuts.set(key, (c = jump(l.height, a[0], a[2], a[1], b[0], b[2], b[1]))); } return c; };
  // (a triangle of no size: a cut that falls on a corner)
  const tri = (a: number[], b: number[], c: number[]): void => { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; if (Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) > 1e-6) put([a, b, c]); };
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    // round the square, so that its top is seen from above: corner, side, corner, side
    const corners = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], sides = [cut(i, k, false), cut(i, k + 1, true), cut(i + 1, k, false), cut(i, k, true)], back = [false, false, true, true], n = sides.filter(Boolean).length;
    if (!n) { put([corners[0], corners[1], corners[3]]); put([corners[3], corners[1], corners[2]]); continue; }
    // the edge of the square in pieces, one from each cut to the next, each on its own side of the cliff
    const arcs: number[][][] = [], where: Cut[] = []; const first: number[][] = []; let now = first;
    for (let s = 0; s < 4; s++) { now.push(corners[s]); const c = sides[s]; if (!c) continue; const [y, then] = back[s] ? [c.y1, c.y0] : [c.y0, c.y1]; now.push([c.x, y, c.z]); arcs.push(now); where.push(c); now = [[c.x, then, c.z]]; }
    arcs[0] = [...now, ...first];
    // the place all pieces meet at: with two cuts straight across from one to the other, or by the cliff's corner when it has one here; else the middle
    const own = (a: number[][]): number => (a[0][1] + a[a.length - 1][1]) / 2; let hub: number[] | null = null;
    if (n === 2) {
      const [p, q] = where, small = arcs.findIndex((a) => a.length === 3);
      if (small >= 0) { // (it cuts off one corner of the square: along its sides, or across?)
        const c = arcs[small][1], corner = [p.x === c[0] ? q.x : p.x, p.z === c[2] ? q.z : p.z], y = l.height((corner[0] + (p.x + q.x) / 2) / 2, (corner[1] + (p.z + q.z) / 2) / 2);
        if (Math.abs(y - own(arcs[small])) < Math.abs(y - own(arcs[1 - small]))) hub = corner;
      }
    } else hub = [X(i) + GRID / 2, Z(k) + GRID / 2];
    const hubs = arcs.map((a, m) => (hub ? [hub[0], n === 1 ? l.height(hub[0], hub[1]) : own(a), hub[1]] : m ? a[0] : a[a.length - 1]));
    arcs.forEach((a, m) => {
      for (let s = 0; s + 1 < a.length; s++) tri(hubs[m], a[s], a[s + 1]);
      // the upright face, from the cut to the hub
      const next = (m + 1) % n, end = a[a.length - 1], start = arcs[next][0]; tri(hubs[m], end, start); tri(hubs[m], start, hubs[next]);
    });
  }
}

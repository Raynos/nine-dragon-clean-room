// What stands in the way of light and rain: plain upright boxes in one flat array, and a coarse index to find those near a
// place. A turned box is cut into short upright ones, so that everything after this may forget about turning.
export interface Turned { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { x: number; y: number; z: number; w: number }; /** or only turned in the plan, as three.js turns about y; `rot` goes before it */ yaw?: number }

/** m: the side of one square of the index */
const STEP = 8;
/** m: a turned box is cut this short */
const CUT = 1;

export class Boxes {
  /** six numbers a box: low x, y, z and high x, y, z */
  readonly at: Float32Array;
  readonly count: number;
  private readonly index = new Map<number, number[]>();
  private readonly seen: Uint32Array;
  private turn = 0;

  constructor(at: Float32Array | readonly number[]) {
    this.at = at instanceof Float32Array ? at : Float32Array.from(at); this.count = this.at.length / 6; this.seen = new Uint32Array(this.count);
    for (let n = 0; n < this.count; n++) {
      const o = n * 6, a = this.at, [i0, j0, k0, i1, j1, k1] = [0, 1, 2, 3, 4, 5].map((q) => Math.floor(a[o + q] / STEP));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const key = Boxes.key(i, j, k), l = this.index.get(key); if (l) l.push(n); else this.index.set(key, [n]); }
    }
  }
  private static key(i: number, j: number, k: number): number { return ((i + 512) * 1024 + j + 512) * 1024 + k + 512; }

  /** every box that touches this space, once each */
  near(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
    const out: number[] = [], a = this.at, turn = ++this.turn, f = (v: number): number => Math.floor(v / STEP);
    for (let i = f(x0); i <= f(x1); i++) for (let j = f(y0); j <= f(y1); j++) for (let k = f(z0); k <= f(z1); k++) for (const n of this.index.get(Boxes.key(i, j, k)) ?? []) {
      if (this.seen[n] === turn) continue; this.seen[n] = turn;
      const o = n * 6; if (a[o] <= x1 && a[o + 3] >= x0 && a[o + 1] <= y1 && a[o + 4] >= y0 && a[o + 2] <= z1 && a[o + 5] >= z0) out.push(n);
    }
    return out;
  }

  /** how far a ray gets, at most `far`. A box it starts in does not count: a lamp may be sunk in its wall. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, among?: readonly number[]): number {
    const a = this.at, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    const list = among ?? this.near(Math.min(x, x + dx * far), Math.min(y, y + dy * far), Math.min(z, z + dz * far), Math.max(x, x + dx * far), Math.max(y, y + dy * far), Math.max(z, z + dz * far));
    let best = far;
    for (let q = 0; q < list.length; q++) {
      const o = list[q] * 6;
      let t0 = (a[o] - x) * ix, t1 = (a[o + 3] - x) * ix; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
      let u0 = (a[o + 1] - y) * iy, u1 = (a[o + 4] - y) * iy; if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) continue;
      u0 = (a[o + 2] - z) * iz; u1 = (a[o + 5] - z) * iz; if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1;
      if (t0 <= t1 && t0 > 0 && t0 < best) best = t0;
    }
    return best;
  }
}

/** what became of some solids that came together: their boxes one after the other, and where each solid's begin */
interface Kept { at: Float32Array; from: Uint32Array }
/** so many solids share one of them: a list for each would be mostly the lists themselves */
const TOGETHER = 512;
/** What became of a solid: whose list, and which in it. A city has 95,000, and when a part of it comes in all of them are asked for again. It goes when the solids go */
const known = new WeakMap<Turned, { of: Kept; no: number }>();
/** Solids of any turn as upright boxes, six numbers each. A solid that has been here must not be changed afterwards: make another */
export function upright(solids: readonly Turned[]): Float32Array {
  const fresh = solids.filter((s) => !known.has(s));
  for (let i = 0; i < fresh.length; i += TOGETHER) {
    const some = fresh.slice(i, i + TOGETHER), from = new Uint32Array(some.length + 1), all: number[] = [], of: Kept = { at: new Float32Array(0), from };
    some.forEach((s, no) => { cut(s, all); from[no + 1] = all.length; known.set(s, { of, no }); });
    of.at = new Float32Array(all);
  }
  const where = solids.map((s) => known.get(s)!); let n = 0; for (const { of, no } of where) n += of.from[no + 1]! - of.from[no]!;
  const out = new Float32Array(n); let to = 0;
  for (const { of: { at, from }, no } of where) for (let i = from[no]!, end = from[no + 1]!; i < end; i++) out[to++] = at[i]!;
  return out;
}
/** the upright boxes of one solid, put on the end of `out` */
function cut({ x, y, z, hx, hy, hz, yaw = 0, rot = yaw ? { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } : undefined }: Turned, out: number[]): void {
  if (!rot || (Math.abs(rot.x) < 1e-4 && Math.abs(rot.y) < 1e-4 && Math.abs(rot.z) < 1e-4)) { out.push(x - hx, y - hy, z - hz, x + hx, y + hy, z + hz); return; }
  const { x: a, y: b, z: c, w } = rot, m = [1 - 2 * (b * b + c * c), 2 * (a * b + w * c), 2 * (a * c - w * b), 2 * (a * b - w * c), 1 - 2 * (a * a + c * c), 2 * (b * c + w * a), 2 * (a * c + w * b), 2 * (b * c - w * a), 1 - 2 * (a * a + b * b)];
  // (a side that lies along an axis again needs no cutting: a house at a quarter turn stays one box, one turned in the plan is cut in the plan only)
  const cuts = [hx, hy, hz].map((h, t) => (Math.max(Math.abs(m[t * 3]), Math.abs(m[t * 3 + 1]), Math.abs(m[t * 3 + 2])) > 0.99999 ? 1 : Math.min(64, Math.max(1, Math.ceil((h * 2) / CUT))))), h = [hx / cuts[0], hy / cuts[1], hz / cuts[2]];
  // (a piece is drawn in a little, so that a thin wall at 45 degrees does not grow fat; at a quarter turn not at all, or light came through between the pieces)
  const e = [0, 1, 2].map((k) => (Math.abs(m[k]) * h[0] + Math.abs(m[3 + k]) * h[1] + Math.abs(m[6 + k]) * h[2]) * (1 - 0.2 * Math.min(1, Math.max(0, Math.abs(m[k]) + Math.abs(m[3 + k]) + Math.abs(m[6 + k]) - 1) / 0.414)));
  for (let i = 0; i < cuts[0]; i++) for (let j = 0; j < cuts[1]; j++) for (let k = 0; k < cuts[2]; k++) {
    const p = [(2 * i + 1) * h[0] - hx, (2 * j + 1) * h[1] - hy, (2 * k + 1) * h[2] - hz], q = [0, 1, 2].map((t) => p[0] * m[t] + p[1] * m[3 + t] + p[2] * m[6 + t]);
    out.push(x + q[0] - e[0], y + q[1] - e[1], z + q[2] - e[2], x + q[0] + e[0], y + q[1] + e[1], z + q[2] + e[2]);
  }
}

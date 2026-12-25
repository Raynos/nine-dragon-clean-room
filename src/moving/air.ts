// The city's free air, for whatever flies or hangs in it: a cube of cells of 1 m, each of them solid or so many metres from the next solid one, and ways through it.
// Only the tool that lays the ways uses it (./bake.ts, tools/zone/moving.mjs): 125 MB, and nothing of it reaches a page.
export interface Stone { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { x: number; y: number; z: number; w: number } }
export type P3 = readonly [x: number, y: number, z: number];
const N = 500, HALF = 250, /** m, further is not told apart */ MOST = 14;
export class Air {
  /** 0 solid, else metres to the next solid cell in any direction, also slantwise: a cube that is free, and so a ball too */ readonly far: Uint8Array;
  constructor(far?: Uint8Array) { this.far = far ?? new Uint8Array(N * N * N).fill(MOST); }
  static at(x: number, y: number, z: number): number { const i = Math.floor(x + HALF), j = Math.floor(y), k = Math.floor(z + HALF); return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N ? -1 : (j * N + k) * N + i; }
  /** how free it is there; outside the cube: not at all */ clear(x: number, y: number, z: number): number { const i = Air.at(x, y, z); return i < 0 ? 0 : this.far[i]!; }
  /** `grow`: m that every solid is thicker all round, so that no thin board slips between two middles */
  fill(all: Iterable<Stone>, grow = 0.5): void {
    for (const { x, y, z, hx, hy, hz, rot } of all) {
      const { x: a, y: b, z: c, w } = rot ?? { x: 0, y: 0, z: 0, w: 1 };
      // the box's own axes, in the city's
      const ux = 1 - 2 * (b * b + c * c), uy = 2 * (a * b + c * w), uz = 2 * (a * c - b * w), vx = 2 * (a * b - c * w), vy = 1 - 2 * (a * a + c * c), vz = 2 * (b * c + a * w), wx = 2 * (a * c + b * w), wy = 2 * (b * c - a * w), wz = 1 - 2 * (a * a + b * b);
      const X = hx + grow, Y = hy + grow, Z = hz + grow, n = Math.abs, rx = n(ux) * X + n(vx) * Y + n(wx) * Z, ry = n(uy) * X + n(vy) * Y + n(wy) * Z, rz = n(uz) * X + n(vz) * Y + n(wz) * Z, lo = (v: number): number => Math.max(0, Math.floor(v)), hi = (v: number): number => Math.min(N - 1, Math.floor(v));
      for (let j = lo(y - ry); j <= hi(y + ry); j++) for (let k = lo(z - rz + HALF); k <= hi(z + rz + HALF); k++) for (let i = lo(x - rx + HALF); i <= hi(x + rx + HALF); i++) {
        const dx = i + .5 - HALF - x, dy = j + .5 - y, dz = k + .5 - HALF - z; if (n(dx * ux + dy * uy + dz * uz) <= X && n(dx * vx + dy * vy + dz * vz) <= Y && n(dx * wx + dy * wy + dz * wz) <= Z) this.far[(j * N + k) * N + i] = 0;
      }
    }
  }
  /** everything under this height at a place is rock */
  land(height: (x: number, z: number) => number): void { for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const top = Math.min(N, Math.ceil(height(i + .5 - HALF, k + .5 - HALF))); for (let j = 0; j < top; j++) this.far[(j * N + k) * N + i] = 0; } }
  /** once all of it is in: how far each cell is from the next solid one, there and back over the cube */
  measures(): void {
    const { far } = this, A = N * N; const near: number[] = [];
    for (let j = -1; j <= 0; j++) for (let k = -1; k <= (j < 0 ? 1 : 0); k++) for (let i = -1; i <= (j < 0 || k < 0 ? 1 : -1); i++) near.push(j * A + k * N + i);
    for (let i = 0; i < far.length; i++) { let v = far[i]!; if (!v) continue; const x = i % N, z = Math.floor(i / N) % N; if (x === 0 || z === 0 || x === N - 1 || z === N - 1 || i < A) { far[i] = Math.min(v, 1); continue; } for (const d of near) { const o = far[i + d]! + 1; if (o < v) v = o; } far[i] = v; }
    for (let i = far.length - 1; i >= 0; i--) { let v = far[i]!; if (!v) continue; const x = i % N, z = Math.floor(i / N) % N; if (x === 0 || z === 0 || x === N - 1 || z === N - 1 || i >= far.length - A) continue; for (const d of near) { const o = far[i - d]! + 1; if (o < v) v = o; } far[i] = v; }
  }
  /** nothing solid within `r` m along the whole of this line */
  line(a: P3, b: P3, r: number): boolean { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .5)); for (let i = 0; i <= n; i++) { const t = i / n; if (this.clear(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t) < r) return false; } return true; }
  /** The first floor under a place, at most `deep` m lower; null: none */
  floor(x: number, y: number, z: number, deep: number): number | null { for (let j = Math.floor(y); j >= y - deep && j >= 0; j--) if (!this.clear(x, j + .5, z)) return j + 1; return null; }
  roof(x: number, y: number, z: number, high: number): number | null { for (let j = Math.floor(y); j <= y + high && j < N; j++) if (!this.clear(x, j + .5, z)) return j; return null; }

  /** A way from a to b that keeps `r` m from everything, on nodes `step` m apart, and rather through the middle of the air than along its walls. null: none that costs less than `most` nodes */
  way(a: P3, b: P3, r: number, step: number, most = 60_000): P3[] | null {
    const near = (p: P3): [number, number, number] => [Math.round(p[0] / step), Math.round(p[1] / step), Math.round(p[2] / step)], S = near(a), E = near(b), W = Math.ceil(2 * HALF / step) + 2, H = W >> 1, id = (x: number, y: number, z: number): number => ((y * W) + z + H) * W + x + H;
    const free = (x: number, y: number, z: number): number => this.clear(x * step, y * step, z * step), g = new Map<number, number>(), from = new Map<number, number>(), end = id(...E), heap: [number, number, number, number, number][] = [];
    if (free(...S) < r || free(...E) < r) return null;
    const put = (e: [number, number, number, number, number]): void => { let i = heap.push(e) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p]![0] <= heap[i]![0]) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p; } };
    const take = (): [number, number, number, number, number] => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, k = l + 1; let m = i; if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l; if (k < heap.length && heap[k]![0] < heap[m]![0]) m = k; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m; } } return top; };
    const left = (x: number, y: number, z: number): number => Math.hypot(x - E[0], y - E[1], z - E[2]); g.set(id(...S), 0); put([left(...S), ...S, 0]); let seen = 0;
    while (heap.length) {
      const [, x, y, z, was] = take(), me = id(x, y, z); if (was > g.get(me)! + 1e-6) continue; if (++seen > most) return null;
      if (me === end) { const out: P3[] = []; for (let c: number | undefined = me; c !== undefined; c = from.get(c)) { const k = c % W - H, l = Math.floor(c / W); out.push([k * step, Math.floor(l / W) * step, (l % W - H) * step]); } out.reverse(); out[0] = a; out[out.length - 1] = b; return out; }
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy && !dz) continue; const X = x + dx, Y = y + dy, Z = z + dz, f = free(X, Y, Z); if (f < r) continue; if (!this.line([x * step, y * step, z * step], [X * step, Y * step, Z * step], r)) continue;
        const c = was + Math.hypot(dx, dy * 1.3, dz) * (1 + 1.6 / Math.max(1, f - r + 1)), k = id(X, Y, Z); if (c < (g.get(k) ?? Infinity) - 1e-6) { g.set(k, c); from.set(k, me); put([c + left(X, Y, Z), X, Y, Z, c]); }
      }
    }
    return null;
  }
  /** Its corners rounded as far as the air allows, and then `many` points the same way apart */
  smooth(way: readonly P3[], r: number, many: number, round = false): P3[] {
    let p = even(way, Math.max(many, 48), round); const ends = round ? 0 : 1;
    for (let turn = 0; turn < (round ? 160 : 60); turn++) { if (round && turn >= 40 && turn % 20 === 0 && sharpest(even(p, many, true)) < 22) break; const q = p.slice(); for (let i = ends; i < p.length - ends; i++) { const a = p[(i + p.length - 1) % p.length]!, b = p[i]!, c = p[(i + 1) % p.length]!, m: P3 = [b[0] * .4 + (a[0] + c[0]) * .3, b[1] * .4 + (a[1] + c[1]) * .3, b[2] * .4 + (a[2] + c[2]) * .3]; if (this.line(q[(i + p.length - 1) % p.length]!, m, r) && this.line(m, c, r)) q[i] = m; } p = q; }
    return even(p, many, round);
  }
}
/** the sharpest turn of a round, degrees from one leg to the next, and up or down as well */
export function sharpest(way: readonly P3[]): number { let most = 0; const n = way.length, leg = (i: number): P3 => { const a = way[i % n]!, b = way[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }; for (let i = 0; i < n; i++) { const a = leg(i), b = leg(i + 1); most = Math.max(most, Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI); } return most; }
/** the same line in `many` points, each as far from the next as any other. `round`: it closes on itself, and its end is its beginning */
export function even(way: readonly P3[], many: number, round = false): P3[] {
  const all = round ? [...way, way[0]!] : way, long = [0]; for (let i = 1; i < all.length; i++) long.push(long[i - 1]! + Math.hypot(all[i]![0] - all[i - 1]![0], all[i]![1] - all[i - 1]![1], all[i]![2] - all[i - 1]![2]));
  const whole = long.at(-1)!, out: P3[] = []; let k = 1; for (let i = 0; i < many; i++) { const s = whole * i / (round ? many : many - 1); while (k < all.length - 1 && long[k]! < s) k++; const a = all[k - 1]!, b = all[k]!, t = Math.min(1, Math.max(0, (s - long[k - 1]!) / Math.max(1e-6, long[k]! - long[k - 1]!))); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
  return out;
}
export const lengthOf = (way: readonly P3[], round = false): number => { let n = 0; for (let i = round ? 0 : 1; i < way.length; i++) { const a = way[(i + way.length - 1) % way.length]!, b = way[i]!; n += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); } return n; };

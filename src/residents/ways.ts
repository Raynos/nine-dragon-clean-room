// The ways through a part of the city: points with a name, and what leads from one to the next. Over stairs too: a point has its height.
import type { Vec } from '../core/hook';
import { endless } from '../core/ends';

/** more than the city has places to walk by */ const TURNS = 100_000;

/** x, y, z, and how far beside it there is still room to walk (m; a door has none) */
export type Point = readonly [x: number, y: number, z: number, beside?: number];
export interface Net { points: Readonly<Record<string, Point>>; links: readonly (readonly [string, string])[] }

export const vec = (p: Point): Vec => ({ x: p[0], y: p[1], z: p[2] });
const between = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class Ways {
  private readonly next = new Map<string, string[]>();
  private readonly found = new Map<string, readonly string[] | null>();
  constructor(readonly net: Net) {
    for (const [a, b] of net.links) { this.near(a).push(b); this.near(b).push(a); }
  }
  private near(a: string): string[] { let n = this.next.get(a); if (!n) this.next.set(a, (n = [])); return n; }
  /** The shortest way, both ends with it. Looked for once: many go the same way every day */
  path(a: string, b: string): readonly string[] | null {
    const key = `${a}>${b}`, had = this.found.get(key);
    if (had !== undefined) return had;
    const back = this.found.get(`${b}>${a}`);
    let out: readonly string[] | null = null;
    if (back !== undefined) out = back && [...back].reverse();
    else if (this.net.points[a] && this.net.points[b]) out = this.search(a, b);
    this.found.set(key, out);
    return out;
  }
  /** those that lead towards the goal first */
  private search(a: string, b: string): string[] | null {
    const { points } = this.net, goal = points[b], far = new Map([[a, 0]]), from = new Map<string, string>(), done = new Set<string>(), heap: [number, string][] = [[between(points[a], goal), a]];
    const up = (i: number): void => { while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= heap[i][0]) return; [heap[u], heap[i]] = [heap[i], heap[u]]; i = u; } };
    const down = (): void => { for (let i = 0; ;) { let k = 2 * i + 1; if (k >= heap.length) return; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) return; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } };
    let turns = 0; while (heap.length) {
      if (++turns > TURNS) { endless('a resident\'s way', TURNS); return null; } const at = heap[0][1], last = heap.pop()!; if (heap.length) { heap[0] = last; down(); }
      if (at === b) { const out = [b]; while (out[0] !== a && out.length <= TURNS) out.unshift(from.get(out[0])!); if (out.length > TURNS) { endless('the places on a resident\'s way', TURNS); return null; } return out; }
      if (done.has(at)) continue;
      done.add(at);
      for (const n of this.next.get(at) ?? []) { const d = far.get(at)! + between(points[at], points[n]); if (d < (far.get(n) ?? Infinity)) { far.set(n, d); from.set(n, at); heap.push([d + between(points[n], goal), n]); up(heap.length - 1); } }
    }
    return null;
  }
}

/** A line somebody walks. Whoever keeps `side` metres to the right of the middle does it where there is room */
export class Track {
  readonly at: Vec[] = []; private readonly upTo: number[] = [0];
  constructor(pts: readonly Point[], side = 0) {
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, off = Math.min(side, p[3] ?? 0);
      this.at.push({ x: p[0] - (dz / l) * off, y: p[1], z: p[2] + (dx / l) * off });
      if (i) { const c = this.at[i - 1], d = this.at[i]; this.upTo.push(this.upTo[i - 1] + Math.hypot(d.x - c.x, d.y - c.y, d.z - c.z)); }
    });
  }
  get length(): number { return this.upTo[this.upTo.length - 1]; }
  /** how steep the piece was that was asked for last: metres up for each metre walked */
  steep = 0;
  /** so far along it: into `out`. What comes back is the way he faces, or null where it has no length */
  along(s: number, out: Vec): number | null {
    const { at, upTo } = this;
    let i = 1; while (i < upTo.length - 1 && upTo[i] < s) i++;
    if (at.length < 2) { Object.assign(out, at[0]); return null; }
    const a = at[i - 1], b = at[i], l = upTo[i] - upTo[i - 1], k = l > 0 ? Math.max(0, Math.min(1, (s - upTo[i - 1]) / l)) : 1;
    this.steep = l > 0 ? (b.y - a.y) / l : 0;
    out.x = a.x + (b.x - a.x) * k; out.y = a.y + (b.y - a.y) * k; out.z = a.z + (b.z - a.z) * k;
    return Math.hypot(b.x - a.x, b.z - a.z) > 1e-6 ? Math.atan2(b.x - a.x, b.z - a.z) : null;
  }
}

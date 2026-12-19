// What can be said of a hand-built place by going over all of it: where a body can be, where it can stand, and
// from which of those spots there is a way home. Built on the same colliders and the same hero as the game.
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { bodyBlocked } from '../../src/core/safe-ground';
import { M } from '../../src/metrics';
import type { Build, P3 } from '../../src/places/build';

export interface Spot { x: number; y: number; z: number; /** can get home from here */ home: boolean; /** hook, walk, jump and fall from here */ to: number[] }
const DROP_LOOK = 90;

export class Survey {
  readonly spots: Spot[] = [];
  private readonly cols = new Map<number, number[]>();
  private readonly from = new Map<number, number>();
  private dims = [0, 0, 0];
  private constructor(readonly build: Build, readonly place: Place, readonly lo: P3, readonly hi: P3) {}

  static async of(build: Build, lo: P3, hi: P3): Promise<Survey> {
    const phys = await Physics.create();
    return new Survey(build, new Place(phys, build.geo({ x: 0, y: 0, z: 0 })), lo, hi);
  }
  private key(i: number, k: number): number { return i * 4096 + k; }
  clear(x: number, y: number, z: number): boolean { return !bodyBlocked(this.place.phys, x, y, z); }

  /** Every metre of air a body could float through from `from`, then every floor under it. */
  fill(from: P3): void {
    const n = [0, 1, 2].map((a) => Math.round(this.hi[a] - this.lo[a])), at = (i: number, j: number, k: number): number => (k * n[1] + j) * n[0] + i, seen = new Uint8Array(n[0] * n[1] * n[2]);
    const start = from.map((v, a) => Math.floor(v - this.lo[a])), todo = [start], mid = (q: number[]): P3 => [this.lo[0] + q[0] + 0.5, this.lo[1] + q[1] + 0.3, this.lo[2] + q[2] + 0.5];
    seen[at(start[0], start[1], start[2])] = 2; this.dims = n;
    for (let head = 0; head < todo.length; head++) {
      const q = todo[head];
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
        const r = [q[0] + a, q[1] + b, q[2] + c];
        if (r.some((v, i) => v < 0 || v >= n[i])) continue;
        const k = at(r[0], r[1], r[2]);
        if (seen[k]) continue;
        const [x, y, z] = mid(r);
        if (!this.clear(x, y, z)) { seen[k] = 1; continue; }
        // (the steps of the fill are a metre: a wall may stand between two clear spots)
        const [x0, y0, z0] = mid(q), hit = this.place.phys.cast(x0, y0 + 0.87, z0, a, b, c, 1);
        if (hit || [0.34, 0.67].some((t) => !this.clear(x0 + a * t, y0 + b * t, z0 + c * t))) continue;
        this.from.set(k, at(q[0], q[1], q[2]));
        seen[k] = 2; todo.push(r);
      }
    }
    for (let i = 0; i < n[0]; i++) for (let k = 0; k < n[2]; k++) {
      const list: number[] = [], x = this.lo[0] + i + 0.5, z = this.lo[2] + k + 0.5;
      for (let j = n[1] - 1; j >= 0; j--) {
        if (seen[at(i, j, k)] !== 2 || (j > 0 && seen[at(i, j - 1, k)] === 2)) continue;
        const top = this.lo[1] + j + 0.3 + 0.9, hit = this.place.phys.cast(x, top, z, 0, -1, 0, 3.2);
        if (!hit || hit.ny < 0.6) continue;
        const y = top - hit.t;
        if (!this.clear(x, y + 0.04, z)) continue;
        list.push(this.spots.length); this.spots.push({ x, y, z, home: false, to: [] });
      }
      if (list.length) this.cols.set(this.key(i, k), list);
    }
  }
  /** how the fill got to a spot, every few metres, last first: for finding a hole in a wall */
  trail(s: Spot, n = 40): string {
    const [nx, ny] = this.dims, at = (i: number, j: number, k: number): number => (k * ny + j) * nx + i, out: string[] = [];
    let j = Math.floor(s.y - this.lo[1]) - 1, key = -1;
    for (const i = Math.floor(s.x - this.lo[0]), k = Math.floor(s.z - this.lo[2]); key < 0 && j < Math.floor(s.y - this.lo[1]) + 3; j++) if (this.from.has(at(i, j, k))) key = at(i, j, k);
    for (let c = 0; key >= 0 && c < n; c++, key = this.from.get(key) ?? -1) out.push([this.lo[0] + (key % nx) + 0.5, this.lo[1] + (Math.floor(key / nx) % ny) + 0.3, this.lo[2] + Math.floor(key / nx / ny) + 0.5].map((v) => v.toFixed(0)).join(','));
    return out.join(' ');
  }
  near(p: P3, r = 1.6): number | null {
    let best: number | null = null, bd = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const s of this.cols.get(this.key(Math.floor(p[0] - this.lo[0]) + dx, Math.floor(p[2] - this.lo[2]) + dz)) ?? []) { const q = this.spots[s], d = Math.hypot(q.x - p[0], q.z - p[2]) + Math.abs(q.y - p[1]) * 1.5; if (d < bd && d < r + 1) { bd = d; best = s; } }
    return best;
  }
  /** Ways from spot to spot: a step, a jump up, a fall, a throw of the hook. */
  link(): void {
    const phys = this.place.phys, level = (x: number, y: number, z: number, dx: number, dz: number): boolean => [0.35, 0.65, 1].every((t) => this.clear(x + dx * t, y, z + dz * t));
    this.spots.forEach((s) => {
      const i = Math.floor(s.x - this.lo[0]), k = Math.floor(s.z - this.lo[2]);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const list = this.cols.get(this.key(i + dx, k + dz)) ?? [];
        for (const t of list) {
          const up = this.spots[t].y - s.y;
          if (up > M.designLedgeDoubleJump) continue;
          if (up > -0.6 && up <= 0.62) { if (level(s.x, Math.max(s.y, this.spots[t].y) + 0.12, s.z, dx, dz)) { s.to.push(t); continue; } }
          // over a rail or up a ledge: rise here, cross over, come down there. (a fall takes the first floor it meets)
          const over = [0.4, 1.15, 2, 3.2, 3.8].map((h) => Math.max(s.y, up > 0 ? this.spots[t].y : s.y) + h).find((y) => y - s.y <= 4 && level(s.x, y, s.z, dx, dz) && this.clear(s.x, (s.y + y) / 2, s.z) && this.clear(s.x, y, s.z));
          if (over === undefined) continue;
          const hit = phys.cast(this.spots[t].x, over + 0.9, this.spots[t].z, 0, -1, 0, DROP_LOOK);
          if (hit && Math.abs(over + 0.9 - hit.t - this.spots[t].y) < 0.6) s.to.push(t);
        }
      }
    });
    for (const a of this.build.anchors) {
      const land = this.near([a.land.x, a.land.y, a.land.z]);
      if (land === null) throw new Error(`${a.id}: nowhere to land`);
      for (const s of this.spots) {
        const e = { x: s.x, y: s.y + M.grappleFrom, z: s.z }, d = Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z);
        if (d < M.grappleMin || d > M.grappleRange || a.y < s.y) continue;
        if (!phys.cast(e.x, e.y, e.z, (a.x - e.x) / d, (a.y - e.y) / d, (a.z - e.z) / d, d - 0.35)) s.to.push(land);
      }
    }
  }
  /** a way the hero has been seen to walk, both directions: whatever the metre grid thinks of its steps */
  road(path: readonly P3[]): void {
    let last: number | null = null;
    for (let i = 1; i < path.length; i++) { const a = path[i - 1], c = path[i], n = Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2])); for (let k = 0; k <= n; k++) { const q = this.near([0, 1, 2].map((v) => a[v] + ((c[v] - a[v]) * k) / n) as unknown as P3, 0.6); if (q === null) continue; if (last !== null && last !== q) { this.spots[last].to.push(q); this.spots[q].to.push(last); } last = q; } }
  }
  /** marks every spot with a way to `to`; returns those without */
  homeward(to: P3): Spot[] {
    const back: number[][] = this.spots.map(() => []), home = this.near(to);
    if (home === null) throw new Error('home is no spot');
    this.spots.forEach((s, i) => { for (const t of s.to) back[t].push(i); });
    const todo = [home]; this.spots[home].home = true;
    while (todo.length) for (const i of back[todo.pop()!]) if (!this.spots[i].home) { this.spots[i].home = true; todo.push(i); }
    return this.spots.filter((s) => !s.home);
  }
  /** metres on foot (no hook, no jump) from one spot to all others */
  walks(from: P3): Float64Array {
    const d = new Float64Array(this.spots.length).fill(Infinity), a = this.near(from)!, rings: number[][] = [[a]];
    d[a] = 0;
    // (nearest first, by the metre)
    for (let m = 0; m < rings.length; m++) for (let n = 0; n < (rings[m]?.length ?? 0); n++) {
      const i = rings[m][n], s = this.spots[i]; if (Math.floor(d[i]) < m) continue;
      for (const t of s.to) { const q = this.spots[t], up = q.y - s.y, l = Math.hypot(q.x - s.x, up, q.z - s.z), e = d[i] + l; if (Math.abs(up) > 1 || l > 3 || d[t] <= e + 1e-6) continue; d[t] = e; (rings[Math.floor(e)] ??= []).push(t); }
    }
    return d;
  }
}
/** lumps of spots that hang together, biggest first, for a person to read */
export function lumps(list: readonly Spot[], more: (s: Spot) => string = () => ''): string[] {
  const left = new Set(list), out: { n: number; s: string }[] = [];
  for (const s of list) {
    if (!left.delete(s)) continue;
    const lump = [s];
    for (const a of lump) for (const b of left) if (Math.abs(a.x - b.x) < 2.1 && Math.abs(a.z - b.z) < 2.1 && Math.abs(a.y - b.y) < 1.2) { left.delete(b); lump.push(b); }
    const r = (f: (p: Spot) => number): string => `${Math.min(...lump.map(f)).toFixed(0)}..${Math.max(...lump.map(f)).toFixed(0)}`;
    out.push({ n: lump.length, s: `${lump.length} at x ${r((p) => p.x)}, y ${r((p) => p.y)}, z ${r((p) => p.z)} ${more(lump[0])}` });
  }
  return out.sort((a, b) => b.n - a.n).map((o) => o.s);
}

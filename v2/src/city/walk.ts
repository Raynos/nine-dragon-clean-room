/**
 * Walking the plan, in metres: the streets, places and Links as one net of
 * points, for route lengths, walking times and what a walker meets on the way.
 */
import { dist3, polyDist, pathLength, samplePath } from './geom';
import { isOpen, isRide, meets, opensOnto } from './graph';
import type { CityPlan, CityState, Link, Street, Vec3 } from './types';

interface Hop { readonly to: number; readonly len: number; readonly link?: Link }
export interface WalkPoint { readonly at: Vec3; readonly on: string }
export interface Walk {
  readonly length: number;
  readonly points: readonly WalkPoint[];
  /** The Links used, in order. */
  readonly links: readonly string[];
}

/** Nearest point of a path to p, as [metres along it, the point, distance]. */
function along(path: readonly Vec3[], p: Vec3): [number, Vec3, number] {
  let best: [number, Vec3, number] = [0, path[0], Infinity];
  let run = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], l = dist3(a, b);
    const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]) + (p[2] - a[2]) * (b[2] - a[2])) / (l * l))) : 0;
    const q: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const d = dist3(p, q);
    if (d < best[2]) best = [run + l * t, q, d];
    run += l;
  }
  return best;
}

export class WalkNet {
  readonly points: WalkPoint[] = [];
  private readonly out: Hop[][] = [];
  /** Street or Place id: its points. */
  private readonly of = new Map<string, number[]>();

  constructor(readonly plan: CityPlan, readonly state: CityState) {
    const stops = new Map<Street, [number, Vec3][]>();
    const add = (at: Vec3, on: string): number => {
      this.points.push({ at, on });
      this.out.push([]);
      this.of.set(on, [...(this.of.get(on) ?? []), this.points.length - 1]);
      return this.points.length - 1;
    };
    const join = (a: number, b: number): void => {
      const len = dist3(this.points[a].at, this.points[b].at);
      this.out[a].push({ to: b, len });
      this.out[b].push({ to: a, len });
    };
    const links = plan.links.filter((l) => !isRide(l) && isOpen(l, state));
    const ends = links.flatMap((l) => [l.a, l.b]);
    const touches: [string, Vec3][] = [];
    const crossings: [Street, Vec3, Street][] = [];
    for (const d of plan.districts) {
      for (const s of d.streets) {
        let run = 0;
        stops.set(s, s.path.map((p, i): [number, Vec3] => [run += i ? dist3(s.path[i - 1], p) : 0, p]));
        for (const e of ends) if (e.on === s.id) stops.get(s)!.push(along(s.path, e.at).slice(0, 2) as [number, Vec3]);
        for (const p of d.places) if (opensOnto(s, p)) {
          const on = samplePath(s.path, 1).filter((v) => Math.abs(v[1] - p.y) <= 1 && polyDist(p.poly, v[0], v[2]) <= 1);
          for (const v of [on[0], on[on.length - 1]]) { stops.get(s)!.push(along(s.path, v).slice(0, 2) as [number, Vec3]); touches.push([p.id, v]); }
        }
      }
      d.streets.forEach((s, i) => {
        for (const t of d.streets.slice(i + 1)) if (meets(s, t)) {
          for (const [u, v] of [[s, t], [t, s]]) for (const p of u.path) {
            const [m, q, off] = along(v.path, p);
            if (off < 0.75) { stops.get(v)!.push([m, q]); crossings.push([u, p, v]); }
          }
        }
      });
    }
    for (const [s, list] of stops) {
      let last = -1;
      for (const [, p] of list.sort((a, b) => a[0] - b[0])) {
        if (last >= 0 && dist3(this.points[last].at, p) < 0.05) continue;
        const k = add(p, s.id);
        if (last >= 0) join(last, k);
        last = k;
      }
    }
    for (const [u, p, v] of crossings) join(this.near(u.id, p), this.near(v.id, p));
    for (const d of plan.districts) for (const pl of d.places) {
      const n = pl.poly.length;
      add([pl.poly.reduce((s, p) => s + p[0], 0) / n, pl.y, pl.poly.reduce((s, p) => s + p[1], 0) / n], pl.id);
      for (const e of ends) if (e.on === pl.id) add(e.at, pl.id);
      for (const [id, p] of touches) if (id === pl.id) add(p, pl.id);
      const ids = this.of.get(pl.id)!;
      ids.forEach((a, i) => { for (const b of ids.slice(i + 1)) join(a, b); });
      for (const [id, p] of touches) if (id === pl.id) {
        for (const s of d.streets) if (along(s.path, p)[2] < 0.1) join(this.near(pl.id, p), this.near(s.id, p));
      }
    }
    for (const l of links) {
      const a = this.near(l.a.on, l.a.at), b = this.near(l.b.on, l.b.at), len = pathLength(l.path);
      if (l.way !== 'down') this.out[a].push({ to: b, len, link: l });
      if (l.way !== 'up') this.out[b].push({ to: a, len, link: l });
    }
  }

  /** The point of a street or place nearest `at`. */
  near(on: string, at: Vec3): number {
    return this.of.get(on)!.reduce((best, k) => (dist3(this.points[k].at, at) < dist3(this.points[best].at, at) ? k : best));
  }

  /** Choices at a point: other ways on than straight along. */
  exits(k: number): number {
    const at = this.points[k].at;
    const here = this.points.flatMap((p, i) => (dist3(p.at, at) < 1.5 ? [i] : []));
    return new Set(here.flatMap((i) => this.out[i].filter((h) => h.len > 1.5).map((h) => h.to))).size;
  }

  /** The shortest way on foot, or null. `allow` may shut ground off. */
  walk(from: number, to: number, allow: (p: WalkPoint) => boolean = () => true, use: (l: Link) => boolean = () => true): Walk | null {
    const best = new Float64Array(this.points.length).fill(Infinity);
    const prev = new Map<number, { k: number; link?: Link }>();
    const open = new Set([from]);
    best[from] = 0;
    while (open.size) {
      let k = -1;
      for (const i of open) if (k < 0 || best[i] < best[k]) k = i;
      if (k === to) break;
      open.delete(k);
      for (const h of this.out[k]) {
        if (best[k] + h.len >= best[h.to] || !allow(this.points[h.to]) || (h.link && !use(h.link))) continue;
        best[h.to] = best[k] + h.len;
        prev.set(h.to, { k, link: h.link });
        open.add(h.to);
      }
    }
    if (best[to] === Infinity) return null;
    const points: WalkPoint[] = [this.points[to]], links: string[] = [];
    for (let k = to; k !== from;) {
      const p = prev.get(k)!;
      if (p.link) {
        links.unshift(p.link.id);
        const mid = p.link.path.slice(1, -1);
        if (dist3(this.points[k].at, p.link.b.at) < dist3(this.points[k].at, p.link.a.at)) mid.reverse();
        for (const at of mid) points.unshift({ at, on: p.link.id });
      }
      k = p.k;
      points.unshift(this.points[k]);
    }
    return { length: best[to], points, links };
  }
}

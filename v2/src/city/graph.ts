/**
 * The city as a graph of streets: nodes are Streets and Places, edges are the
 * junctions between them and the Links. This is what the no-traps test walks.
 */
import { dist3, polyDist, samplePath, segDist } from './geom';
import type { CityPlan, CityState, DistrictId, Link, Place, Street } from './types';

/** Rides carry the hero but never count towards the no-traps rule. */
export const isRide = (l: Link): boolean => l.kind === 'lift' || l.kind === 'cable-car' || l.kind === 'train';

export const isOpen = (l: Link, s: CityState): boolean => l.needs.every((n) => s[n]);

/** True when two streets of one District meet. */
export function meets(a: Street, b: Street): boolean {
  const touch = (s: Street, t: Street): boolean => s.path.some((p) =>
    t.path.some((q, i) => i + 1 < t.path.length ? segDist(p, q, t.path[i + 1]) < 0.75 : dist3(p, q) < 0.75));
  return touch(a, b) || touch(b, a);
}

/** True when a street runs onto a place. */
export const opensOnto = (s: Street, p: Place): boolean =>
  samplePath(s.path, 2).some((v) => Math.abs(v[1] - p.y) <= 1 && polyDist(p.poly, v[0], v[2]) <= 1);

export class CityGraph {
  readonly nodes: readonly string[];
  readonly district = new Map<string, DistrictId>();
  private readonly walks = new Map<string, string[]>();

  constructor(readonly plan: CityPlan) {
    const nodes: string[] = [];
    for (const d of plan.districts) {
      for (const n of [...d.streets, ...d.places]) {
        nodes.push(n.id);
        this.district.set(n.id, d.id);
        this.walks.set(n.id, []);
      }
      const join = (a: string, b: string): void => { this.walks.get(a)!.push(b); this.walks.get(b)!.push(a); };
      d.streets.forEach((s, i) => {
        for (const t of d.streets.slice(i + 1)) if (meets(s, t)) join(s.id, t.id);
        for (const p of d.places) if (opensOnto(s, p)) join(s.id, p.id);
      });
    }
    this.nodes = nodes;
  }

  /** Everything the hero can walk, climb, glide or drop to from `start`. */
  reach(start: string, state: CityState, opts: { rides?: boolean; reverse?: boolean; without?: string } = {}): Map<string, string> {
    const out = new Map<string, string[]>();
    const edge = (a: string, b: string): void => {
      const [from, to] = opts.reverse ? [b, a] : [a, b];
      out.set(from, [...(out.get(from) ?? []), to]);
    };
    for (const l of this.plan.links) {
      if (l.id === opts.without || !isOpen(l, state) || (isRide(l) && !opts.rides)) continue;
      if (l.way !== 'down') edge(l.a.on, l.b.on);
      if (l.way !== 'up') edge(l.b.on, l.a.on);
    }
    const from = new Map<string, string>([[start, '']]);
    const queue = [start];
    for (const n of queue) {
      for (const m of [...this.walks.get(n)!, ...(out.get(n) ?? [])]) {
        if (!from.has(m)) { from.set(m, n); queue.push(m); }
      }
    }
    return from;
  }

  /** Streets that cannot be reached from `start`, or cannot get back to it. */
  traps(start: string, state: CityState, without?: string): string[] {
    const there = this.reach(start, state, { without });
    const back = this.reach(start, state, { reverse: true, without });
    return this.nodes.filter((n) => !there.has(n) || !back.has(n));
  }
}

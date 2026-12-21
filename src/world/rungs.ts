/**
 * Ladders and hook climbs as chains of hooks: every step of a climb is one throw from a place to stand to a
 * place to stand, never more than HOP m up. The last one comes out through a hatch at the side of the street.
 */
import { dist3, inPoly } from '../city/geom';
import type { CityPlan, Condition, Link, Street, Vec3 } from '../city/types';

export interface Rung {
  readonly id: string;
  readonly link: string;
  readonly needs: readonly Condition[];
  /** Where the throw is made from, and where it lands. */
  readonly from: Vec3;
  readonly land: Vec3;
  /** In plan, from the landing out over the drop the rope comes up. */
  readonly out: readonly [x: number, z: number];
  /** The last rung lands on the street itself, beside its hatch. */
  readonly last: boolean;
  /** Thrown from this net, so only while it hangs. */
  readonly net?: string;
}
/** A hole in a street's paving that a climb comes up through. */
export interface Hatch { readonly at: Vec3; readonly r: number; /** a lid lies on it until the story meets these */ readonly needs: readonly Condition[] }
export interface Climbs { readonly rungs: readonly Rung[]; readonly hatches: readonly Hatch[]; readonly shafts: readonly (readonly [Vec3, Vec3])[] }

/** Most height for one throw: a third of the rope to spare. */
const HOP = 10.4;
export const HATCH = 1.9;

export function climbs(plan: CityPlan): Climbs {
  const rungs: Rung[] = [], hatches: Hatch[] = [], shafts: [Vec3, Vec3][] = [];
  const streets = new Map(plan.districts.flatMap((d) => d.streets.map((s): [string, Street] => [s.id, s])));
  const chain = (id: string, path: readonly Vec3[], on: string, needs: readonly Condition[], net?: string): void => {
    const top = path[path.length - 1], before = path[path.length - 2];
    const side = outwards(streets.get(on), top, before);
    const s = streets.get(on), reach = s ? s.width / 2 + HATCH - 0.4 : 2.6; // (beside the paving: who keeps to the street walks by)
    const hatch: Vec3 = [top[0] + side[0] * reach, top[1], top[2] + side[1] * reach];
    hatches.push({ at: hatch, r: HATCH, needs });
    const line: Vec3[] = [...path.slice(0, -1), hatch];
    const stops: Vec3[] = [line[0]];
    line.slice(1).forEach((b, i) => {
      const a = line[i], n = Math.max(1, Math.ceil((b[1] - a[1]) / HOP), Math.ceil(dist3(a, b) / 12.5));
      shafts.push([a, b]);
      for (let k = 1; k <= n; k++) stops.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n]);
    });
    stops.slice(1).forEach((land, i) => {
      const from = stops[i], last = i + 2 === stops.length;
      const dx = from[0] - land[0], dz = from[2] - land[2], l = Math.hypot(dx, dz);
      // straight overhead: out to alternate sides, so no ledge hangs over the throw to it
      const out: [number, number] = last ? side : l > 2.2 ? [dx / l, dz / l] : i % 2 ? [-side[1], side[0]] : [side[1], -side[0]];
      rungs.push({ id: `${id}/rung-${i}`, link: id, needs, from, land, out, last, ...(net && i === 0 ? { net } : {}) });
    });
  };
  for (const l of plan.links) if (l.kind === 'ladder' || l.kind === 'hooks') chain(l.id, l.path, l.b.on, l.needs);
  // off each net, up the wall of the Well to the street beside it
  for (const n of plan.nets) {
    const to = n.exit.at;
    if (to[1] - n.y < 0.6) continue;
    const c: Vec3 = [n.poly.reduce((s, p) => s + p[0], 0) / n.poly.length, n.y, n.poly.reduce((s, p) => s + p[1], 0) / n.poly.length];
    const side = outwards(streets.get(n.exit.on), to, c), s = streets.get(n.exit.on), reach = (s ? s.width / 2 + HATCH - 0.4 : 2.6) + 3;
    let out = reach;
    while (out < reach + 12 && !inPoly(n.poly, to[0] + side[0] * (out - 1), to[2] + side[1] * (out - 1))) out += 0.5;
    chain(`${n.id}-ladder`, [[to[0] + side[0] * out, n.y, to[2] + side[1] * out], to], n.exit.on, [], n.id);
  }
  return { rungs, hatches, shafts };
}

/** Across the street at `p`, to the side the climb comes from. */
function outwards(s: Street | undefined, p: Vec3, from: Vec3): [number, number] {
  const to: [number, number] = [from[0] - p[0], from[2] - p[2]];
  const unit = ([x, z]: [number, number]): [number, number] => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  if (!s) return Math.hypot(...to) > 0.3 ? unit(to) : [1, 0];
  let best = 0, d = Infinity;
  s.path.slice(1).forEach((b, i) => {
    const m: Vec3 = [(s.path[i][0] + b[0]) / 2, (s.path[i][1] + b[1]) / 2, (s.path[i][2] + b[2]) / 2];
    const k = dist3(m, p) - dist3(s.path[i], b) / 2;
    if (k < d) { d = k; best = i; }
  });
  const a = s.path[best], b = s.path[best + 1], across = unit([-(b[2] - a[2]), b[0] - a[0]]);
  return across[0] * to[0] + across[1] * to[1] >= 0 ? across : [-across[0], -across[1]];
}

export const isClimb = (l: Link): boolean => l.kind === 'ladder' || l.kind === 'hooks';

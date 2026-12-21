/** Short constructors that keep the plan data readable. */
import { openOver } from './open';
import type {
  Condition, DistrictId, Landmark, Link, LinkEnd, LinkKind, Place, Prism, Street, Vec2, Vec3, WellId,
} from './types';

export const prism = (y0: number, y1: number, poly: readonly Vec2[]): Prism => ({ y0, y1, poly });

/** A box-shaped prism from its plan corners. */
export const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): Prism =>
  prism(y0, y1, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);

/** A regular-ish n-gon prism. */
export function drum(cx: number, cz: number, r: number, y0: number, y1: number, n = 8): Prism {
  const poly: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    poly.push([+(cx + Math.cos(a) * r).toFixed(2), +(cz + Math.sin(a) * r).toFixed(2)]);
  }
  return prism(y0, y1, poly);
}

export const mark = (id: string, name: string, beacon: Vec3, body: readonly Prism[], zh?: string): Landmark =>
  ({ id, name, beacon, body, zh });

/** Street and place makers bound to one District. */
export function at(district: DistrictId) {
  return {
    street: (
      id: string, name: string, width: number, path: readonly Vec3[],
      opts: { bridge?: boolean; covered?: boolean } = {},
    ): Street => ({ id: `${district}/${id}`, name, district, width, path, ...openOver(`${district}/${id}`, width), ...opts }),
    place: (
      id: string, name: string, y: number, clear: number, poly: readonly Vec2[], well?: WellId,
    ): Place => ({ id: `${district}/${id}`, name, district, y, clear, poly, well }),
  };
}

/** A Link end. `on` is written 'district/street'. */
export const end = (on: string, at: Vec3): LinkEnd =>
  ({ district: on.split('/')[0] as DistrictId, on, at });

/** A Link, lower end first. `mid` is the path between the two ends. */
export function link(
  id: string, name: string, kind: LinkKind, a: LinkEnd, mid: readonly Vec3[], b: LinkEnd,
  opts: {
    way?: Link['way']; needs?: Condition[]; marked?: boolean; width?: number; well?: WellId;
    /** Path indices with a ledge. Default: every point of a ladder. */
    rests?: number[];
  } = {},
): Link {
  const path = [a.at, ...mid, b.at];
  const climbs = kind === 'ladder' || kind === 'hooks';
  return {
    id, name, kind, a, b, path,
    rests: opts.rests ?? (climbs ? path.map((_, i) => i) : []),
    way: opts.way ?? (kind === 'updraft' ? 'up' : kind === 'drop' ? 'down' : 'both'),
    width: opts.width ?? (kind === 'stairs' || kind === 'ramp' ? 4 : 3),
    needs: opts.needs ?? [],
    marked: opts.marked ?? false,
    well: opts.well,
  };
}

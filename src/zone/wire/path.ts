import type { Vec } from '../../core/hook';
import type { Nav, Way } from '../../foes/nav';
import { gap } from './routes';

export interface Floors extends Nav {
  path(a: Vec, b: Vec, most?: number, walks?: boolean): Way[] | null;
}
export function floorsOf(nav: Nav & { far?: Floors | null }): Floors { return nav.far ?? nav; }

/** Safe walking only. The bridge may be closed or the tile may still be on its way. */
export function walk(floors: Floors, from: Vec, to: Vec, radius = 1.3, limit = 6000): Vec[] | null {
  const start = floors.nearest(from, radius), end = floors.nearest(to, radius);
  if (!start || !end || gap(start, from) > radius || gap(end, to) > radius) return null;
  if (gap(start, end) < .1) return [start];
  const path = floors.path(start, end, limit, true);
  if (!path?.length || path.some(p => p.drop) || gap(path.at(-1)!, end) > .6) return null;
  // Corners describe the turn on plan. A landing and the following flight may share
  // one straight leg, so interpolating height between them would lift a bag through the air.
  const on = [start];
  for (const b of path) {
    const a = on.at(-1)!;
    if (gap(a, b) < .01) continue;
    if (Math.abs(a.y-b.y) > .25) {
      const count = Math.ceil(gap(a, b) / .45);
      for (let i = 1; i < count; i++) {
        const x = a.x + (b.x-a.x)*i/count, z = a.z + (b.z-a.z)*i/count;
        const support = floors.nearest({ x, y: on.at(-1)!.y, z }, .9);
        if (!support || Math.hypot(x-support.x,z-support.z) > .55) return null;
        on.push({ x, y: support.y, z });
      }
      if (Math.abs(on.at(-1)!.y-b.y) > .65) return null;
    }
    on.push(b);
  }
  return on;
}

export function distances(way: readonly Vec[]): number[] {
  const out = [0];
  for (let i = 1; i < way.length; i++) out.push(out[i-1]! + gap(way[i-1]!, way[i]!));
  return out;
}

/** A distance along the ground, with the last step's bearing at an end. */
export function along(way: readonly Vec[], lengths: readonly number[], d: number): { at: Vec; facing: number } {
  const i = Math.max(1, d >= lengths.at(-1)! ? way.length - 1 : lengths.findIndex(x => x > d));
  const a = way[i-1]!, b = way[i] ?? a;
  const t = Math.min(1, Math.max(0, (d-lengths[i-1]!)/(gap(a, b) || 1)));
  const at = { x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t, z: a.z+(b.z-a.z)*t };
  return { at, facing: Math.atan2(b.x-a.x, b.z-a.z) };
}

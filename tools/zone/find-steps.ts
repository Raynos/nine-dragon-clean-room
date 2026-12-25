// Which steps of the arrow's ways does something solid stand in? The ways are felt once (src/zone/city/bake.ts), from the city's blocks and each district's `floors()`; what a look sets in besides, or what
// became solid since, they don't know: then the arrow leads him against it (mission 16, 24 December 2026: 200 s before the footbridge's rope). tests/zone/rails-hold.test.ts asks it with STEPS=1.
import RAPIER from '@dimforge/rapier3d-compat';
import { G_PLATFORM, G_WORLD, groups } from '../../src/core/physics';
import type { Place, Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import type { TileNav } from '../../src/ways/nav';
import { ORIGIN } from '../../src/ways/tiles';
import type { Box } from '../../src/zone/city/district';

/** so many floors that belong together have something solid in them, or between them and the next; where the first of them is, and what stands there */
export interface Stopped { n: number; x: number; y: number; z: number; to: { x: number; z: number }; by: string }
const NONE = { x: 0, y: 0, z: 0, w: 1 }, /** m aside: a flight between two lines of the grid was felt so far beside them (ground/feel.ts, Lane) */ ASIDE = .24, /** m: nearer together than this it is one place */ NEAR = 2.2;
const SIDEWAYS = [[0, 0], [ASIDE, 0], [-ASIDE, 0], [0, ASIDE], [0, -ASIDE]] as const;

export function stoppedIn(areas: readonly Box[], all: readonly Solid[], { phys }: Place, nav: TileNav): { floors: number; stopped: Stopped[] } {
  const body = new RAPIER.Capsule(0.32, M.bodyRadius - 0.02), solid = groups(0xffff, G_WORLD | G_PLATFORM), S = M.cellSize, ROOM = 1 << 21; let floors = 0; const bad: { x: number; y: number; z: number; by: string }[] = [];
  const called = (c: RAPIER.Collider | null | undefined): string => { if (!c) return 'the land'; const p = c.translation(), i = all.findIndex((b) => Math.abs(b.x - p.x) < .01 && Math.abs(b.y - p.y) < .01 && Math.abs(b.z - p.z) < .01), b = all[i]; return b ? `${b.of ? 'the city\'s' : 'a district\'s'} ${b.tone} at ${[b.x, b.y, b.z].map((v) => v.toFixed(2)).join(' ')}, ${[b.hx, b.hy, b.hz].map((v) => (2 * v).toFixed(2)).join(' x ')}` : 'the land'; };
  const inside = (x: number, y: number, z: number): RAPIER.Collider | null => phys.world.intersectionWithShape({ x, y: y + M.stepHeight + .62, z }, NONE, body, undefined, solid);
  /** His body on its way from the one to the other, there or a little beside it. (Lines alone slipped past the footbridge's thin rope, that runs askew to the grid) */
  const between = (a: { x: number; y: number; z: number }, b: typeof a): RAPIER.Collider | null => {
    let first: RAPIER.Collider | null = null; const along = Math.abs(b.x - a.x) > Math.abs(b.z - a.z), d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
    for (const off of [0, ASIDE, -ASIDE]) { const [ox, oz] = along ? [0, off] : [off, 0], hit = phys.world.castShape({ x: a.x + ox, y: a.y + M.stepHeight + .62, z: a.z + oz }, NONE, d, body, 0, 1, true, undefined, solid); if (!hit) return null; first ??= hit.collider; }
    return first;
  };
  for (const id of nav.loaded) {
    const [i, j, k] = id.split(',').map(Number) as [number, number, number], low = { x: i * S + ORIGIN, y: j * S, z: k * S + ORIGIN }; if (!areas.some(({ min, max }) => max.x >= low.x && min.x <= low.x + S && max.y >= low.y && min.y <= low.y + S && max.z >= low.z && min.z <= low.z + S)) continue;
    const t = nav.tile(id)!, base = nav.code(id, 0);
    for (let n = 0; n < t.cm.length; n++) {
      const f = base + n, p = nav.point(f); if (!areas.some(({ min, max }) => p.x > min.x && p.x < max.x && p.y > min.y - .5 && p.y < max.y && p.z > min.z && p.z < max.z)) continue; floors++;
      let stands: RAPIER.Collider | null = null; for (const [dx, dz] of SIDEWAYS) { const c = inside(p.x + dx, p.y, p.z + dz); if (!c) { stands = null; break; } stands ??= c; } if (stands) { bad.push({ ...p, by: called(stands) }); continue; }
      const side = Array.from(nav.beside(f).subarray(0, 4)); for (const s of side) { if (s < 0 || s < f && Math.floor(s / ROOM) === Math.floor(f / ROOM)) continue; const c = between(p, nav.point(s)); if (c) { bad.push({ ...p, by: called(c) }); break; } }
    }
  }
  // (what lies together is one line of the list)
  const left = new Set(bad), stopped: Stopped[] = [];
  for (const b of bad) if (left.delete(b)) { const own = [b]; for (const a of own) for (const o of left) if (Math.abs(o.x - a.x) < NEAR && Math.abs(o.z - a.z) < NEAR && Math.abs(o.y - a.y) < NEAR) { left.delete(o); own.push(o); } const e = own.at(-1)!, by = new Map<string, number>(); for (const o of own) by.set(o.by, (by.get(o.by) ?? 0) + 1); stopped.push({ n: own.length, x: b.x, y: b.y, z: b.z, to: { x: e.x, z: e.z }, by: [...by].sort((a, c) => c[1] - a[1]).slice(0, 3).map(([w, n]) => `${n}x ${w}`).join('; ') }); }
  return { floors, stopped: stopped.sort((a, b) => b.n - a.n) };
}

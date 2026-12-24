// Every edge of a floor that he gets to on foot, with a drop beyond it, whatever stands there: a railing thin or thick, a ledge, a planter, nothing at all.
// tests/zone/rails-hold.test.ts leaps at each with the real body. (find-rails.ts began at the railing, and said nothing of what it did not take for one: a railing of
// 38 cm, one with a ledge behind it, a very deep one. He went over all three.)
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_WORLD } from '../../src/core/physics';
import type { Place } from '../../src/core/place';
import { DIRS, PITCH } from '../../src/ground/flat-nav';
import type { TileNav } from '../../src/ways/nav';
import type { Box, Card } from '../../src/zone/city/district';

/** m: so much below counts as a drop; as far out as two leaps take him; between two places that are tried; how far back he runs from */
const LOW = 2, FAR = [.8, 1.4, 2, 2.8, 3.6, 4.6] as const, APART = 2, RUN = 2.5;
export interface Drop { /** on the last floor before it */ p: Vec; out: readonly [number, number]; /** m he can run at it */ run: number; /** m, the deepest within his leap */ deep: number; /** what stands there */ what: 'nothing' | 'ledge' | 'low' | 'high' }
export interface Drops { all: Drop[]; /** the floors he gets to on foot */ walked: ReadonlySet<number>; /** edges of floors in all, one each APART m */ edges: number; /** not tried, and why */ skipped: Record<'wall' | 'shallow' | 'meant', number>; /** floors of the map with nothing under them: the piece was taken out since the map was felt, and nobody stands there */ air: Vec[] }
const within = (p: Vec, { min, max }: Box): boolean => p.x > min.x && p.x < max.x && p.y > min.y && p.y < max.y && p.z > min.z && p.z < max.z;

/** `from`: places he is known to stand at */
export function dropsIn(card: Card, { phys }: Place, nav: TileNav, from: readonly Vec[], /** m between two places */ apart = APART, /** m: so much below counts */ low = LOW, /** leave out where a house stands within 2 m */ houses = true): Drops {
  const boxes = card.walk ?? [card.box], ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): number => phys.cast(x, y, z, dx, dy, dz, max, G_WORLD | G_PLATFORM)?.t ?? Infinity;
  const seen = new Set<number>(), out: Drops = { all: [], walked: seen, edges: 0, skipped: { wall: 0, shallow: 0, meant: 0 }, air: [] }, had = new Set<string>(), todo = from.map((p) => nav.nearestId(p, 2)).filter((f) => f >= 0); for (const f of todo) seen.add(f);
  while (todo.length) {
    const f = todo.pop()!, p = nav.point(f); if (!boxes.some((b) => within({ ...p, y: p.y + .5 }, b))) continue;
    if (ray(p.x, p.y + .7, p.z, 0, -1, 0, 1.6) === Infinity) { out.air.push(p); seen.delete(f); continue; }
    const beside = [...nav.beside(f)]; for (const g of beside) if (g >= 0 && !seen.has(g)) { seen.add(g); todo.push(g); }
    DIRS.slice(0, 4).forEach(([ox, oz], side) => {
      if (beside[side]! >= 0) return; const key = [Math.round(p.x / apart), Math.round(p.y), Math.round(p.z / apart), side].join(); if (had.has(key)) return; had.add(key); out.edges++;
      // (over his own height and what he climbs: a house, and no railing)
      if (houses && [2.4, 3.2, 4.2].every((up) => ray(p.x, p.y + up, p.z, ox, 0, oz, 2) < Infinity)) { out.skipped.wall++; return; }
      // (asked from over whatever stands there; a roof over his head is not the ground beyond)
      const deep = Math.max(...FAR.map((d) => { const top = ray(p.x + ox * d, p.y + 1.9, p.z + oz * d, 0, -1, 0, 262) - 1.9; return top; })); if (deep < low) { out.skipped.shallow++; return; }
      if (card.leaps?.some((q) => [0, .8, 1.6].some((d) => within({ x: p.x + ox * d, y: p.y + 1, z: p.z + oz * d }, q)))) { out.skipped.meant++; return; }
      let run = 0, g = f; while (run < RUN) { const next = nav.beside(g)[(side + 2) % 4]!; if (next < 0 || Math.abs(nav.point(next).y - p.y) > .6) break; g = next; run += PITCH; }
      const stands = (up: number): boolean => ray(p.x, p.y + up, p.z, ox, 0, oz, 1.6) < Infinity, ledge = ray(p.x + ox * 1.2, p.y + 1.9, p.z + oz * 1.2, 0, -1, 0, 1.9 + LOW) < Infinity;
      out.all.push({ p, out: [ox, oz], run, deep, what: stands(1.5) ? 'high' : stands(.35) || stands(.7) || stands(1.05) ? 'low' : ledge ? 'ledge' : 'nothing' });
    });
  }
  return out;
}

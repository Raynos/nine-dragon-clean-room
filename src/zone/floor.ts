// A small floor of his own for somebody who stands in the open city: its walking floors are felt beforehand (tools/zone/ways.mjs), and a yard that was
// built since has none. Without one whoever stands there counts as lost, and is gone.
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import { atOnce } from '../core/breath';
import { GridNav } from '../foes/nav';
import type { Mark } from '../../pages/one/types';

/** Whoever stands where somebody is about to stand goes to the way in. After a defeat one gets up at the nearest mark, and in a boss's yard that is the boss's own */
export function makesRoom(game: { hero: { pos: Vec }; put(to: Mark): unknown }, at: Vec, way: Mark | undefined, near = 1.8): boolean {
  const h = game.hero.pos; if (!way || Math.hypot(h.x - at.x, h.z - at.z) > near || Math.abs(h.y - at.y) > 2) return false;
  game.put(way); return true;
}
/** what is under his feet there, and `r` m round it; null while that ground is not in yet */
export const floorRound = (...where: Round): GridNav | null => atOnce(floorMaking(...where));
type Round = [phys: Physics, at: Vec, r?: number, /** so far out there has to be floor on all four sides (m) */ out?: number];
/** the same in pieces (core/breath.ts, Slowly) */
export function* floorMaking(...[phys, at, r = 8, out = 3]: Round): Generator<undefined, GridNav | null> {
  const under = (dx: number, dz: number): boolean => !!phys.cast(at.x + dx, at.y + 1, at.z + dz, 0, -1, 0, 1.6);
  if (![[0, 0], [out, 0], [-out, 0], [0, out], [0, -out]].every(([x, z]) => under(x, z))) return null;
  const nav = yield* GridNav.making(phys, { min: { x: at.x - r, y: at.y - 1.5, z: at.z - r }, max: { x: at.x + r, y: at.y + 2.4, z: at.z + r } }); return nav.pos.length ? nav : null;
}

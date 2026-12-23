// Porters' Row's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still elsewhere
// (src/zone/city/shapes.ts). The art pieces, the homes above and the zone are in look.ts.
import type { Solid } from '../../core/place';
import type { Lamp } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { paving } from '../west-market/dressing';
import { handStops } from '../west-market/hands';
import { ROAD, SHELF, east, outOf, spot } from '../west-market/where';
import { HANDS, STOPS, byHand } from './dressing';
import { hallStops } from './hall';
import { FROM, PLAN, TO, TOWERS } from './plan';

interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const boxAt = ([x, y, z]: readonly number[], hx: number, hy: number, hz: number, turn: number): Flat => ({ x: x!, y: y! + hy, z: z!, hx, hy, hz, yaw: turn * Math.PI / 180 });
const stops = (q: Flat): Solid => { const { yaw, ...b } = q; return { tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; };
/** what of ours one bumps into, stands on or hides behind */
export function solidsOf(): Flat[] {
  const out: Flat[] = STOPS.map(([s, q, up, along, high, wide, more = 0]) => boxAt(spot(s, q, up), along, high, wide, east(s) + more));
  for (const { at, half, turn } of [...handStops(HANDS), ...hallStops()]) out.push(boxAt(at, half[0], half[1], half[2], turn));
  for (const f of PLAN.fronts) if (f.kind === 'rail') out.push({ ...boxAt([(f.left[0] + f.right[0]) / 2, ROAD, (f.left[1] + f.right[1]) / 2], Math.hypot(f.right[0] - f.left[0], f.right[1] - f.left[1]) / 2, .55, .05, 0), yaw: Math.atan2(-(f.right[1] - f.left[1]), f.right[0] - f.left[0]) });
  return out;
}
/** how far the shelf goes back: up to the hall in the north, up to the houses else */
const deep = (s: number): number => (s > -54 ? 17.6 : 9.8);
/** the open shops under the towers burn less than half as strong as the kit has them: their goods were one white patch. (Not the hall in the cliff: that is dim as it is) */
const softer = (l: Lamp): Lamp => (l.at[1] < SHELF + 3.4 && l.at[2] > TOWERS[0]!.z - TOWERS[0]!.hx && outOf(l.at[0], l.at[2]).q < -7.5 ? { ...l, power: l.power * .42 } : l);
export const shapes: Shapes = () => {
  const { look, solids, lamps, prints } = streetShapes(PLAN, byHand), own = solidsOf(); paving(look.wet, FROM, TO + .8, deep, [[-.7, 1.1]]);
  return { look, lamps: lamps.map(softer), prints, solids: [...solids, ...own.filter((q) => q.hx * q.hz > .2)], ground: { solids: own.map(stops) } };
};

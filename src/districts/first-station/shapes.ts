// The First Station's shapes: all that is drawn and reckoned, without a picture, so that a worker does it while he is still somewhere else
// (src/zone/city/shapes.ts). The art out of the catalogue, the enamel plates and the zone are in look.ts.
import { Set4 } from '../../one/m4/build';
import type { Shapes } from '../../zone/city/shapes';
import { P, type Paint, type V3 } from '../../one/m4/paints';
import { floors } from './floors';
import { parts } from './hall';
import { FLOOR as F, REEL } from './where';

/** the kitchen at the head of the tables: its gear is art, and solid here */
const KITCHEN = { x: -65.6, y: F + 0.5, z: -1.3, hx: 2.1, hy: 0.5, hz: 0.45, tone: 'wall' } as const;
/** What the thieves have cut loose in the nave: a drum of the wire that was laid by hand, two coils beside it, and the end that still hangs down the pillar */
function reel(s: Set4): void {
  const [x, z] = REEL, y = F + .62, copper: Paint = { scan: 'plain', tint: [.42, .17, .07], wet: .5, metal: .7 }, g = s.shape;
  for (const a of [-1, 1]) { g.tube([[x + a * .27, y, z], [x + a * .33, y, z]], .6, P.planks, 22, true); g.tube([[x + a * .33, y, z], [x + a * .345, y, z]], .12, P.iron, 10, true); }
  g.tube([[x - .27, y, z], [x + .27, y, z]], .4, copper, 22); for (let i = 0; i < 9; i++) { const X = x - .24 + i * .06; g.tube(Array.from({ length: 19 }, (_, k): V3 => [X + k / 18 * .06, y + .41 * Math.cos(k / 9 * Math.PI), z + .41 * Math.sin(k / 9 * Math.PI)]), .02, copper, 5); }
  for (const [cx, cz, r, n] of [[x - .15, z + 1.1, .34, 4], [x + .62, z + .95, .26, 3]] as const) for (let i = 0; i < n; i++) g.tube(Array.from({ length: 17 }, (_, k): V3 => [cx + (r + i % 2 * .03) * Math.cos(k / 8 * Math.PI), F + .03 + i * .042, cz + (r + i % 2 * .03) * Math.sin(k / 8 * Math.PI)]), .021, copper, 5);
  g.tube([[x + .1, F + .24, z - .2], [x + .5, F + .03, z - .5], [x + 1.7, F + .03, z - .1], [x + 2.6, F + .03, z + .3], [x + 2.76, F + .4, z + .3], [x + 2.76, F + 4.6, z + .3]], .02, copper, 5);
  s.solids.push({ x, y: F + .6, z, hx: .35, hy: .6, hz: .55, tone: 'wall' });
}
export const shapes: Shapes = () => {
  const sets = [...parts(false, true), reel].map((part) => { const s = new Set4(); part(s); return s; });
  return { look: { shapes: Object.fromEntries(sets.map((s, i) => [`part ${i}`, s.shape])) }, lamps: sets.flatMap((s) => s.shape.lamps), solids: sets.flatMap((s) => s.light), prints: [], ground: { solids: [...sets.flatMap((s) => s.solids), ...floors(), KITCHEN] } };
};

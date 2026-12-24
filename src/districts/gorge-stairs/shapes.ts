// The shapes of the public stair up the gorge, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron, a lamp over every landing, and at its foot the terrace with the iron steps.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { rail } from '../rail';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { COUNTER, CRATES, FLIGHTS, LAID, LANDINGS, RAILS, ROAD_LAMPS, solids, TREADS } from './plan';
import { DECK, LANDS, LOW, STEPS, TERRACE, TOP } from './where';

export const PLAN: StreetPlan = { id: 'gorge-stairs', seed: 806, bare: true, way: [{ at: [-80.6, LOW, -176.6], free: 2 }, { at: [-79, LOW, -180], free: 1 }], fronts: [] };
const PLATE: Paint = { scan: 'metal-sheet', tint: [.62, .56, .5], wet: .6, grime: .8 }, SLAB: Paint = { scan: 'paving-slabs', tint: [.84, .8, .74], wet: .4, grime: .55 }, TREAD: Paint = { scan: 'metal-sheet', tint: [.8, .72, .6], wet: .5, grime: .6 }, IRON = painted([.05, .13, .1], { wet: .7, grime: .8 });
/** the terrace and the steps, on brackets out of the lift tower's wall */
function hung(s: Shape): void {
  for (const [i, [x0, x1, z0, z1, y]] of LAID.entries()) s.box([x0, y - .16, z0], [x1, y + .012, z1], i === 0 ? SLAB : PLATE);
  for (const [z0, z1, y] of TREADS) { s.box([STEPS.x0, y - .05, z0], [STEPS.x1, y + .008, z1 + .03], TREAD); }
  // two strings under the treads, and the brackets
  const from = DECK.z1, to = STEPS.z1, y0 = TREADS[0]![2], y1 = TREADS.at(-1)![2]; for (const x of [STEPS.x0 + .04, STEPS.x1 - .04]) s.tube([[x, y0 - .16, from], [x, y1 - .16, to]], .07, IRON, 6);
  const arm = (x: number, y: number, z: number, back: number): void => { s.tube([[x, y - .2, z], [back, y - .2, z]], .06, IRON, 6); s.tube([[x - .2, y - .24, z], [back, y - 2.4, z]], .05, IRON, 6); };
  for (const z of [TERRACE.z1 - .5, -178.2, TERRACE.z0 + .3]) arm(TERRACE.x1 - .1, LOW, z, -83.6); for (const z of [DECK.z0 + .2, DECK.z1 - .2]) arm(DECK.x1 - .1, LANDS, z, -81.7); arm(STEPS.x1 - .1, 207.7, -183.4, -81.4);
}
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z] as V3, top);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, (b) => {
    const s = b.walls; hung(s); for (const way of RAILS) rail(s, way); s.at([TERRACE.x0 + .25, LOW, TERRACE.z0 + .3], 60, () => yardLamp(s)); for (const [x, z, turn] of ROAD_LAMPS) s.at([x, TOP, z], turn, () => yardLamp(s));
    b.draw('stall', [COUNTER[0] - .5, LOW, COUNTER[1]], COUNTER[2], { seed: 806, wide: 2.4, out: 1 }); for (const [x, z, turn, seed] of CRATES) b.draw('crates', [x, LOW, z], turn, { seed });
    // where the stair leads, over the terrace; and over the steps' head, back down to the makers of coffins
    b.draw('board', [-83.3, LOW + 2.75, -178], 90, { seed: 31, wide: 2, high: .8, sign: 'gold-leaf', open: true }); b.draw('board', [-83.62, 212.4, -189.2], 90, { seed: 32, wide: 2, high: .7, sign: 'coffins', open: true });
  });
  look.shapes['the public stair up the gorge'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids()] } };
};

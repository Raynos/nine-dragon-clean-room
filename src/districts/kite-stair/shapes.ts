// The shapes of the stair up the cliff, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron, a lamp over every landing and a tall one on each street.
import { Shape } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { FLIGHTS, LANDINGS, POSTS, solids } from './plan';
import { LOW } from './where';

export const PLAN: StreetPlan = { id: 'kite-stair', seed: 1805, bare: true, way: [{ at: [158.4, LOW, -101], free: 3 }, { at: [157.8, LOW, -108], free: 3 }], fronts: [] };
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => { for (const [x, y, z, turn] of POSTS) s.at([x, y, z], turn, () => yardLamp(s)); });
  look.shapes['the stair up the cliff'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids()] } };
};

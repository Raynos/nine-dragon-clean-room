// The shapes of the stairs under Red Door, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron, a lamp over every landing and a tall one on each street.
import { Shape } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { foot, footSolids, paved } from './foot';
import { bellPosts, galleries } from './galleries';
import { FLIGHTS, FOOT, LANDINGS, POSTS, solids } from './plan';

export const PLAN: StreetPlan = { id: 'stair-below-red-door', seed: 1204, bare: true, way: [{ at: [122, FOOT.y, 38.3], free: 3 }, { at: [125.4, FOOT.y, 42.1], free: 3 }], fronts: [] };
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, (b) => { const s = b.walls; for (const [x, y, z, turn] of POSTS) s.at([x, y, z], turn, () => yardLamp(s)); foot(b); galleries(b); });
  paved(look.wet!);
  look.shapes['the stairs under Red Door'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids(), ...footSolids(), ...bellPosts()] } };
};

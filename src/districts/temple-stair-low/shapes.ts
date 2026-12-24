// The shapes of the western stair's lower half, for a worker (src/zone/city/shapes.ts): the railings at its streets' ends, a lamp over every landing and two tall ones on each street, and what its people have put there.
import { Shape } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { home, homeSolids } from './home';
import { LANDINGS, MORE, POSTS, solids, STREETS } from './plan';

export const PLAN: StreetPlan = { id: 'temple-stair-low', seed: 24221, bare: true, way: [{ at: [-99.5, STREETS[0], -36.6], free: 3 }, { at: [-102.9, STREETS[0], -30.5], free: 3 }], fronts: [] };
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, { boxes: [], beams: MORE.map(([q]) => [...q]), rods: [] }); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => { for (const [x, y, z, turn] of POSTS) s.at([x, y, z], turn, () => yardLamp(s)); home(s); });
  look.shapes['the western stair, lower half'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids(), ...homeSolids()] } };
};

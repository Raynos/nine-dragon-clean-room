// The shapes of the stair to the coffin homes, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron, a lamp over every landing and a tall one on each street.
import { Shape } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { homes, legs } from './homes';
import { FLIGHTS, LANDINGS, POSTS, solids, STREETS } from './plan';
import { topEdges } from './top';

export const PLAN: StreetPlan = { id: 'coffin-stair', seed: 24218, bare: true, way: [{ at: [-122.6, STREETS[0], -38], free: 3 }, { at: [-128, STREETS[0], -32.5], free: 3 }], fronts: [] };
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, (b) => { for (const [x, y, z, turn] of POSTS) b.walls.at([x, y, z], turn, () => yardLamp(b.walls)); homes(b); });
  look.shapes['the stair to the coffin homes'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids(), ...legs(), ...topEdges()] } };
};

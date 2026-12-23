// The shapes of the street north of Station Road, for a worker (src/zone/city/shapes.ts): its paving goes on, a terrace over the drop, the goods shed and its
// yard, shops in the row of houses behind it, and the open stair in worn concrete, tiles and iron, with a lamp on each landing.
import type { Solid } from '../../core/place';
import { Shape, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { CURB, field, HAND, pave, RIM, yardLamp } from '../station-road/along';
import { lorry, LORRY } from '../station-road/lorry';
import { turned } from '../station-road/plan';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { walls, wallSolids } from '../station-road/walls';
import { cageSolids, FLIGHTS, hung, solids as climbSolids } from './climb';
import { EDGE, EDGES, INNER, KERB, LAMPS, LANDINGS, LONG, on, PLAN, TERRACE, WALLS, Y, YARD } from './plan';
import { shed, shedSolids } from './shed';

const UP = Y + HAND;
/** a lorry backed up to the dock: x, z of its middle, and where it looks (degrees) */ const LOADS = { x: 138.9, z: -61.5, turn: -90 } as const;
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); hung(climb); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top);
  const { look, solids, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => {
    EDGES.kerb(s); walls(s, WALLS); shed(s); s.at([LOADS.x, UP, LOADS.z], LOADS.turn, () => lorry(s, { seed: 6, load: 'none', open: true }));
    for (const across of [EDGE, KERB]) s.sweep(CURB, Array.from({ length: 14 }, (_, i): V3 => on(LONG * i / 13, across).at), RIM);
    for (const a of LAMPS) { const { at, turn } = on(a, -4.35, HAND); s.at(at, turn + 180, () => yardLamp(s)); } for (const [x, z, turn] of INNER) s.at([x, UP, z], turn, () => yardLamp(s));
  });
  for (const l of lamps) if (l.kind !== 'lamp') l.power *= .38;
  pave(look.wet, { on, LONG }, EDGE, KERB); const floors = [TERRACE, YARD].flatMap((f) => field(look.wet, f.west, f.east, f.z0, f.z1, UP));
  const t = LOADS.turn * Math.PI / 180, box = (z0: number, z1: number, high: number, half: number): Solid => { const z = (z0 + z1) / 2; return { x: LOADS.x + Math.sin(t) * z, y: UP + high / 2, z: LOADS.z + Math.cos(t) * z, hx: half, hy: high / 2, hz: (z1 - z0) / 2, rot: turned(LOADS.turn), tone: 'wall' }; };
  look.shapes['the stair to Tower Road'] = climb;
  // outside the wall beside the western gate a strip of the city's ground goes on to the drop: an unseen edge on its two open sides holds whoever gets on it
  const strip: readonly Solid[] = [{ x: 100.7, y: Y + 2.4, z: -70.05, hx: .95, hy: 2.8, hz: .05, rot: turned(0), tone: 'wall', edge: 1 }, { x: 99.95, y: Y + 2.4, z: -71.4, hx: 1.4, hy: 2.8, hz: .05, rot: turned(90), tone: 'wall', edge: -1 }];
  return { look, prints, solids, lamps: [...lamps, ...climb.lamps], ground: { solids: [...floors, ...solids.map((q) => ({ ...q, tone: 'wall' as const })), ...EDGES.solids(), ...strip, ...wallSolids(WALLS), ...shedSolids(), ...climbSolids(), ...cageSolids(), box(LORRY.back, .57, LORRY.bed, LORRY.wide / 2), box(.6, 1.9, 2.32, .95), box(1.9, 2.95, 1.45, .98)] } };
};

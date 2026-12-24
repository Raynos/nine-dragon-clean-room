// What stands in the painters' yard. The ground, the houses, the piers and the viaduct over them are the city's own; ours is made out of this list (../quarter.ts), and beside it the scenery (scenery.ts).
// The slabs lie 2 cm over the city's ground: a district's lamps light only what the district itself has laid.
import type { Solid } from '../../core/place';
import { at, lineOf, type Quarter } from '../quarter';
import { scenery } from './scenery';
import { BENCHES, GROVE, STAGE, Y, stage } from './where';

/** the inner row of the viaduct's piers in the east */ const PIERS = lineOf([[118.4, 37.6], [112.4, 28.7], [102, 14.5]]), EAST = (z: number): number => Math.min(113.8, PIERS(z));
const turned = (x: number, z: number, y0: number, y1: number, hx: number, hz: number, turn: number, tone: Solid['tone'] = 'wall'): Solid => { const t = turn * Math.PI / 360; return { tone, floor: 'wood', x, y: Y + (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
const solids = (): Solid[] => {
  const [x, z] = stage(0, (STAGE.deep + .16) / 2), [sx, sz] = stage(0, STAGE.deep + .17), t = GROVE.turn * Math.PI / 180, W = 1.9, a = 28 * Math.PI / 180;
  return [turned(x, z, 0, STAGE.high, STAGE.half, (STAGE.deep - .16) / 2, STAGE.turn, 'floor'), turned(sx, sz, 0, STAGE.high / 2, .7, .17, STAGE.turn, 'floor'),
    ...[-1, 0, 1].map((k) => { const u = k * (W / 2 + W / 2 * Math.cos(a)), v = k ? W / 2 * Math.sin(a) : 0; return turned(GROVE.x + u * Math.cos(t) + v * Math.sin(t), GROVE.z - u * Math.sin(t) + v * Math.cos(t), 0, 3.5, W / 2, .06, GROVE.turn - k * 28); })];
};
export const QUARTER: Quarter = {
  plan: { id: 'painters-yard', seed: 412, bare: true, way: [[87, 0], [87.2, 9], [88.6, 15], [89.4, 22], [85.6, 28], [83.6, 33], [84.4, 37.6]].map(([x, z]) => ({ at: [x!, Y, z!], free: 2 })), yard: 4, fronts: [] }, y: Y + .02,
  ground: [[at(75.4), at(101.4), 11, 27.9], [at(82.6), at(91), -.6, 11], [at(91), at(99.8), -.6, 2.4], [at(77.5), at(90), 27.9, 37.6], [at(90), at(98.8), 27.9, 30.6], [at(101.4), EAST, 14.6, 27.9], [at(105.7), EAST, 27.9, 37.4]],
  rails: [], ends: [], lamps: [[99.9, 13, -70], [90.8, 28.6, 200], [78.3, 34.8, 90], [83.4, .4, 50], /* (right by the city's pillar: a metre from it nobody got through by thumb) */ [105.2, 28.3, -60]],
  lines: [[76, 21, 98.8, 28.2, 5.2], [77.7, 27.4, 90, 31.2, 4.8], [92.2, 9.9, 102, 14.4, 5], [77.7, 34.6, 90.3, 32.2, 4.6]],
  goods: [['stall', 92.8, 12.3, 0, 23], ['stall', 97.2, 12.3, 0, 31], ['gas', 90.7, 12, 0, 5], ['crates', 94.95, 11.9, 0, 41], ['basket', 99.2, 13.6, 0, 9], ['carton', 91.2, 27.6, 20, 12], ['cart', 80.2, 27, 80, 42], ['crates', 78.2, 32.2, 90, 36], ['pot', 78.2, 36.6, 0, 47], ['pot', 99.4, 2.9, 0, 51]],
  benches: BENCHES, things: [['tea-counter', 78.75, 29.8, 90], ['rope-coils', 90.2, 9.9, 20], ['hamper', 82, 23.4, 15], ['jute-sack', 98.4, 11.9, 30]],
  more: scenery, also: solids,
};

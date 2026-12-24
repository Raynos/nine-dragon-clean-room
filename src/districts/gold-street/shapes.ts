// The shapes of the gold street and of the public stair up to it, for a worker (src/zone/city/shapes.ts): the street out of the list in plan.ts, the stair as in ../cliff-stair, and a row of slabs over
// the rock from the north road to its foot.
import type { Solid } from '../../core/place';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { quarter } from '../quarter';
import { rail } from '../rail';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { added, FLIGHTS, LANDINGS, POSTS, QUARTER, RAILS } from './plan';
import { LOW, SHOPS, Y } from './where';

const SLAB: Paint = { scan: 'paving-slabs', tint: [.72, .68, .62], wet: .8, grime: .6 };
const luck = (n: number): number => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const made = quarter({ ...QUARTER, more(b) {
  // over the stair's foot, what lies above; and at its head and at the alley, where one goes from here
  for (const [i, [x, z, trade]] of SHOPS.entries()) b.draw('shop', [x, Y, z], -90, { seed: 410 + i * 7, trade, open: true });
  b.draw('board', [-126.2, LOW + 3.1, -188.4], 90, { seed: 61, wide: 2.4, high: .9, sign: 'gold-leaf', open: true }); b.draw('board', [-146.25, 328.9, -188.6], -90, { seed: 62, wide: 2.4, high: .8, sign: 'restaurant', open: true });
} });
export const { edge } = made;
export const ground = (): Solid[] => [...made.ground(), ...added()];
export const shapes: Shapes = (o) => {
  const all = made.shapes(o), climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z] as V3, top); for (const way of RAILS) rail(climb, way); for (const [x, y, z, turn] of POSTS) climb.at([x, y, z], turn, () => yardLamp(climb));
  for (let i = 0; i < 15; i++) for (const k of [-1, 0, 1]) climb.at([-106 - i * 1.06, LOW + .06, -182.5 + k * 1.02 + luck(i + k * 20) * .06], (luck(i + 50 + k) - .5) * 3, () => climb.box([-.5, 0, -.48], [.5, .045, .48], SLAB, { skip: 'y' }));
  all.look.shapes['the public stair to the gold street'] = climb;
  return { ...all, lamps: [...all.lamps, ...climb.lamps], ground: { ...all.ground, solids: [...all.ground.solids, ...added()] } };
};

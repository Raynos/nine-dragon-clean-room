// The shapes of the Arches, for a worker (src/zone/city/shapes.ts): the stair with a lamp over every landing, and on the roof the heaps of scrap and the drums in which it is melted.
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { quarter } from '../quarter';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { drum, heap } from './scrap';
import { DRUMS, FLIGHTS, HEAPS, LAMPS, LEGS, POSTS, QUARTER, solids, THICK } from './plan';
import { EDGE, END, LEVELS, on, Y } from './where';

const RUST: Paint = { scan: 'metal-flaking', tint: [.82, .42, .24], metal: .2, wet: .6, grime: .8 }, TEAL: Paint = { scan: 'plaster-teal', tint: [.5, 1.05, .95], wet: .6, grime: .7 }, UNDER: Paint = { scan: 'concrete-stained', tint: [.6, .58, .54], wet: .7, grime: 1 };
function legs(b: Block): void {
  const h = THICK / 2; for (const { x, z } of LEGS) { b.walls.box([x - h - .07, Y - .1, z - h - .07], [x + h + .07, Y + .55, z + h + .07], RUST, { bevel: .03 }); b.walls.box([x - h - .03, Y + 2.6, z - h - .03], [x + h + .03, Y + 2.95, z + h + .03], TEAL, { bevel: .02 }); }
  const [a, c] = LEGS; b.draw('sign', [a.x - h - .04, Y + 4.6, a.z], -90, { seed: 51, sign: 'store' }); b.draw('board', [a.x, Y + 3.15, a.z - h - .05], 180, { seed: 52, wide: 2.2, high: .7, sign: 'store', open: true }); b.draw('board', [c.x, Y + 3.15, c.z - h - .05], 180, { seed: 58, wide: 2.2, high: .7, sign: 'pawn', open: true });
}
/** the slab that carries the square beyond the old roof's edge */
const slab = (s: Shape): void => { s.box([-192, Y - .5, 194.4], [EDGE[0]![0] + .5, Y - .04, END], UNDER, { skip: 'Y' }); for (const z of [199, 205.5, 212, 218.5]) s.box([-192, Y - 1.1, z - .25], [EDGE[0]![0] + .4, Y - .5, z + .25], RUST, { bevel: .03 }); };
const more = (b: Block): void => { legs(b); slab(b.walls); for (const q of HEAPS) heap(b.walls, q, Y); DRUMS.forEach((q, i) => { drum(b.walls, q, i, Y); }); };
const made = quarter({ ...QUARTER, more });
export const { edge, stood } = made, ground = () => [...made.ground(), ...solids()];
export const shapes: Shapes = (asked) => {
  const q = made.shapes(asked), climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LAMPS) lampOver(climb, [x, y, z], top); for (const [l, a, b, turn] of POSTS) { const [x, z] = on(a, b); climb.at([x, LEVELS[l], z], turn, () => yardLamp(climb)); }
  for (const l of [0, 1, 2] as const) { const y = LEVELS[l], [ax, az] = on(9.65, -6), [bx, bz] = on(9.65, 4.6), [mx, mz] = on(7.4, -.8); lanterns(climb, [ax, y + 4.2, az], [bx, y + 4.4, bz], { seed: 90 + l, count: 7 }); climb.lamp({ at: [mx, y + 3.4, mz], colour: [1, .56, .26], power: 90, reach: 10, kind: 'lamp' }); }
  q.look.shapes['the stair to the arches'] = climb; return { ...q, lamps: [...q.lamps, ...climb.lamps], ground: { solids: [...q.ground.solids, ...solids()] } };
};

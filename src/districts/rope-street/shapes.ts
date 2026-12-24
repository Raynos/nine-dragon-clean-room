// The shapes of Rope Street, for a worker (src/zone/city/shapes.ts): the stair in worn concrete, tiles and iron with a lamp over every landing, the deck on its beams, and the porters' hoists.
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { quarter, RED } from '../quarter';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { BEAMS, FLIGHTS, HOISTS, LAMPS, LEGS, LONG, POSTS, QUARTER, rim, solids, THICK } from './plan';
import { LEVELS, on, TO, Y } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.4, .52, .5], wet: .7, grime: .8 }, RUST: Paint = { scan: 'metal-flaking', tint: [.82, .42, .24], metal: .2, wet: .6, grime: .8 }, WOOD: Paint = { scan: 'wood-dark', tint: [.95, .68, .46], wet: .5, grime: .6 }, ROPE: Paint = { scan: 'plain', tint: [.42, .31, .17], grime: .4 }, UNDER: Paint = { scan: 'concrete-stained', tint: [.6, .58, .54], wet: .7, grime: 1 };
/** a post of heavy timber with an arm out over the gorge, its wheel, and the rope down to the load */
function hoist(s: Shape, x: number, z: number, high: number, down: number): void {
  s.at([x, Y, z], 90, () => {
    s.box([-.15, 0, -.15], [.15, high, .15], WOOD, { bevel: .02 }); for (const y of [.02, 1.3, high - .9]) s.box([-.18, y, -.18], [.18, y + .1, .18], RUST, { bevel: .01 });
    s.box([-.1, high - .32, -1.1], [.1, high - .1, 2.62], WOOD, { bevel: .02 }); s.tube([[0, high - 1.7, .1], [0, high - .3, 1.5]], .055, WOOD, 6, true); s.tube([[0, high - .1, -1], [0, .6, -.3]], .012, RUST, 4);
    s.tube([[-.07, high - .42, 2.24], [.07, high - .42, 2.24]], .17, RUST, 12, true); s.tube([[0, high - .4, 2.24], [0, high - .35 - down, 2.24]], .02, ROPE, 5); s.tube([[0, high - .28, 2.1], [0, high - .5, .3], [0, 1.4, .24]], .016, ROPE, 5); s.tube([[-.24, 1.3, .24], [.24, 1.3, .24]], .1, WOOD, 8, true);
    s.lamp({ at: [0, high - .75, 1.2], colour: [1, .66, .34], power: 40, reach: 9, kind: 'lamp' }); s.tube([[0, high - .32, 1.2], [0, high - .62, 1.2]], .012, IRON, 4); s.tube([[0, high - .74, 1.2], [0, high - .62, 1.2]], .06, { scan: 'plain', tint: [1, .74, .42], glow: .7 }, 8, true);
  });
}
/** the beam on the highest terrace from which the long ropes hang, and the ropes, 70 m */
function above(s: Shape): void {
  const top = LEVELS[0];
  for (const { a, b, loads } of LONG) {
    const [x, z] = on(a, b); s.at([on(1.6, b)[0], top, on(1.6, b)[1]], TO.east, () => { s.box([-.14, 0, -.14], [.14, 3.4, .14], WOOD, { bevel: .02 }); s.box([-.11, 3.1, -1.5], [.11, 3.36, 5.1], WOOD, { bevel: .02 }); s.tube([[0, 1.5, .1], [0, 3.1, 2.6]], .06, WOOD, 6, true); s.box([-.4, 0, -1.7], [.4, .5, -1.1], UNDER, { bevel: .03 }); s.tube([[0, 3.1, -1.4], [0, .5, -1.4]], .02, RUST, 4); s.tube([[-.07, 3, 4.7], [.07, 3, 4.7]], .18, RUST, 12, true); });
    s.tube([[x, top + 3, z], [x, Math.min(...loads) + 1.75, z]], .024, ROPE, 5);
  }
}
/** the deck over the gorge: its slab, and the beams with their struts to the rock */
function deck(s: Shape): void {
  for (const z of BEAMS) { const out = rim(z) + .3; s.box([-211, Y - 1.15, z - .3], [out, Y - .5, z + .3], UNDER, { bevel: .03 }); s.tube([[-206.4, Y - 5.4, z], [out - 1, Y - 1.1, z]], .16, RUST, 8, true); }
  for (const [x, z0, z1] of [[-199, 193, 212], [-199.8, 212, 237], [-201, 237, 249.2]] as const) s.box([-207.6, Y - .52, z0], [x, Y - .04, z1], UNDER, { skip: 'Y' }); s.box([-211, Y - .52, 221], [-207.6, Y - .04, 249.2], UNDER, { skip: 'Y' });
}
/** the legs of the road above: an iron foot, a red band, and what the street has hung on them */
function legs(b: Block): void {
  const h = THICK / 2; for (const { x, z } of LEGS) { b.walls.box([x - h - .07, Y - .1, z - h - .07], [x + h + .07, Y + .55, z + h + .07], RUST, { bevel: .03 }); b.walls.box([x - h - .03, Y + 2.6, z - h - .03], [x + h + .03, Y + 2.95, z + h + .03], RED, { bevel: .02 }); }
  const [a, c] = LEGS; b.draw('sign', [a.x - h - .04, Y + 4.6, a.z], -90, { seed: 41, sign: 'tea' }); b.draw('board', [a.x, Y + 3.15, a.z - h - .05], 180, { seed: 42, wide: 2.2, high: .7, sign: 'store', open: true }); b.draw('sign', [c.x - h - .04, Y + 4.4, c.z], -90, { seed: 47, sign: 'inn' }); b.draw('board', [c.x, Y + 3.15, c.z - h - .05], 180, { seed: 48, wide: 2.2, high: .7, sign: 'canteen', open: true });
}
const more = (b: Block): void => { legs(b); for (const { z, high, down } of HOISTS) hoist(b.walls, rim(z) - .34, z, high, down); deck(b.walls); };
const made = quarter({ ...QUARTER, more });
export const { edge, stood } = made, ground = () => [...made.ground(), ...solids()];
export const shapes: Shapes = (asked) => {
  const q = made.shapes(asked), climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LAMPS) lampOver(climb, [x, y, z], top); for (const [l, a, b, turn] of POSTS) { const [x, z] = on(a, b); climb.at([x, LEVELS[l], z], turn, () => yardLamp(climb)); } above(climb);
  // lanterns along the rim of every terrace, and their light
  for (const l of [0, 1, 2, 3] as const) { const y = LEVELS[l], [ax, az] = on(2.15, -6), [bx, bz] = on(2.15, 4.4), [cx, cz] = on(-2.3, -.4), [mx, mz] = on(.6, -.8); lanterns(climb, [ax, y + 4.2, az], [bx, y + 4.4, bz], { seed: 60 + l, count: 7 }); lanterns(climb, [bx, y + 4.2, bz], [cx, y + 4.6, cz], { seed: 70 + l, count: 4 }); climb.lamp({ at: [mx, y + 3.4, mz], colour: [1, .56, .26], power: 90, reach: 10, kind: 'lamp' }); }
  { const [ax, az] = on(2.15, -6), y = LEVELS[0]; lanterns(climb, [ax, y + 4.2, az], [-216.6, y + 4.4, 179.2], { seed: 81, count: 9 }); lanterns(climb, [-201.4, y + 4.2, 189.9], [-216.6, y + 4.4, 184.4], { seed: 82, count: 9 }); climb.lamp({ at: [-211, y + 3.4, 181.7], colour: [1, .56, .26], power: 90, reach: 10, kind: 'lamp' }); }
  q.look.shapes['the stair to rope street'] = climb; return { ...q, lamps: [...q.lamps, ...climb.lamps], ground: { solids: [...q.ground!.solids!, ...solids()] } };
};

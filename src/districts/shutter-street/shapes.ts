// The shapes of the street of shut stalls, for a worker (src/zone/city/shapes.ts): the back of the gate house, which was a bare black wall, the kerb at the edge, lamps and lanterns.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { OVER, PASSAGE } from '../dragon-gate/south';
import { yardLamp } from '../station-road/along';
import { drop } from '../station-road/drop';
import { keys, keySolids } from './keys';
import { CORN, EAST, LAMPS, LINES, NORTH, PLAN, SOUTH, WEST, Y, guards } from './plan';

const RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .7, grime: .6 }, WALK: Paint = { scan: 'paving-slabs', tint: [.84, .8, .74], wet: .4, grime: .55 }, STONE: Paint = { scan: 'concrete-stained', tint: [.95, .86, .74], wet: .5, grime: .8 }, WARM = [1, .62, .3] as const;
/** the railing where the paving ends, from its left to its right end as one sees it from the street */
export const edge = drop([[EAST, SOUTH, WEST, SOUTH]], [], [], Y);

/** the gate house from behind: a plastered foot, red posts at the passage, homes above, and a lamp to find the way back by */
function back({ walls: s, ...b }: Block, all: Block): void {
  void b; const [x0, x1, , , top] = OVER, [p0, p1, high] = PASSAGE, z = NORTH + .03, y = Y - .12;
  for (const [a, c] of [[x0, p0], [p1, x1]] as const) s.box([a, y, NORTH], [c, y + high + .5, z + .03], STONE, { skip: 'yz' });
  for (const x of [p0, p1]) s.box([x - .22, y, NORTH - .2], [x + .22, y + high, z + .16], RED, { bevel: .04 }); s.box([x0, y + high, NORTH], [x1, y + high + .5, z + .14], RED, { bevel: .03 });
  facade(all, { left: [x0, z], right: [x1, z], from: y + high + .6, top, seed: 1361, reach: .9 });
  for (const x of [p0 - .9, p1 + .9]) s.lamp({ at: [x, y + high - .35, z + .5], colour: WARM, power: 30, reach: 9, kind: 'lamp' });
  lanterns(s, [p0, y + high - .1, z + .4], [p1, y + high - .1, z + .4], { seed: 37, count: 5 });
  for (const [x, sign] of [[-3.9, 'store'], [5.9, 'pharmacy']] as const) all.draw('board', [x, y + 2.75, z + .05], 0, { seed: Math.round(x) + 80, wide: 2.6, sign, open: false });
}
export const streetSolids = (): Solid[] => [...edge.solids(), ...keySolids(), { tone: 'floor', x: (WEST + EAST) / 2, y: Y - .25, z: (245.95 + SOUTH) / 2, hx: (EAST - WEST) / 2, hy: .25, hz: (SOUTH - 245.95) / 2 }, ...LAMPS.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + 1.6, z, hx: .12, hy: 1.6, hz: .12 }))];
export const shapes: Shapes = () => {
  const { look, solids, lamps, prints } = streetShapes(PLAN, (b) => {
    back(b, b); keys(b); edge.kerb(b.walls); /* (the sea walk before the last houses, where the city has only plain ground) */ b.walls.box([WEST, Y - .5, 245.95], [EAST, Y, SOUTH], WALK, { skip: 'y' }); for (const [x, z, turn] of LAMPS) b.walls.at([x, Y, z], turn, () => yardLamp(b.walls));
    b.draw('stall', [CORN[0], Y, CORN[1]], CORN[2], { seed: 23, wide: CORN[3], out: .9 }); b.walls.lamp({ at: [CORN[0] - .3, Y + 2.3, CORN[1]], colour: WARM, power: 22, reach: 6, kind: 'lamp' });
    for (const [i, z] of LINES.entries()) lanterns(b.walls, [WEST + .1, Y + 5.2, z], [EAST - .1, Y + 5.4, z + 1.2], { seed: 60 + i, count: 7 });
  });
  return { look, prints, solids, lamps, ground: { solids: [...streetSolids(), ...guards()] } };
};

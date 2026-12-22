// The south side of Dragon Gate Square: the city's rock terrace behind the temple, paved, and closed by a row of houses. The street south leaves
// under a house (the passage); the bridge to the West Market leaves in the south-west, the one to the New Tower in the south-east.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { FLOOR, HOUSES } from './plan';

/** the paved ground: x0, x1, z0, z1. Its floor is the rock, level at 250 */
export const TERRACE = [-31.4, 34, 145.2, 151.6] as const;
/** the house over the street south, and the passage under it: x0, x1 and its height */
export const OVER = [-6, 8, 151.3, 157, 262] as const, PASSAGE = [-1.7, 3.7, 4.2] as const;
const STONE: Paint = { scan: 'concrete-stained', tint: [.86, .8, .72], wet: .8, grime: .8 }, RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .9, grime: .5 }, KERB: Paint = { scan: 'paving-granite', tint: [.86, .8, .72], wet: .85, grime: .45 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.5, .95, .3], wet: .8, grime: .3 };
const WARM = [1, .62, .3] as const, RAD = Math.PI / 180;
/** the wall between the bridge to the west and the first house: from, to */ const WALL = [[-29, 151.7], [-35.4, 153]] as const;
/** the wall between the last house of the row and the slanted one: x0, x1, z0, z1 */ const NOOK = [17.1, 18.9, 155.1, 155.4] as const;

export function south(b: Block): void {
  const s = b.walls, y = FLOOR, [x0, x1, z0, z1, top] = OVER, [p0, p1, high] = PASSAGE;
  // the seam between deck and terrace, and a slab over the joint before the bridge to the west
  s.box([-30.4, y - .1, 144.95], [32.4, y + .04, 145.45], KERB, { skip: 'y', bevel: .02 }); s.at([-31.6, y, 146.6], 35.7, () => { s.box([-1.6, -.2, -2.4], [1.6, .03, 2.4], KERB, { bevel: .02 }); });
  // the city's slab of the street south lies 10 cm higher: a step of granite from its edge on
  s.box([-5.06, y - .1, 149.94], [7.06, y + .12, z1 + .2], KERB, { skip: 'y', bevel: .03 });
  // the house over the street: two feet of wall, red posts, a beam with gold, and its storeys above
  for (const [a, c] of [[x0, p0], [p1, x1]] as const) s.box([a, y, z0], [c, y + high, z1], STONE, { skip: 'yY' });
  for (const x of [p0, p1]) s.box([x - .22, y, z0 - .14], [x + .22, y + high, z0 + .3], RED, { bevel: .04 });
  s.box([p0, y + high, z0], [p1, y + high + .02, z1], STONE, { skip: 'Y' }); s.box([x0, y + high, z0 - .16], [x1, y + high + .5, z0 + .02], RED, { bevel: .03 }); s.box([x0, y + high + .5, z0 - .2], [x1, y + high + .6, z0 + .02], GOLD);
  facade(b, { left: [x1, z0 - .03], right: [x0, z0 - .03], from: y + high + .6, top, seed: 977, reach: 1 }); s.box([x0, y + high, z0 + .02], [x1, top - .02, z1], STONE, { skip: 'y' });
  for (const x of [p0 + .8, p1 - .8]) s.lamp({ at: [x, y + high - .5, z0 - .3], colour: WARM, power: 34, reach: 8, kind: 'lamp' });
  lanterns(s, [p0, y + high - .1, z0 - .35], [p1, y + high - .1, z0 - .35], { seed: 91, count: 5 });
  for (const [x, sign] of [[-3.9, 'store'], [5.9, 'pharmacy']] as const) b.draw('board', [x, y + 2.75, z0 - .02], 180, { seed: Math.round(x) + 50, wide: 3, sign, open: true });
  // the wall that ends the terrace in the west
  const [[ax, az], [bx, bz]] = WALL, long = Math.hypot(bx - ax, bz - az);
  s.at([ax, y, az], Math.atan2(-(bz - az), bx - ax) / RAD, () => { s.box([0, -.4, -.2], [long, 3.4, .2], STONE, { skip: 'y' }); s.box([-.05, 3.4, -.32], [long + .05, 3.55, .32], RED); });
  // and one in the cleft beside the slanted house, through which he would get behind the row
  s.box([NOOK[0], y - .1, NOOK[2]], [NOOK[1], y + 3.4, NOOK[3]], STONE, { skip: 'y' }); s.box([NOOK[0], y + 3.4, NOOK[2] - .12], [NOOK[1], y + 3.55, NOOK[3] + .12], RED);
  // rails where the terrace ends over the drop, beside the two bridges
  b.draw('rail', [-30.75, y, 145.6], 60, { seed: 21, wide: 1.6 }); b.draw('rail', [32.3, y, 147], 84, { seed: 22, wide: 3.7 });
  for (const [x, z, i] of [[-24.6, 150.6, 1], [-17.4, 150.7, 2]] as const) b.draw('crates', [x, y, z], i * 50, { seed: i });
  b.draw('cart', [-9.6, y, 148.6], 80, { seed: 12 });
}
/** solid: the house over the street, the new house in the west, the wall and the rails (the other houses are the city's) */
export function southStops(): Solid[] {
  const [x0, x1, z0, z1, top] = OVER, [p0, p1, high] = PASSAGE, [hx0, hx1, hz0, hz1, htop] = HOUSES.south0!;
  const box = (a: number, c: number, lo: number, hi: number, e: number, f: number, yaw = 0): Solid => ({ tone: 'wall', x: (a + c) / 2, y: (lo + hi) / 2, z: (e + f) / 2, hx: (c - a) / 2, hy: (hi - lo) / 2, hz: (f - e) / 2, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
  const [[ax, az], [bx, bz]] = WALL, long = Math.hypot(bx - ax, bz - az), mid: V3 = [(ax + bx) / 2, 0, (az + bz) / 2], turn = Math.atan2(-(bz - az), bx - ax);
  return [
    box(x0, p0, FLOOR, top, z0, z1), box(p1, x1, FLOOR, top, z0, z1), box(p0, p1, FLOOR + high, top, z0, z1), box(hx0, hx1, FLOOR, htop, hz0, hz1), box(mid[0] - long / 2, mid[0] + long / 2, FLOOR, FLOOR + 3.5, mid[2] - .2, mid[2] + .2, turn),
    box(NOOK[0], NOOK[1], FLOOR, FLOOR + 3.5, NOOK[2], NOOK[3]), box(-31.55, -29.95, FLOOR, FLOOR + 1.1, 145.53, 145.67, 60 * RAD), box(30.45, 34.15, FLOOR, FLOOR + 1.1, 146.93, 147.07, 84 * RAD),
  ];
}

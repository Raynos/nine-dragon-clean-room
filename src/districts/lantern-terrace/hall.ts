// The hall on four pillars between the terrace and the tailors' lane, and the house that stands on it. Both are the city's; it had them in bare concrete and one red wall.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { facade } from '../../look/street/dress';
import { GOLD, KERB, RED, STONE, WARM, post } from '../quarter';

/** the hall: its middle, its pillars' distance from it, and the height of its ceiling */ export const HALL = { x: -26, z: 163, out: 4, ceiling: 255, /** half the width of the house on it, and its foot and roof */ house: 4.78, foot: 255.8, top: 265 } as const;
const Y = 250.1;

/** The hall: its four pillars in red with stone feet, beams under the ceiling, lanterns, and a lamp over each side */
function pillars({ walls: s }: Block): void {
  const { x, z, out, ceiling } = HALL, top = ceiling - .02; for (const u of [-1, 1]) for (const v of [-1, 1]) s.at([x + u * out, Y, z + v * out], 0, () => { s.box([-.54, .5, -.54], [.54, top - Y, .54], RED, { skip: 'yY' }); s.box([-.66, 0, -.66], [.66, .5, .66], KERB, { skip: 'y', bevel: .03 }); s.box([-.62, 3.7, -.62], [.62, 3.86, .62], GOLD, {}); });
  for (const v of [-1, 1]) { s.box([x - 5.4, top - .5, z + v * out - .18], [x + 5.4, top, z + v * out + .18], RED, { skip: 'Y' }); s.box([x + v * out - .18, top - .5, z - 5.4], [x + v * out + .18, top, z + 5.4], RED, { skip: 'Y' }); }
  s.box([x - 5.4, top - .01, z - 5.4], [x + 5.4, top + .01, z + 5.4], STONE, { skip: 'Y' }); for (const v of [-1, 1]) { lanterns(s, [x - out, top - .55, z + v * out], [x + out, top - .55, z + v * out], { seed: 90 + v, count: 5 }); lanterns(s, [x + v * out, top - .55, z - out], [x + v * out, top - .55, z + out], { seed: 95 + v, count: 4 }); }
  for (const [dx, dz] of [[-3, 0], [0, -1.6], [0, 1.6], [3.4, 0]] as const) s.lamp({ at: [x + dx, top - .8, z + dz], colour: WARM, power: 34, reach: 9, kind: 'lamp' });
}
/** the house that stands on the hall: a red ledge round it, and homes on all four sides */
function above(b: Block): void {
  const { x, z, house: h, foot, top } = HALL; b.walls.box([x - 5.6, 255.02, z - 5.6], [x + 5.6, foot + .02, z + 5.6], RED, {});
  for (const [i, [ax, az, bx, bz]] of ([[-h, h, h, h], [h, h, h, -h], [h, -h, -h, -h], [-h, -h, -h, h]] as const).entries()) facade(b, { left: [x + ax, z + az], right: [x + bx, z + bz], from: foot, top, seed: 1600 + i * 11, reach: .7 });
}
export const hall = (b: Block): void => { pillars(b); above(b); };
/** the pillars' stone feet */
export const posts = (): Solid[] => [-1, 1].flatMap((u) => [-1, 1].map((v) => post(HALL.x + u * HALL.out, HALL.z + v * HALL.out, Y, .66, .5)));

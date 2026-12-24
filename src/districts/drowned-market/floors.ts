// What lies on the city's floors here for good and joins them: the iron sheet over the joint between the two landings of the wall stair (head.ts). Whoever feels the enemies' floors
// (src/zone/city/bake.ts) needs it too.
import type { Solid } from '../../core/place';
import { SHEET } from './head';
import { RING, toCity } from './where';

const { min, max, thick } = SHEET, top = toCity(0, RING.y, 0).y + .02 + thick;
export const floors = (): Solid[] => [{ tone: 'floor', x: (min[0] + max[0]) / 2, y: top - .04, z: (min[1] + max[1]) / 2, hx: (max[0] - min[0]) / 2, hy: .04, hz: (max[1] - min[1]) / 2 }];

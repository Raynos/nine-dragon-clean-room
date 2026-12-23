// What there is to find in Porters' Row: on the gallery of the freight hall, up by his line, and in three corners down on the road. `s` and `q` as in the
// market's where.ts; the hall in the city's own metres.
import type { Finds } from '../../zone/finds';
import { HALF, ROAD, SHELF, east, spot } from '../west-market/where';
import { HALL } from './plan';

const RAD = Math.PI / 180;
/** `turn`: degrees off the view over the gorge */
const on = (s: number, q: number, turn: number) => { const [x, , z] = spot(s, q); return { on: { at: { x, y: (q < -HALF ? SHELF : ROAD) + .05, z }, facing: (east(s) + turn) * RAD } }; };
/** in the hall: metres before its back wall, and south of its middle */
const hall = (x: number, z: number, up: number, turn: number) => ({ on: { at: { x: HALL.back + x, y: SHELF + up + .05, z: HALL.z + z }, facing: turn * RAD } });
/** the gallery's floor over the hall's */
export const GALLERY = 4.24;
export const finds: Finds = { views: [], hidden: [
  { id: 'gallery', look: 'cane-case', ...hall(2, -4.9, GALLERY, 80), holds: { base: 'post-coat', grade: 2 } }, { id: 'behind-crates', look: 'satchel', ...hall(6.4, -5.2, 0, 30), holds: { pockets: 5 } },
  { id: 'south-sacks', look: 'kitbag', paint: 'olive', ...on(-107.5, -2, 40), holds: { pockets: 6 } }, { id: 'bench', look: 'bundle', paint: 'red', ...on(-74, -8, 10), holds: { pockets: 4 } },
] };

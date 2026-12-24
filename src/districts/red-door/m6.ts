// What mission 6 leaves of this district: the theatre lies on its terrace (fallen.ts), its block of the plain city is gone, and he walks on the hill.
import { spot } from '../../look/street/where';
import type { Box, Card } from '../../zone/city/district';
import { at, IN, NORTH, OUT, SOUTH, strip } from './frame';
import { OPEN, OPEN_FALLEN } from './open';
import { CART_SPOTS } from './trade';

/** The theatre's block of the plain city, whose raft reaches under the terrace: its floors in one box over the kerbs, and what lies lower piece by piece. (A box
 *  takes a piece that lies wholly in it, measured by half its diagonal however it is turned, so the first is 2 m wider than the outer walls; and the decks and the arches under them stay) */
export const THEATRE: readonly Box[] = [
  { min: { x: 155.7, y: 192.65, z: 22.2 }, max: { x: 189.7, y: 245.6, z: 55.5 } }, { min: { x: 158.34, y: 190.05, z: 24.54 }, max: { x: 187, y: 192.72, z: 53.2 } }, { min: { x: 168.7, y: 191.7, z: 46.95 }, max: { x: 172.6, y: 192.6, z: 50.85 } },
  /* a fruit stall beside the treads */ { min: { x: 169.6, y: 192.6, z: 57.6 }, max: { x: 173.6, y: 194.6, z: 61.2 } },
];
const high = (m: { at: { x: number; y: number; z: number }; facing: number }, y: number) => ({ at: { ...m.at, y: m.at.y + y }, facing: m.facing });
/** Once the theatre lies there: along the rail and at both ends the ground is free. The way down to the stair street is a door of the tall house then. `line`,
 *  `screen` and `kang-door` are for mission 7 */
const spots = (before: Card['spots']): Card['spots'] => ({
    rise: at(31, 6.5, NORTH), stair: at(36, 5.5, OUT), foot: at(29.4, 6.3, NORTH), door: at(26.4, 6.2, IN), /** (at the wide place by the heap's foot: farther on two metres are all there is between heap and rail, and a telescope there shut the way to the lane) */ view: at(24.1, 10.9, OUT), south: before.south, north: at(-6.6, 4.1, SOUTH), camp: at(1.5, 5.7, SOUTH), lane: before.lane, shop: before.shop, tailor: before.tailor, 'tailor-keeper': before['tailor-keeper'], ...CART_SPOTS, 'roof-door': before['roof-door'], roof: before.roof,
    stop: at(31.4, 8.9, NORTH), 'heap-foot': at(24.5, 9.39, IN), 'heap-top': high(at(14, -9.51, OUT), 10.05), line: at(25, 9.2, SOUTH), screen: at(30.6, 8.49, NORTH), 'kang-door': at(27.5, 7.19, OUT),
});
export const after = ({ walk = [], spots: before }: Pick<Card, 'walk' | 'spots'>): Card['after'] => ({
  mission: 'm6', card: { open: OPEN && OPEN_FALLEN ? true : undefined, gone: THEATRE, walk: [...walk, ...strip(spot, -3, 29, -16, 3, 4, 206)], spots: spots(before) },
});

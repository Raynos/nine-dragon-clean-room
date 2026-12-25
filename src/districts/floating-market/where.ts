// Where the large things of the floating market lie. City metres. The yard behind the landing of Riverside's southern bridge was bare earth between houses whose stone goes down three metres and more:
// it is dug out, and the water in it stands always at one height, for a flood door keeps it from the river, which rises and falls.
import type { Room } from '../../page/rock';
import { STREET } from '../riverside/where';

/** the quays' paving */ export const Y = STREET + .03;
/** every deck one walks on, pontoon and boat; the water; and the bed under it: he stands in it to his chest */ export const DECK = STREET, WATER = 63.4, BED = 62.5;
/** what is dug out, from x to x and z to z: the basin, and the canal from the flood door into it */
export const BASIN = { x0: -19.1, x1: 2.5, z0: -105.5, z1: -79 } as const, CANAL = { x0: -37.6, x1: -19.1, z0: -85.1, z1: -79.1 } as const;
/** cut into the rock, and open above, because they reach over the ground (src/page/rock.ts) */
export const PITS: readonly Room[] = [BASIN, CANAL].map(({ x0, x1, z0, z1 }) => ({ c: [(x0 + x1) / 2, (BED + 66.5) / 2, (z0 + z1) / 2], half: [(x1 - x0) / 2, (66.5 - BED) / 2, (z1 - z0) / 2], yaw: 0 }));
export type Deck = readonly [x0: number, x1: number, z0: number, z1: number];
/** The broad way over the water, 2.2 m of planks on barrels with a rope on both sides: from the southern quay between the houses to the northern one */
export const WAY: readonly Deck[] = [[-8.9, -6.7, -95.2, -79], [-15.4, -8.9, -95.2, -93], [-15.4, -13.2, -105.5, -95.2]];
/** the flat boats that lie tied to it, and what each is for */
export const BOATS = { fish: [-6.1, -3.4, -91.6, -84.8], kitchen: [-18.6, -16, -104, -96.8], ice: [-5.8, .1, -83.4, -80.7], nets: [-2.2, .4, -104.4, -96.1], old: [-6, -3.5, -95.6, -92.6] } as const satisfies Record<string, Deck>;
export type BoatName = keyof typeof BOATS;
/** planks from one to the next */
export const PLANKS: readonly Deck[] = [[-6.9, -5.9, -88.6, -87.4], [-6.9, -5.7, -82.6, -81.4], [-4.9, -3.7, -85, -83.2], [-4.6, -3.4, -80.9, -78.8], [-16.2, -15.2, -101, -99.8], [-6.9, -5.8, -94.7, -93.5], [-3.7, -1.3, -95.95, -94.8], [-2, -.8, -96.4, -95.2], [-1.6, -.4, -105.8, -104.2], [-9.7, -8.6, -83.8, -82.8], [-9.5, -8.6, -91.1, -90.1]];
/** the hump-backed bridge over the canal: its middle, half its width, and how high its crown is over the quay */ export const HUMP = { x: -34.4, half: 1.1, up: 1.15, steps: 5, run: .34 } as const;
/** the flood door at the canal's end: the plane of its leaf, and how high it stands */ export const GATE = { x: -37.6, top: 66.5 } as const;
/** steps out of the water: where, how wide, and the way they climb (degrees, 0 to the south) */
export const OUTS: readonly (readonly [x: number, z: number, wide: number, turn: number])[] = [[-2.2, -79, 1.8, 0], [-20.3, -85.1, 1.6, 180], [-10.2, -105.5, 1.6, 180], [2.5, -97, 1.6, 90]];
export const RISERS = 6, TREAD = .3;
/** the ferry: where it lands, the lane between, and how big its deck is. It lies right at the quay's wall: between the two there was half a metre, and whoever got in there stayed */ export const FERRY = { west: -30.6, east: -11.6, z: -80.22, long: 5, wide: 2.1 } as const;
/** what is sold on the boats lies on blocks .9 m high, 1.6 by .9: what, where, and the way it looks (degrees) */
export const TABLES = [['ice-fish', -3.95, -90.2, -90], ['ice-shells', -3.95, -86.4, -90], ['ice-fish', -4.9, -82.95, 180], ['ice-shells', -1.2, -82.95, 180], ['ice-fish', -.1, -98.2, -90]] as const;
/** what stands on a deck and is in his way: what, where, turn, and half its width, half its depth and its height */
export const STANDS = [['fish-tank', -4, -88.3, -90, .72, .4, 1.56], ['tank-pump', -5.6, -91.1, 90, .4, .32, 1.4], ['dried-stall', -18.05, -103.1, 90, .8, .45, 1.74], ['tank-pump', -3, -81.2, 180, .4, .32, 1.4]] as const;
/** The boats one buys from, with whoever sells sitting on them. They lie side by side, so that one steps from one to the next. Where, how long and wide, 0: along z, 90: along x, 180: along z the other way (he walks on +x, -z or -x of it, the wares lie on the other side), what is sold, and
 *  at which end the hooped roof is (-1 or 1) */
export type Kind = 'fish' | 'cook' | 'fruit' | 'cloth' | 'tea' | 'eels';
export type Flat = readonly [id: string, x: number, z: number, long: number, wide: number, turn: 0 | 90 | 180, kind: Kind, roof: -1 | 1];
export const FLATS: readonly Flat[] = [
  ['canal-1', -30.1, -84.25, 4.8, 1.5, 90, 'fish', -1], ['canal-2', -25.1, -84.25, 4.8, 1.5, 90, 'fruit', 1], ['canal-3', -29.3, -82.65, 4.6, 1.5, 90, 'cook', -1], ['canal-4', -24.3, -82.65, 4.6, 1.5, 90, 'tea', 1],
  ['house-1', -16.3, -83.3, 4.6, 1.5, 90, 'cook', -1], ['house-2', -11.5, -83.3, 4.4, 1.5, 90, 'fish', -1], ['way-1', -10.1, -88.9, 4.6, 1.6, 0, 'eels', 1], ['corner', 1.3, -83.7, 4, 1.5, 0, 'fruit', -1],
  ['hall-1', -18.1, -94.3, 3.9, 1.5, 180, 'cloth', -1], ['hall-2', -16.5, -94.3, 3.9, 1.5, 0, 'fish', 1], ['tower-1', -12.25, -102.4, 4.2, 1.6, 180, 'cook', -1], ['tower-2', -12.25, -97.9, 4.2, 1.6, 180, 'tea', 1], ['east', 1.55, -101.3, 4.4, 1.6, 0, 'eels', 1],
];
/** m: how long its roof is, and how high */ export const ROOF = { long: 1.7, high: 1.62 } as const;
/** a place on one of them, `u` across and `v` along: out in the city */
export const onFlat = ([, x, z, , , turn]: Flat, u: number, v: number): readonly [number, number] => (turn === 90 ? [x + v, z - u] : turn ? [x - u, z - v] : [x + u, z + v]);
/** where the pots stand that steam: x, y, z, and how much */
export const POTS: readonly (readonly [x: number, y: number, z: number, much: number])[] = [...FLATS.filter((f) => f[6] === 'cook').map((f) => { const [x, z] = onFlat(f, -.3, -f[7] * .2); return [x, DECK + .92, z, 1] as const; }), ...FLATS.filter((f) => f[6] === 'tea').map((f) => { const [x, z] = onFlat(f, -.34, -f[7] * .3); return [x, DECK + .75, z, .5] as const; }), [-17.95, DECK + 1.05, -100.1, 1], [-17.95, DECK + 1.05, -101.3, .8]];
/** two small ones that nobody steps on, 5 m long: what, where, and the way the bow points */
export const SMALL = [['market-boat', -6, -104.75, 91], ['goods-boat', -12.6, -92.45, 90]] as const;
/** The houses that stand in the water: the middle, half the width and depth, the turn (degrees), the roof; and which of its sides get windows down to the water: s, e, n, w */
export const HOUSES = [
  [-15.223, -88.056, 3.654, 3.53, 0, 79, 'senw'], [-6.925, -99.902, 3.668, 3.725, 4, 79, 'senw'], [-13, -72, 6.5, 4.8, 4, 80.6, 'n'], [3.123, -90.739, 5.367, 4.352, 9, 79, 'nw'], [6.562, -76.816, 5.205, 3.864, -6, 79, 'w'], [-25.602, -65.882, 4.862, 4.684, 0, 79, 'n'], [-35.486, -69.267, 3.961, 4.287, 4, 81, 'n'],
] as const;
/** balconies low over the boats, with somebody on each: where its floor is at the wall, and the way it looks (degrees) */
export const BALCONIES = [[-11.51, 67.4, -86.4, 90, 2.4], [-15.6, 67.4, -84.46, 0, 2.6], [-8.6, 67.4, -96.08, 4, 2.2]] as const;
/** washing from wall to wall: from, to */
export const WASHING = [[-11.2, 70.1, -89.6, -2.7, 70.4, -89.2], [-11.2, 73, -87.4, -2.6, 72.6, -88.4], [-17.6, 70.2, -84.1, -17.9, 69.9, -77.2], [-12.6, 72.6, -84.1, -12.2, 72.8, -77.6], [-20.6, 68.2, -99.6, -10.9, 69.6, -99.4], [-20.6, 68.3, -95, -11.1, 70.6, -97.2], [-20.7, 68.3, -86.6, -20.9, 70.6, -71.2]] as const;

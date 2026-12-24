// Where things lie in the carousel yard, the open square south of the shadow players and east of the lantern makers. City metres. In its middle turns a carousel with eight animals, as wide as a house.
import { STREET } from '../riverside/where';
import { tower, type House, type P } from '../lantern-yard/where';

export const Y = STREET + .03;
const house = (x: number, z: number, hx: number, hz: number, yaw: number, top: number): House => ({ x, z, hx, hz, yaw, top });
export const HOUSES = {
  corner: house(14.76, -59.08, 5.72, 3.89, 0, 85), low: house(29.7, -63.6, 5.5, 3.2, -.1, 76), east: house(42.4, -65, 4.9, 3.3, .07, 79), south: house(42.09, -43.07, 4.3, 3.23, .157, 88), last: house(54.71, -40.69, 5.61, 3.39, 0, 73),
} as const;
export { tower };
/** The carousel: its middle; the ring that the middles of its eight plates run on; how far in and out a plate goes; how far out the animals stand; its deck over the paving; and its roof: the edge, the height there and at the top */
export const ROUND = { x: 30.4, z: -52.6, ring: 3.775, plates: 8, from: 2, to: 5, beast: 3.95, deck: .24, eave: 5.55, low: 3.35, high: 5.7, hub: 1.75 } as const;
/** what the plates' own middle is off the ring, for a plate stands on two points of it (Ride.poseOf) */ export const HALF = ROUND.to * Math.tan(Math.PI / ROUND.plates);
/** the booth with the crank and the bell */ export const BOOTH = { x: 22.9, z: -50.4, turn: 82 } as const;
/** the wall of pinwheels, and how many in a row and a column */ export const WHEELS = { x: 39.2, z: -59.4, turn: 176, long: 4.4, high: 2.5, across: 8, up: 4 } as const;
/** cords of bulbs, from the collar on the carousel's mast to the houses round it */
export const CORDS: readonly (readonly [x: number, y: number, z: number])[] = [[20.4, 72.2, -56], [25.2, 71.4, -59.9], [34.4, 71.4, -60.9], [38, 72.6, -61.8], [49, 71, -44.2], [38, 73, -46.8], [24.6, 72.4, -42.3], [15.2, 72.2, -45.1]];
/** over each way in, from fence to fence, an arch of bulbs with an animal on its beam: seen from the next yard it says what is here (from, to, which animal) */
export const ARCHES: readonly (readonly [from: P, to: P, animal: number])[] = [[[20.9, -63.3], [24, -63.7], 0], [[9, -53.1], [9, -48.9], 2], [[54.8, -48.3], [54.8, -44.3], 1]];
/** three animals that are not on the carousel yet: where they stand, and the way they look (degrees) */
export const SPARES: readonly (readonly [x: number, z: number, turn: number])[] = [[52.2, -55.6, -118], [53.3, -51.4, -84], [52.4, -49.6, -80]];
/** benches round it: they look at it */
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[26.6, -58.7, 32], [33.2, -58.9, -24], [38.4, -54.6, -76], [23.4, -56, 62], [35.4, -44.8, -148], [26, -45.3, 146]];
/** the fences, where the yard ends */
export const FENCES: readonly (readonly [P, P])[] = [[[35.3, -61.9], [37.4, -62]], [[47.6, -61.6], [50.2, -60.8]], [[53.4, -59.8], [54.8, -59.4]], /* (from here to the last house one goes on to the chess yard) */ [[54.8, -59.4], [54.8, -48.3]], [[46.2, -43.6], [49.1, -43.6]], [[27.4, -40.6], [37.8, -41.6]]];

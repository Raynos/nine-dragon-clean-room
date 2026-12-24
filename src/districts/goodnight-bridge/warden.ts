// Tsui in her rehearsal loft over the plain gate house, at the bridge's west end: down the street of homes, in at the door with the cross of tape and up both flights. Whoever comes from the east goes
// through the hall and past the studio's stair in the gap, whoever comes from the White Wards round behind the stalls.
import type { Warden } from '../../zone/wardens';
import { loftSpots } from './loft-where';
import { DECK, MID } from './where';

const HALF = 341.45, LOFT = 345.15, at = (x: number, q: number, y = DECK) => ({ x, y: y + 0.05, z: MID + q }), { x } = loftSpots.tsui!.at;
const STREET = [at(-52, -1), at(-62, 0), at(-80, 0), at(-96, 0), at(-100.65, 1.6)];
const UP = [at(-100.4, 5), at(-100.4, 8.25), at(-107.6, 8.25, HALF), at(-107.6, 6.4, HALF), at(-100.3, 6.4, LOFT), at(-100.3, 4.3, LOFT), at(x, 4.3, LOFT), at(x, 1, LOFT), loftSpots.tsui!.at];
export const warden: Warden = { id: 'tsui', name: 'Tsui', levels: [19, 20], ways: [
  [at(31, 0), at(8, 0), at(-14, 0), at(-32, 0.4), at(-33.6, 1.3), at(-43, 1.3), ...STREET, ...UP],
  [at(-3.7, -46), at(-3.7, -27), at(-3.9, -9.2), at(-20, -9.2), at(-37, -9.2), at(-45, -9.2), at(-45.3, -7), at(-45.8, -4.4), at(-46, 0.6), ...STREET, ...UP],
] };

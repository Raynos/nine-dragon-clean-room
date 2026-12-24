// The rooms of Hum Street one can go into (src/zone/rooms/kinds.ts). On the street itself every front is an open workshop and no wall is free, so their doors are where the street ends: on two
// landings of the public stair over its southern end, and in the tower at the far end of the bridge. No gang stands at either.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { EAST } from '../hum-stair/plan';

const RAD = Math.PI / 180, OFF = 0.02;
/** a door in the stair's middle wall, on one of its landings at the rock; the wall runs along x, 2.92 degrees askew */
const landing = (floor: number, x: number): Line['door'] => { const out = 2.92 * RAD; return { at: [x, EAST[floor]! + 0.01, -103.385 - (x - 78.4) * Math.tan(out) + OFF], out }; };
/** the bare wall inside the arch, on the left of whoever comes from the bridge, under the lamp */
const ARCH: Line['door'] = { at: [22.28 + OFF * Math.sin(23 * RAD), 215.11, -151.93 + OFF * Math.cos(23 * RAD)], out: 23 * RAD };
const TUBE = [0.8, 0.92, 1] as const, BULB = [1, 0.74, 0.42] as const, LIVE = [0.55, 0.34, 0.03] as const, OIL = [0.05, 0.17, 0.2] as const, RUST = [0.4, 0.11, 0.05] as const;

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'second-shift', name: 'Second shift', only: 'Nobody on Hum Street sleeps, so breakfast is served here at every hour, and it is always the same one.', door: landing(0, 78.4), who: 'Auntie Yick', voice: 'granny', says: ['“Morning. It is always morning in here, the street does not do the other thing.”', '“Drink it black. The milk hums.”'], cloth: LIVE, light: BULB, taste: 'trade', find: 'A tin of fuses, and the tips she has hidden from herself.' },
  { kind: 'den', id: 'which-goes-first', name: 'Which goes first', only: 'The bets are on which lamp of the street goes out next, and the street has good electricians.', door: landing(2, 78.9), who: 'Two-Fuse Kwai', voice: 'tiles', says: ['“Second lamp from the stair. I have a feeling, and I have a screwdriver.”', '“When the light goes, hands on the table. House rule.”'], cloth: RUST, light: BULB, mirror: true, seed: 17, find: 'A crate of dead bulbs, and in one of them a rolled-up note that is still good.' },
  { kind: 'clinic', id: 'burnt-fingers', name: 'Burnt fingers', only: 'Every patient here has touched the same thing, and every one of them says it was off.', door: ARCH, who: 'Doctor Pau', voice: 'bun', says: ['“It was off, you say. They all say it was off.”', '“Rubber soles, one hand in your pocket. I have it printed on the bandages.”'], cloth: OIL, light: TUBE, seed: 12, find: 'Under the bed: a pair of rubber boots with a hole in the left one, and somebody’s wages in the right.' },
]);

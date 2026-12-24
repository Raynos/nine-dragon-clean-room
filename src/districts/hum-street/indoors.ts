// The rooms of Hum Street one can go into (src/zone/rooms/kinds.ts). On the street itself every front is an open workshop and no wall is free, so their doors are where the street ends: on the
// landings of the public stair over its southern end, and in the tower at the far end of the bridge. No gang stands at either.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { EAST, WEST } from '../hum-stair/plan';

const RAD = Math.PI / 180, OFF = 0.02;
/** a door in the stair's middle wall, on one of its landings at the rock; the wall runs along x, 2.92 degrees askew */
const landing = (floor: number, x: number): Line['door'] => { const out = 2.92 * RAD; return { at: [x, EAST[floor]! + 0.01, -103.385 - (x - 78.4) * Math.tan(out) + OFF], out }; };
/** the dark wall on the stair's middle street, 230 m up */
const STREET: Line['door'] = { at: [75.2, WEST[3]! + 0.02, -104.225 - OFF], out: (-177.08) * RAD };
/** the bare wall inside the arch, on the left of whoever comes from the bridge, under the lamp */
const ARCH: Line['door'] = { at: [22.28 + OFF * Math.sin(23 * RAD), 215.11, -151.93 + OFF * Math.cos(23 * RAD)], out: 23 * RAD };
const TUBE = [0.8, 0.92, 1] as const, BULB = [1, 0.74, 0.42] as const, LIVE = [0.6, 0.42, 0.02] as const, OIL = [0.04, 0.36, 0.3] as const, RUST = [0.55, 0.14, 0.02] as const, LEAD = [0.2, 0.22, 0.36] as const, SOLE = [0.12, 0.1, 0.09] as const;

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'second-shift', name: 'Second shift', only: 'Nobody on Hum Street sleeps, so breakfast is served here at every hour, and it is always the same one.', door: landing(0, 78.4), who: 'Auntie Yick', voice: 'granny', says: ['“Morning. It is always morning in here, the street does not do the other thing.”', '“Drink it black. The milk hums.”'], cloth: LIVE, light: BULB, taste: 'trade', find: 'A tin of fuses, and the tips she has hidden from herself.' },
  { kind: 'den', id: 'which-goes-first', name: 'Which goes first', only: 'The bets are on which lamp of the street goes out next, and the street has good electricians.', door: landing(2, 78.9), who: 'Two-Fuse Kwai', voice: 'tiles', says: ['“Second lamp from the stair. I have a feeling, and I have a screwdriver.”', '“When the light goes, hands on the table. House rule.”'], cloth: RUST, light: BULB, taste: 'trade', finish: 0, mirror: true, seed: 17, find: 'A crate of dead bulbs, and in one of them a rolled-up note that is still good.' },
  { kind: 'radio', id: 'every-other-word', name: 'Every other word', only: 'The set on the bench has caught the same programme for six years, and only every other word of it.', door: landing(1, 78.9), who: 'Hiss Yau', voice: 'skewer', says: ['“Listen. ‘Tomorrow.’ Then nothing. Then ‘umbrella’. Six years I have carried an umbrella.”', '“The stair is good for it. One floor down you only get the weather.”'], cloth: LEAD, light: TUBE, taste: 'trade', finish: 0, seed: 9, find: 'Inside a dead set, where the valves should be, somebody kept the housekeeping.' },
  { kind: 'gym', id: 'both-feet', name: 'Both feet', only: 'Linemen train here to fall well, for on the wires nobody asks how well you hit.', door: STREET, who: 'Coach Lap', voice: 'porter', says: ['“Hit it if you must. What I teach is what you do after.”', '“Both feet, bend, roll, count your fingers. Again.”'], cloth: SOLE, light: BULB, taste: 'trade', finish: 2, seed: 15, find: 'One boot of a lineman, with his wages in the toe. The other one is still up there.' },
  { kind: 'clinic', id: 'burnt-fingers', name: 'Burnt fingers', only: 'Every patient here has touched the same thing, and every one of them says it was off.', door: ARCH, who: 'Doctor Pau', voice: 'bun', says: ['“It was off, you say. They all say it was off.”', '“Rubber soles, one hand in your pocket. I have it printed on the bandages.”'], cloth: OIL, light: TUBE, finish: 1, seed: 12, find: 'Under the bed: a pair of rubber boots with a hole in the left one, and somebody’s wages in the right.' },
]);

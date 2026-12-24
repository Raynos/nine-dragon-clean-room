// The rooms of The Well one can go into (src/zone/rooms/kinds.ts): two in the hall where the deck ends, across from each other, and one behind the shutters of the ring street, 18 m from the
// toll men's yard. Measured on the walls as they stand; `out` in degrees, 0 to the south.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { AT } from './where';

/** the foot of a door's middle on the face of a wall, 2 cm before it */
const door = (x: number, z: number, degrees: number): Line['door'] => { const out = degrees * Math.PI / 180; return { at: [x + Math.sin(out) * 0.02, AT.y + 0.01, z + Math.cos(out) * 0.02], out }; };
const DUSK = [1, 0.68, 0.36] as const, SEA = [0.62, 1, 0.86] as const, HEMP = [0.42, 0.29, 0.12] as const, TEAL = [0.04, 0.2, 0.17] as const, INK = [0.1, 0.14, 0.36] as const;

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'halfway-up', name: 'Halfway up', only: 'The kettle comes down on a rope from the floor above and goes back up empty.', door: door(0.88, 90, 90), who: 'Auntie Hei', voice: 'granny', says: ['“Whatever goes up past my window, I know who ordered it.”', '“Tea is cheap here. The rope is what you pay for.”'], cloth: HEMP, light: DUSK, seed: 8, find: 'A basket nobody came for. Under the greens somebody had hidden the change.' },
  { kind: 'den', id: 'short-rope', name: 'The short rope', only: 'Whoever draws the shortest end of rope pays for everybody, and the ends are Longarm Pak’s own.', door: door(10.4, 85, -90), who: 'Longarm Pak', voice: 'tiles', says: ['“Draw one. No, not that one. All right, that one.”', '“I cut them myself, so I know they are fair. That is what fair means.”'], cloth: INK, light: DUSK, taste: 'old', finish: 1, seed: 21, find: 'Between the bottles a short end of rope, with a knot in it, and in the knot a coin.' },
  { kind: 'clinic', id: 'rope-burn', game: 'lamp', name: 'Rope burn', only: 'Hands only. She has never looked at a foot in thirty years and will not begin with yours.', door: door(-31.55, 23.12, 118), who: 'Doctor Nip', voice: 'bun', says: ['“Show me the palms. Hm. You let go too late.”', '“Everybody in The Well holds on too long. It is why I can pay the rent.”'], cloth: TEAL, light: SEA, taste: 'trade', finish: 2, mirror: true, seed: 14, find: 'Forty odd gloves, all of them left hands, and a purse in the thumb of one.' },
]);

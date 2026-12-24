// The rooms of The Foundry one can go into (src/zone/rooms/kinds.ts): each has a door in the shutter of a workshop that is shut. Two are here, three down the street (../foundry-rolls/indoors.ts).
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { DEEP, FLOOR, SHOPS, type Shop } from './where';

/** a door in a workshop's shutter, `x` metres along its front from the middle; the shutter lies 0.16 m behind the front */
export function inShutter(o: Shop, x: number): Line['door'] { const a = (o.turn * Math.PI) / 180, d = DEEP / 2 - 0.1; return { at: [o.x + Math.sin(a) * d + Math.cos(a) * x, FLOOR, o.z + Math.cos(a) * d - Math.sin(a) * x], out: a }; }
/** the light of a small fire, and of a lamp that is no fire */ export const FIRE = [1, 0.55, 0.24] as const, LAMP = [1, 0.74, 0.46] as const;

export const indoors = roomsOf([
  { shut: true, kind: 'shrine', id: 'first-spark', name: 'The first spark', only: 'Before the tap is opened somebody comes here and asks the fire whether it is in the mood.', door: inShutter(SHOPS[2]!, -0.4), who: 'Auntie Kam', voice: 'granny', says: ['“Three sticks, and never blow them out. Fire takes that personally.”', '“The master is deaf in one ear. The god is deaf in both, so ring twice.”'], cloth: [0.46, 0.3, 0.02], light: FIRE, taste: 'trade', finish: 2, find: 'In the ash: a drop of the first melt, and the coins that were cast in with it.' },
  { shut: true, kind: 'baths', id: 'soot-off', name: 'Soot off', only: 'The water is what the castings were cooled in, and it is hot until morning.', door: inShutter(SHOPS[17]!, 0.8), who: 'Uncle Ngok', voice: 'porter', says: ['“Black goes in, pink comes out. The water does it the other way round.”', '“Iron in the water is good for the blood. In the tub I mean, not in you.”'], cloth: [0.4, 0.36, 0.28], light: LAMP, taste: 'poor', find: 'Under the grating: a ring that somebody’s finger was too swollen for, and some coins.', mirror: true },
]);

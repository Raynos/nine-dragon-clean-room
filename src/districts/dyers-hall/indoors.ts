// The rooms of the Dyers' Hall one can go into (src/zone/rooms/kinds.ts): behind its northern wall, where the shops are, their lamps to the lines of cloth.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { HALL, Y } from './plan';

const INDIGO = [.07, .1, .42] as const, MADDER = [.5, .07, .04] as const, STEAM = [1, .76, .5] as const, WICK = [1, .6, .28] as const;
/** a door in the northern wall, at this x: whoever leaves looks south, into the hall */
const north = (x: number): Line['door'] => ({ at: [x, Y, HALL.z0 + .02], out: 0 });

/** shut until they are walked by keys (tools/walks/rooms-market.mjs) */ const SHUT: boolean = true;
export const indoors = roomsOf(([
  { kind: 'baths', id: 'blue-to-the-elbow', name: 'Blue to the elbow', only: 'The dyers wash here after work. What goes in is blue, and nobody can say why the water is green.', door: north(-11), who: 'Auntie Laan', voice: 'granny', says: ['“It does not come off. It evens out.”', '“Red vat on Mondays, blue the rest. Do not come on a Tuesday, it is purple.”'], cloth: INDIGO, light: STEAM, taste: 'trade', finish: 2, mirror: true, find: 'Under the towels: a white handkerchief, quite clean, and coins knotted into it.' },
  { kind: 'shrine', id: 'first-red', name: 'The first red', only: 'The first strip out of every vat is hung here for the god of dyers, who is said to be colour-blind.', door: north(1.2), who: 'Old Hung', voice: 'porter', says: ['“If the red is good, we thank him. If it is brown, we tell him it is red.”', '“Three sticks. He counts, he only can’t see.”'], cloth: MADDER, light: WICK, taste: 'poor', finish: 0, find: 'Behind the stone: a scrap of the best red ever made here, wrapped round its price.' },
] satisfies Line[]).map((l): Line => (SHUT ? { ...l, shut: true } : l)));

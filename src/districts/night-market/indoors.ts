// The rooms of the Night Market one can go into (src/zone/rooms/kinds.ts): in the houses along its southern wall, behind the last row of stalls. Each door stands where two stalls leave a gap,
// so that it is seen from the square; one of them doesn't want to be.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { EDGE } from '../../night/parts';

const FLOOR = 226, FISH = [.5, .2, .2] as const, PLUM = [.34, .05, .2] as const, TIN = [.17, .2, .27] as const, STOVE = [1, .6, .27] as const, ROSE = [1, .5, .42] as const, BULB = [1, .72, .4] as const;
/** a door in the southern wall, at this x: whoever leaves looks north, into the market */
const south = (x: number): Line['door'] => ({ at: [x, FLOOR, EDGE.south + .08], out: Math.PI });

/** shut until they are walked by keys (tools/walks/rooms-market.mjs) */ const SHUT: boolean = true;
export const indoors = roomsOf(([
  { kind: 'noodles', id: 'gap-in-the-cloth', name: 'Behind the last row', only: 'Only those who sell here eat here, standing up, with one eye on their own stall through the gap in the cloth.', door: south(-9.7), aside: 1.2, who: 'Auntie Sing', voice: 'bun', says: ['“Customers eat out there. In here they eat what is good.”', '“Slurp quietly. If they hear it, they all want a stool.”'], cloth: FISH, light: STOVE, taste: 'trade', finish: 2, find: 'Under the bowls: a coin from every stall, for the day one of them can’t pay.' },
  { kind: 'radio', id: 'price-of-ice', name: 'The price of ice', only: 'He calls the price of ice into a microphone every hour, and the whole market sets its clocks by it.', door: south(-17.4), who: 'Echo Fai', voice: 'tout', says: ['“Ice, nine a block. Said it, so it is true until the hour is out.”', '“Once I said eight by mistake. They carried me round the square.”'], cloth: PLUM, light: ROSE, taste: 'neat', mirror: true, find: 'Wound into the reel: a thank-you from the ice sellers, in coins.' },
  { kind: 'store', id: 'light-pounds', game: 'falses', name: 'Light pounds', only: 'Every scale that was ever caught lying in the market ends up here, and is lent out again by the evening.', door: south(22.6), who: 'Honest Pang', voice: 'tiles', says: ['“They all weigh true. It is only a question of what.”', '“That one? Two fingers short. Very popular with fish.”'], cloth: TIN, light: BULB, taste: 'trade', finish: 1, find: 'In the crate: a pound weight, hollow, and what kept it from rattling.' },
] satisfies Line[]).map((l): Line => (SHUT ? { ...l, shut: true } : l)));

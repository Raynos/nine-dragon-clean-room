// The rooms of Dragon Gate Square one can go into (src/zone/rooms/kinds.ts), each behind a door that its house has in the square's own plan. It is the quiet square: who lives here gets up early, and
// all five have to do with the morning, the ring or the lanterns.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { PLAN } from './plan';

/** a house's own door: the side of it that has one */
function doorOf(id: string): Line['door'] {
  const f = PLAN.fronts.find((x) => x.id === id)!, d = f.doors[0]!, [ax, az] = f.left, [bx, bz] = f.right, long = Math.hypot(bx - ax, bz - az), [ux, uz] = [(bx - ax) / long, (bz - az) / long];
  // (the wall looks to the right of the line from its right end to its left)
  return { at: [ax + ux * d.at - uz * .02, d.y - .05, az + uz * d.at + ux * .02], out: Math.atan2(-uz, ux) };
}
const CHALK = [.46, .4, .3] as const, MOSS = [.12, .26, .1] as const, DAWN = [.52, .26, .2] as const, LANTERN = [.55, .05, .03] as const, STRAW = [.36, .3, .12] as const, WARM = [1, .7, .42] as const, SUN = [1, .82, .58] as const, RED = [1, .48, .3] as const;
/** shut until they are walked by keys (tools/walks/rooms-square.mjs) */ const SHUT: boolean = true;
export const indoors = roomsOf(([
  { kind: 'gym', id: 'before-breakfast', name: 'Before breakfast', only: 'He trains nobody after eight in the morning: whoever is still hungry then has not hit the bag hard enough.', door: doorOf('w6 e'), who: 'Coach Lau', voice: 'porter', says: ['“The ring outside is for showing. In here is for learning.”', '“Eight hits, then noodles. Fewer hits, smaller bowl.”'], cloth: CHALK, light: SUN, taste: 'company', find: 'In the old glove: what the last one paid for ten lessons. He took one.' },
  { kind: 'clinic', id: 'black-eyes', name: 'Black eyes, all sizes', only: 'She opens when the ring does. The first black eye of the day is free, and there is always a queue for it.', door: doorOf('e4 w'), who: 'Doctor Kwok', voice: 'shop', says: ['“Look left. Look right. Now look at who did it, and say thank you.”', '“Raw fish, ten minutes on each eye. Then you can eat it.”'], cloth: MOSS, light: SUN, taste: 'old', find: 'A jar of buttons, all torn off in the ring, and coins between them.' },
  { kind: 'flat', id: 'over-the-bell', name: 'Next to the bell', only: 'He has slept beside the temple’s bell for so long that he only wakes when it does not ring.', door: doorOf('south0 n'), who: 'Deaf Yun', voice: 'tiles', says: ['“What? Quarter past? No, that was yesterday.”', '“Nice and quiet here. I tell everybody.”'], cloth: DAWN, light: WARM, taste: 'old', mirror: true, find: 'Cotton wool, a whole tin of it, with the rent underneath.' },
  { kind: 'tailor', id: 'lantern-skins', name: 'Skins for lanterns', only: 'Everything sewn here is red, round and empty: all the lanterns over the square come out of this one machine.', door: doorOf('e3 w'), who: 'Auntie Dang', voice: 'granny', says: ['“A coat has to fit. A lantern only has to glow.”', '“When it rains I hear them drip, and I know which ones were hurried.”'], cloth: LANTERN, light: RED, taste: 'neat', finish: 1, find: 'Sewn into a lantern that was never hung: a wish, and what it was to cost.' },
  { kind: 'store', id: 'second-water', name: 'Second water', only: 'The square’s used tea leaves are dried here and weighed again. Nobody says who buys them.', door: doorOf('w3 e'), who: 'Thrifty Mok', voice: 'skewer', says: ['“First water for guests, second for friends, third for the stairs.”', '“Weigh it. Dry leaves don’t lie. Wet ones do.”'], cloth: STRAW, light: WARM, taste: 'old', mirror: true, find: 'Under the leaves: a tin of the good tea, and somebody’s savings in it.' },
] satisfies Line[]).map((l): Line => (SHUT ? { ...l, shut: true } : l)));

// The rooms of the Hanging Village one can go into (src/zone/rooms/kinds.ts): behind five doors of the rows and of the kitchens' street. The houses are too small for them, so they lie in the cliff
// behind. Their doors keep clear of the thieves' and the inspectors' ends of the rows.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { doorOf } from './houses';
import { SECOND } from './second';
import { HOUSES, topOf } from './where';

/** the door of that house, in its front wall: `out` m before its middle */
const of = (id: string): Pick<Line, 'door' | 'behind'> => { const second = SECOND.find((h) => h.id === id), h = second ?? HOUSES.find((q) => q.id === id)!, a = h.turn * Math.PI / 180, out = second ? 1.27 : 1.23, m = -doorOf(h); return { door: { at: [h.x + Math.sin(a) * out, topOf(h) + .03, h.z + Math.cos(a) * out + m], out: a }, behind: 4.6 }; };
const OIL = [1, .64, .32] as const;

export const indoors = roomsOf([
  { shut: true, kind: 'flat', id: 'floor-that-hums', name: 'The floor that hums', only: 'One of the great ropes passes under this floor, and she hears in it what the weather will be.', ...of('v59'), who: 'Auntie Shuk', voice: 'bun', says: ['“It hums low today. Take the washing in.”', '“My mother told the weather by it too. She was wrong as well.”'], cloth: [.09, .16, .3], light: OIL, find: 'Wound round a cleat behind the picture: the rent, tied with a knot nobody could steal.', taste: 'trade', finish: 1 },
  { shut: true, kind: 'store', id: 'by-the-span', name: 'By the span', only: 'Rope is sold here by the length of his arms, and he has very short arms.', ...of('v61'), who: 'Short Ming', voice: 'porter', says: ['“One span. Yes, that is a span. It is my span.”', '“My brother has long arms. He went broke.”'], cloth: [.5, .42, .22], light: OIL, find: 'In the middle of a coil, where nobody unwinds it: what the short spans saved him.', taste: 'neat', finish: 1, sign: 'hardware', mirror: true },
  { shut: true, kind: 'pigeons', id: 'fall-on-purpose', name: 'They fall on purpose', only: 'The village\'s post goes by bird, for no one else gets off this cliff so fast.', ...of('v54'), who: 'Old Gau', voice: 'tiles', says: ['“This one comes back fat every time. He has somebody over there.”', '“Don’t clap. Nobody claps up here.”'], cloth: [.3, .34, .36], light: OIL, find: 'In the last nest, under two eggs: a third one, and it is made of tin.', taste: 'old', finish: 1, mirror: true },
  { shut: true, kind: 'noodles', id: 'bowl-on-a-line', name: 'The bowl on a line', only: 'Her bowls have a cord through the rim, and go down to whoever works under the floors.', ...of('b1h1'), who: 'Cook Shui', voice: 'granny', says: ['“Pull twice for more. Pull once, and I know you dropped it.”', '“Nine bowls lost, and not one customer. I count both.”'], cloth: [.07, .27, .34], light: OIL, find: 'At the bottom of the flour: a bowl, tied shut, and it is not flour in it.', taste: 'poor', finish: 0 },
  { shut: true, kind: 'shrine', id: 'it-held', name: 'It held', only: 'They light no stick to a god here but to every rope that held until its last day.', ...of('b2h0'), who: 'Auntie Ngan', voice: 'granny', says: ['“That one held for thirty years. It gets the good incense.”', '“People thank the rock. The rock did nothing.”'], cloth: [.5, .16, .05], light: OIL, find: 'Behind the oldest rope\'s end: coins with a hole, threaded on a yarn of it.', taste: 'neat', finish: 0, mirror: true },
]);

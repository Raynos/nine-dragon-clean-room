// The rooms on the street north of Station Road one can go into (src/zone/rooms/kinds.ts), in the houses behind the goods yard: one with its door open, and one for whoever looks behind the goods.
import { roomsOf } from '../../zone/rooms/kinds';
import { inFront } from '../station-road/indoors';
import { FRONTS } from './plan';

const front = (id: string) => FRONTS.find((f) => f.id === id)!;
export const indoors = roomsOf([
  { shut: true, kind: 'pigeons', id: 'before-the-train', name: 'Before the train', only: 'Each bird has the number of a train on its leg, and is home before it.', door: inFront(front('house 1, west')), aside: 1.4, who: 'Old Lam', says: ['“The six-ten came in at six. The bird, I mean.”', '“They fly along the line. No stops, no tickets, no excuses.”'], cloth: [.2, .24, .3], light: [1, .76, .46], find: 'In the lowest box, under the straw: last week’s winnings.' },
  { shut: true, kind: 'store', id: 'fell-off', game: 'weighs', name: 'It fell off', only: 'Everything in here fell off a goods train, always at the same bend, and always on a Thursday.', door: inFront(front('house 1, south'), 8.4), who: 'Quiet Ngai', voice: 'tiles', says: ['“It fell off. Things fall. Mostly on Thursdays.”', '“Put it on the scale. Do not read the label out loud.”'], cloth: [.3, .22, .03], light: [1, .62, .3], find: 'Under the lid: tinned pears, and the driver’s share.' },
]);

// The rooms of the rolling street one can go into: three more of The Foundry's five (../foundry/indoors.ts), behind the shutters of its three shut workshops.
import { roomsOf } from '../../zone/rooms/kinds';
import { FIRE, LAMP, inShutter } from '../foundry/indoors';
import { SHOPS } from './where';

export const indoors = roomsOf([
  { shut: true, kind: 'den', id: 'which-one-cracks', name: 'Which one cracks', only: 'They bet on the castings outside, and the whole table is quiet until one of them ticks.', door: inShutter(SHOPS[9]!, -1.4), who: 'Ticking Wing', voice: 'tiles', says: ['“Hear that? Third from the left. Pay up.”', '“Dice are for when the iron is warm. Cold iron is for money.”'], cloth: [0.16, 0.34, 0.2], light: FIRE, taste: 'neat', find: 'In the crate: a casting that never cracked, and what was lost on it.' },
  { shut: true, kind: 'flat', id: 'bed-forty-thousand', name: 'Bed forty thousand', only: 'He has made beds for the whole city and sleeps in the first one, which came out crooked.', door: inShutter(SHOPS[3]!, 0), who: 'Straight Yee', voice: 'skewer', says: ['“Lie on it. No, you roll to the left. Everybody rolls to the left.”', '“I sleep when the rolls run. When they stop I wake up.”'], cloth: [0.16, 0.2, 0.34], light: LAMP, taste: 'trade', find: 'In a bedpost that sounds hollow: rolled up tight, some months of wages.' },
  { shut: true, kind: 'tailor', id: 'thicker-skin', name: 'Thicker skin', only: 'She sews leather aprons, and every one has the burns of the one it was cut from.', door: inShutter(SHOPS[6]!, 0), who: 'Auntie Fung', voice: 'bun', says: ['“Good leather has been burnt already. It knows what is coming.”', '“Sparks go up the sleeve, not down the front. Nobody listens.”'], cloth: [0.26, 0.13, 0.05], light: FIRE, taste: 'poor', finish: 0, find: 'In the pocket of an apron without an owner: coins, and a tooth of a file.', mirror: true },
]);

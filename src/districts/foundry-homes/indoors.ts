// The rooms of the Foundry's homes one can go into (src/zone/rooms/kinds.ts): the canteen's own kitchen, a home, and who mends what sparks have burnt.
import { roomsOf } from '../../zone/rooms/kinds';
import { doorOf } from '../sparrow-town/doors';
import { QUARTER } from './plan';

const door = (id: string) => doorOf(QUARTER.plan, `${id} door`), FIRE = [1, .62, .32] as const;
export const indoors = roomsOf([
  { kind: 'noodles', id: 'after-the-whistle', name: 'After the whistle', only: 'The soup stands on slag, not on gas, and it has not gone cold since the furnace was lit.', door: door('canteen'), who: 'Cook Yim', voice: 'bun', says: ['“Sit. The bowl is hot, the stool is hot, the floor is hot. Welcome home.”', '“No, I never burn anything. The slag does that for me.”'], cloth: [.2, .36, .06], light: FIRE, find: 'Under the cold stove, the only cold one here: coins in a soup tin.', taste: 'company', finish: 0 },
  { kind: 'flat', id: 'day-bed-night-bed', name: 'Day bed, night bed', only: 'He works days, she works nights, and the kettle is the only one that sees them both.', door: door('home'), who: 'Night-Shift Oi', voice: 'shop', says: ['“If you see him at the canteen, say the rice is on the left.”', '“We talk on the wall there. In chalk. He still owes me an answer.”'], cloth: [.34, .05, .36], light: FIRE, find: 'Behind the clock: what both of them save, and neither says so.', taste: 'company', finish: 0 },
  { kind: 'tailor', id: 'burnt-sleeves', name: 'Burnt sleeves', only: 'Every hole in here was made by a spark, and he can tell from which furnace.', door: door('mender'), who: 'Patch Leung', voice: 'tiles', says: ['“Round hole, clean edge. That’s the big ladle. Stand further left.”', '“I don’t sell shirts. I sell the same shirt again.”'], cloth: [.2, .2, .42], light: FIRE, find: 'In the pocket of a coat nobody fetched: wages.', taste: 'trade', finish: 0 },
]);

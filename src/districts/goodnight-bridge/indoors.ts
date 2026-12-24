// The room of the bridge's first piece one can go into (src/zone/rooms/kinds.ts), in the last home before the western gate house, clear of the guards' walk (zone.ts).
import { roomsOf } from '../../zone/rooms/kinds';
import { doorIn, frontOf } from '../door-in';
import { PLAN } from './plan';
import { DECK } from './where';

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'neither-bank', name: 'Neither bank', only: 'On the western bench one complains about the east, and on the eastern stool about the west.', ...doorIn(frontOf(PLAN.fronts, 'west n1'), DECK), who: 'Auntie Sek', voice: 'granny', says: ['“Which side are you from? Then you sit over there.”', '“Forty years on a bridge. I have never arrived, and I have never been late.”'], taste: 'poor', finish: 1, cloth: [.1, .36, .3], light: [1, .66, .34], find: 'Two purses tied together, one from either bank. Neither has asked for it.' },
]);

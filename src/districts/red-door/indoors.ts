// The room of Red Door one can go into (src/zone/rooms/kinds.ts), at the steps in the south: clear of the gangs (zone.ts), of what lies hidden (finds.ts) and of the heap. What is said in it is true before
// the theatre fell and after. Four more are before the northern gate (../stair-to-red-door/indoors.ts): the kitchens' lane is furnished from end to end, and the wall in the north is the tower gang's.
import { roomsOf } from '../../zone/rooms/kinds';
import { inFront } from '../station-road/indoors';
import { SOUTH_STEPS } from './plans';

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'how-it-ends', name: 'How it ends', only: 'She has seen every play there is, and tells you the end before you have ordered.', door: inFront(SOUTH_STEPS.fronts.find((f) => f.id === '15.460')!, 4.9), aside: -1.2, behind: 2.6, who: 'Auntie Sze', voice: 'bun', says: ['“They both die. Green or black?”', '“People come for the tea. They stay away for the rest.”'], cloth: [.06, .07, .2], light: [1, .68, .36], taste: 'poor', finish: 1, game: 'tray', find: 'Under a pile of old programmes: the takings of a very bad evening.' },
]);

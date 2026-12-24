// The four rooms before Red Door's northern gate (src/zone/rooms/kinds.ts), in the houses on the ledge: three behind doors that were only painted until now, one between two shops. What is said in them is
// true before the theatre fell and after. The fifth of Red Door: ../red-door/indoors.ts.
import { roomsOf } from '../../zone/rooms/kinds';
import { inFront } from '../station-road/indoors';
import { FRONTS } from './plan';

const door = (id: string, along?: number): ReturnType<typeof inFront> => inFront(FRONTS.find((f) => f.id === id)!, along);
const JADE = [.03, .26, .17] as const, INK = [.06, .07, .2] as const, PLUM = [.24, .05, .2] as const, FOOTLIGHT = [1, .68, .36] as const;

export const indoors = roomsOf([
  { kind: 'baths', id: 'paint-comes-off', name: 'Paint comes off', only: 'Actors wash their faces off here, and by the colour of the water she knows who played the villain.', door: door('before the rock'), who: 'Mother Lau', voice: 'granny', says: ['“White water is a villain. Red water is a general. Clear water has not paid.”', '“Sit until it is off. Some of them never get it off.”'], cloth: JADE, light: FOOTLIGHT, taste: 'neat', finish: 1, find: 'In a jar of face powder, under the powder: coins, very white.' },
  { kind: 'gym', id: 'miss-by-a-finger', name: 'Miss by a finger', only: 'Stage fighters train here, and whoever touches the other one has lost.', door: door('at the corner'), who: 'Spear Kit', voice: 'skewer', says: ['“Hitting is easy. Miss him by a finger, and make the last row scream.”', '“You really hit people? With an edge on it? How rude.”'], cloth: INK, light: FOOTLIGHT, taste: 'trade', finish: 1, mirror: true, find: 'Inside a hollow wooden sword: somebody’s wages, rolled up tight.' },
  { kind: 'clinic', id: 'lost-voices', name: 'Lost voices', only: 'She treats throats and nothing else, and whoever waits has to keep silent.', door: door('by the stair'), who: 'Doctor Yiu', voice: 'shop', says: ['“Don’t tell me what hurts. Write it down.”', '“Three days without a word. The married ones thank me.”'], cloth: PLUM, light: FOOTLIGHT, taste: 'old', finish: 0, game: 'drawers', find: 'A box of throat sweets that rattles like money, because it is.' },
  { kind: 'den', id: 'second-cast', name: 'The second cast', only: 'Those who only step in when somebody falls ill play here for whose turn it is.', door: door('the tall one', 2.4), who: 'Second Fung', voice: 'tiles', says: ['“Eleven years I know every line. Nobody ever catches cold.”', '“Throw. The winner sends soup to the leading man. Bad soup.”'], cloth: INK, light: FOOTLIGHT, taste: 'company', finish: 1, game: 'throws', find: 'A crown of gilded paper, and in its lining something that is not paper.' },
]);

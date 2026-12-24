// The rooms of the swallow walk one can go into (src/zone/rooms/kinds.ts): at its southern end the boxers' cellar, and in the only home on it that sells nothing a doctor.
import { roomsOf } from '../../zone/rooms/kinds';
import { doorOf } from '../sparrow-town/doors';
import { QUARTER } from './plan';

export const indoors = roomsOf([
  { shut: true, kind: 'clinic', id: 'both-thumbs', name: 'Both thumbs', only: 'He counts everybody\'s fingers first, and writes the number down.', door: doorOf(QUARTER.plan, 'walk door 6'), who: 'Doctor Sung', voice: 'porter', says: ['“Ten. Last month it was ten as well. Keep that up.”', '“It is never the hand with the hammer. It’s the other one.”'], cloth: [.14, .22, .36], light: [1, .7, .4], find: 'Under the bed: a glove, and one finger of it is full of coins.', taste: 'poor', finish: 0, game: 'lamp' },
  { shut: true, kind: 'gym', id: 'one-plank-wide', name: 'One plank wide', only: 'They box on a chalk line as broad as a beam, and whoever steps beside it pays for the tea.', door: doorOf(QUARTER.plan, 'walk door 0'), who: 'Coach Mun', voice: 'skewer', says: ['“Left foot, right foot. There is no third place.”', '“You fell. Eleven times. In here that costs a pot of tea.”'], cloth: [.42, .24, .03], light: [1, .7, .4], find: 'Under the mat, beside the chalk line: what the last ones who fell have paid.', taste: 'old', finish: 0, mirror: true },
]);

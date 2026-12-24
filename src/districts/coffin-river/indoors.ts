// The rooms of the stone cutters' street one can go into (src/zone/rooms/kinds.ts): both in the old house across the street, one door to the south, among the finished stones, and one to the north.
// Measured on its walls as they stand. The thieves of the graves have their ground 25 m on.
import { roomsOf } from '../../zone/rooms/kinds';

const Y = 113.53, CANDLE = [1, 0.66, 0.34] as const, MOSS = [0.14, 0.24, 0.1] as const, PLUM = [0.24, 0.06, 0.16] as const;

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'last-letter', game: 'tray', name: 'The last letter', only: 'Families sit here for hours over what to have cut, for every letter is paid by the stroke.', door: { at: [-77.6, Y, -129.29], out: 0 }, who: 'Auntie Sau', voice: 'granny', says: ['“Write less. He never said much himself.”', '“Second pot is free. Nobody decides over the first.”'], cloth: MOSS, light: CANDLE, taste: 'poor', finish: 0, seed: 6, find: 'A slip with a name on it, crossed out nine times. It was folded round some coins.' },
  { kind: 'den', id: 'blank-stone', name: 'The blank stone', only: 'They play for a gravestone with no name on it, and nobody has ever wanted to win.', door: { at: [-75.6, Y, -131.93], out: Math.PI }, who: 'Chisel Dai', voice: 'tiles', says: ['“Winner gets the stone. So play badly, and take your time over it.”', '“I have lost eleven years in a row. Finest luck on the street.”'], cloth: PLUM, light: CANDLE, taste: 'company', mirror: true, seed: 24, find: 'Stone dust, a broken chisel, and what the last winner paid to be let off.' },
]);

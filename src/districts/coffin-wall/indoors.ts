// The room of the coffin makers' street one can go into (src/zone/rooms/kinds.ts): at the end of the passage between the planks and the finished boxes. Measured on its wall as it stands.
import { roomsOf } from '../../zone/rooms/kinds';

export const indoors = roomsOf([
  { kind: 'clinic', id: 'not-yet', name: 'Not yet', only: 'It lies behind a coffin maker’s, and nobody has ever walked from the one to the other without being asked how he feels.', door: { at: [-96.3, 206.51, -152.63], out: Math.PI }, who: 'Doctor Bun', voice: 'bun', says: ['“You came past the boxes? Good. Most people feel better by the time they reach me.”', '“He measures them, I mend them. We have an agreement about who goes first.”'], cloth: [0.3, 0.16, 0.05], light: [1, 0.76, 0.46], taste: 'poor', finish: 1, seed: 18, find: 'Under the bed a folding rule, and a purse somebody was too relieved to come back for.' },
]);

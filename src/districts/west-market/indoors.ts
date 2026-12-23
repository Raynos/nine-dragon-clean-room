// The rooms of West Market one can go into (src/zone/rooms/card.ts). Two lie in the towers on both sides of the yard, two in the low houses behind the stalls.
import type { RoomCard } from '../../zone/rooms/card';
import { cages, draped, drying, tube, windowOf } from '../../zone/rooms/own';
import { bath, crickets, shadows, weighs } from '../../zone/rooms/things-to-do';
import { PLAN } from './plan';
import { SHELF, east, spot } from './where';

/** a door in a front of this road: `s` metres along it, on the line of the front, looking out to the road */
function doorIn(front: string, s: number): RoomCard['door'] {
  const f = PLAN.fronts.find((x) => x.id === front)!, [ax, az] = f.left, [bx, bz] = f.right, long = Math.hypot(bx - ax, bz - az), [px, , pz] = spot(s, -8), t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / long ** 2)), out = Math.atan2(-(bz - az), bx - ax), e = east(s) * Math.PI / 180;
  return { at: [ax + (bx - ax) * t, SHELF, az + (bz - az) * t], out: Math.cos(out - e) < 0 ? out + Math.PI : out };
}
const RED = [1, 0.06, 0.025] as const, COLD = [0.7, 0.86, 1] as const, MOON = [0.55, 0.7, 1] as const, FLAME = [1, 0.56, 0.2] as const;

export const indoors: readonly RoomCard[] = [
  {
    shut: true, id: 'darkroom', name: 'Red light', only: 'She photographs one door a day, with whoever still lives behind it.',
    door: doorIn('south tower', -19.7), up: 3.6, aside: -2.4, size: [3.6, 3.2, 2.6], taste: 'trade', finish: 1,
    lamps: [{ at: [0.1, 1.9, -0.5], colour: RED, power: 9 }, { at: [0, 2.2, 0.4], colour: RED, power: 5, bare: true }, { at: [-1.2, 1.2, 1], colour: RED, power: 2.4, bare: true }],
    pieces: [
      { it: 'steel kitchen table', at: [0, -0.85] }, { it: 'enamel sink on pipe legs', at: [1.35, -0.2], turn: -90 }, { it: 'steel angle shelf', at: [-1.55, -0.6], turn: 90 }, { it: 'bottle crate', at: [-1.45, 0.75], turn: 90 }, { it: 'round steel stool', at: [1.1, 0.95] },
      { it: drying(3.2), at: [0, -1.35], up: 1.72 }, { it: drying(2.8, 4), at: [0.1, -0.35], up: 1.95 }, { it: 'bottles and a glass', at: [-0.55, -1], up: 0.9 }, { it: 'alarm clock', at: [0.55, -1.05], up: 0.9 },
    ],
    lives: [{ at: [0.95, -1.25], turn: -50, does: 'stand', pose: 'over', voice: 'shop', seed: 55 }],
    does: [
      { id: 'bath', at: [-0.05, -0.1], word: 'Rock the tray', hands: { what: bath, at: [0, 0.9, -0.72] }, coins: 14 },
      { id: 'look', at: [-0.85, 0.3], word: 'Look at the pictures', says: ['A door, and a man in his best shirt. On the next one only the door.', 'Five people before one door. The smallest one has moved.', 'Your own street, from before the pipes.'] },
      { id: 'talk', at: [0.75, 0.2], word: 'Talk', says: ['“Shut the door. No, you did. Thank you.”', '“People laugh at the camera. Doors never do.”', '“Come on a Sunday, in a clean coat. Bring your door.”'] },
    ],
  },
  {
    shut: true, id: 'crickets', name: 'Good ears', only: 'He is nearly deaf, and keeps only crickets that others have given up on.',
    door: doorIn('north tower', 13.3), up: 3.6, aside: 2.8, size: [4, 3.6, 2.6], taste: 'poor', finish: 0,
    lamps: [{ at: [0.15, 1.8, -0.85], colour: [1, 0.8, 0.5], power: 6 }, { at: [0.9, 1.6, 1], colour: MOON, power: 5, bare: true }, { at: [0.4, 2.2, -0.4], colour: MOON, power: 3.4, bare: true }],
    pieces: [
      { it: 'a door on crates', at: [0.1, -1.35] }, { it: 'plank bed', at: [-1.35, 0.3], turn: 90 }, { it: cages(1.7), at: [0.95, -1.66], up: 1.55 }, { it: cages(1.5), at: [1.86, 0.2], turn: -90, up: 1.6 }, { it: 'cloth wardrobe', at: [1.65, -1.05], turn: -90 }, { it: 'money tree in a paint tin', at: [1.72, 1.45] },
      { it: windowOf(MOON, 1.2, 1.1), at: [1.15, 1.74], turn: 180, up: 1 }, { it: 'enamel basin on a stand', at: [-1.0, -1.5] }, { it: 'tear-off calendar', at: [-1.97, 0.4], turn: 90, up: 1.35 },
    ],
    lives: [{ at: [-1.05, 0.15], turn: 90, does: 'sit', seat: 0.5, pose: 'listen', seed: 812 }],
    does: [
      { id: 'listen', at: [0.1, -0.65], word: 'Listen for him', hands: { what: crickets, at: [0.1, 0.75, -1.35] }, coins: 14 },
      { id: 'talk', at: [-0.45, 0.45], word: 'Talk', says: ['“Speak up, or write it down.”', '“They sold him cheap, he had stopped singing. He was only cold.”', '“Forty years beside a loom. Now I hear the high ones, and nothing else.”'] },
      { id: 'cage', at: [1.3, 0.35], word: 'Lift a cloth', says: ['Two feelers. They point at you, one after the other.', 'Asleep, or very polite.'] },
    ],
  },
  {
    shut: true, id: 'cloth', name: 'The lit cloth', only: 'Whoever lodges here plays for the others one evening a week, and the children stay up for it.',
    door: doorIn('tea lodging', 71.6), up: 3.6, aside: 2.9, size: [4.4, 4.2, 2.7], taste: 'old', finish: 1,
    lamps: [{ at: [0, 1.35, -0.7], colour: FLAME, power: 6, bare: true }, { at: [0, 2.3, 0.9], colour: [0.9, 0.35, 0.2], power: 2.6, bare: true }, { at: [1.7, 1.2, 1.6], colour: [0.4, 0.3, 0.9], power: 1, bare: true }],
    pieces: [
      { it: draped(1.5, 0.45, 0.75), at: [0, -1.55] }, { it: 'wooden stool', at: [-0.65, 0.35] }, { it: 'bamboo stool', at: [0.05, 0.5] }, { it: 'plastic stool', at: [0.7, 0.3] }, { it: 'slatted bench', at: [1.92, 0.4], turn: -90 }, { it: 'wooden stool', at: [-1.15, -1.45] },
      { it: 'folding screen', at: [1.25, -1.95] }, { it: 'shoe rack', at: [-1.9, 1.35], turn: 90 }, { it: 'laundry bags', at: [-1.8, -0.4], turn: 90 }, { it: 'letter boxes', at: [-1.2, 2.0], turn: 180, up: 1.25 }, { it: 'thermos', at: [1.9, 0.9], up: 0.8, turn: -90 },
    ],
    lives: [{ at: [-1.15, -1.45], turn: 60, does: 'sit', seat: 0.45, voice: 'granny', seed: 640 }, { at: [-0.65, 0.35], turn: 175, does: 'sit', seat: 0.36, seed: 11, child: true }, { at: [0.05, 0.5], turn: 180, does: 'sit', seat: 0.36, seed: 27, child: true }, { at: [0.7, 0.3], turn: 190, does: 'sit', seat: 0.36, seed: 39, child: true }],
    does: [
      { id: 'play', at: [0, -0.8], word: 'Take the other bird', hands: { what: shadows, at: [0, 0.75, -1.5] }, coins: 16 },
      { id: 'talk', at: [-0.75, -0.7], word: 'Talk', says: ['“Last week the plumber played. It was about a pipe. They cried.”', '“The birds are cut from an old suitcase. You can still see the handle.”', '“The small one asks every time if they come home. I say: it is Thursday.”'] },
      { id: 'sit', at: [1.35, 0.85], word: 'Sit with them', sit: { up: 0.45, turn: -135 } },
    ],
  },
  {
    shut: true, id: 'weights', name: 'The weighing room', only: 'Both sides of a quarrel bring their own weights here, and his is the only one they both believe.',
    door: doorIn('scale house', 90), up: 3.6, aside: -2.9, size: [4.2, 3.4, 2.8], taste: 'company', finish: 0,
    lamps: [{ at: [0, 2.5, -0.5], colour: COLD, power: 11, bare: true }, { at: [0.2, 1.7, 1], colour: COLD, power: 5, bare: true }, { at: [-1.5, 1.35, -1], colour: [1, 0.75, 0.4], power: 1.8, bare: true }],
    pieces: [
      { it: 'school desk', at: [0, -0.85] }, { it: 'round steel stool', at: [-0.75, -1.15] }, { it: 'filing cabinets', at: [1.55, -1.42] }, { it: 'pigeonholes with doors', at: [-1.82, -0.1], turn: 90 }, { it: 'slatted bench', at: [1.8, 0.3], turn: -90 }, { it: 'rice sacks', at: [-1.6, 1.1], turn: 90 },
      { it: tube(1.3, COLD), at: [0, -0.5], up: 2.66 }, { it: 'round clock', at: [0, -1.64], up: 1.75 }, { it: 'notice board', at: [-1.1, -1.55], up: 0.85, thin: true }, { it: 'cash tin and account book', at: [1.5, -1.4], up: 1.6 }, { it: 'telephone on the wall', at: [2.0, -0.7], turn: -90, up: 1.3 },
    ],
    lives: [{ at: [-0.75, -1.15], turn: 25, does: 'sit', seat: 0.45, seed: 377 }],
    does: [
      { id: 'weigh', at: [0, -0.15], word: 'Weigh three parcels', hands: { what: weighs, at: [0, 0.75, -0.85] }, coins: 14 },
      { id: 'talk', at: [-0.6, -0.2], word: 'Talk', says: ['“He says six. She says five. The beam says go home.”', '“I have a thumb too. It stays in my pocket.”', '“Heavy? That is not a number.”'] },
      { id: 'book', at: [1.4, -0.75], word: 'Read the book', says: ['Rice, rice, tin, a wedding ring, rice.', 'One line is crossed out so well that you can read it from the back.', 'The first page is from before the towers. The same weight.'] },
    ],
  },
];

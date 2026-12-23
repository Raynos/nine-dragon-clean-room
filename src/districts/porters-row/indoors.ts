// The rooms of Porters' Row one can go into (src/zone/rooms/card.ts). Each lies inside its own tower.
import type { RoomCard } from '../../zone/rooms/card';
import { boltShelf, halfCoat, patterns, windowOf } from '../../zone/rooms/own';
import { SHELF, east, spot } from '../west-market/where';
import { PLAN } from './plan';

/** a door in a front of the row: `s` metres along the road, on the line of its front, looking out to the gorge */
function doorIn(front: string, s: number): RoomCard['door'] {
  const f = PLAN.fronts.find((x) => x.id === front)!, [ax, az] = f.left, [bx, bz] = f.right, long = Math.hypot(bx - ax, bz - az), [px, , pz] = spot(s, -8), t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / long ** 2)), out = Math.atan2(-(bz - az), bx - ax), e = east(s) * Math.PI / 180;
  /* (out: across the front, to the side where the road is) */ return { at: [ax + (bx - ax) * t, SHELF, az + (bz - az) * t], out: Math.cos(out - e) < 0 ? out + Math.PI : out };
}
const PINK = [1, 0.2, 0.5] as const, WARM = [1, 0.66, 0.36] as const, WALLS = [0.9, 0.62, 0.42] as const;

export const indoors: readonly RoomCard[] = [
  {
    id: 'suits', name: 'Over the tailor', only: 'Suits hang here that were paid for and never fetched, each with its ticket. He airs them every week.',
    door: doorIn('row 2', -67.7), up: 3.6, aside: -2.7, size: [4, 3.4, 2.7], taste: 'old', finish: 0,
    lamps: [{ at: [0.35, 1.95, 0.1], colour: WARM, power: 7 }, { at: [0, 2.35, 0], colour: WALLS, power: 3.2, bare: true }, { at: [1.1, 1.45, 1.15], colour: PINK, power: 1.3, bare: true }, { at: [-1.0, 1.5, -1.5], colour: WALLS, power: 1.8, bare: true }],
    pieces: [
      { it: 'clothes rail', at: [-1.7, -0.4], turn: 90 }, { it: 'clothes rail', at: [-0.95, -1.42] }, { it: 'treadle sewing machine', at: [1.62, 0.1], turn: -90 }, { it: 'wooden stool', at: [1.0, 0.1] },
      { it: 'wardrobe with a mirror', at: [0.55, -1.4] }, { it: 'taped cartons', at: [1.5, -1.4] }, { it: 'ancestor shelf', at: [-1.65, 1.35], turn: 90 }, { it: halfCoat(0), at: [1.6, 1.3], turn: 200 },
      { it: boltShelf(3.9), at: [0, -1.48], up: 1.98 }, { it: patterns(1.5), at: [1.97, 0.05], turn: -90, up: 1.22 }, { it: windowOf(PINK), at: [1.15, 1.64], turn: 180, up: 1.05 },
      { it: 'teapot and cups', at: [1.36, -1.36], up: 0.9 }, { it: 'sewing basket', at: [1.72, -1.4], up: 0.9 }, { it: 'tear-off calendar', at: [-1.97, 0.6], turn: 90, up: 1.3 },
    ],
    lives: [{ at: [1.0, 0.1], turn: 90, does: 'sit', seat: 0.45, pose: 'winds', seed: 733 }],
    does: [
      { id: 'tickets', at: [-1.1, -0.5], word: 'Read a ticket', says: ['A grey suit, two fittings, paid in full. The ink has gone brown.', 'A wedding suit. Someone wrote on the back: he will come on Friday.', 'A child’s jacket with room left in the hems.'] },
      { id: 'talk', at: [0.9, 0.55], word: 'Talk', says: ['“They paid. So they are not mine to sell.”', '“That one would fit you. It is not yours either.”', '“Every week I brush them. Shoulders first.”'] },
      { id: 'coat', at: [1.15, 0.95], word: 'Try one on', says: ['“Keep it. He is not coming on Friday.”', '“One coat to a customer.”'], gives: { base: 'post-coat', grade: 2 } },
      { id: 'pocket', at: [-0.8, -0.9], word: 'Feel in a pocket', says: ['Coins, and a tram ticket from a line that no longer runs.', 'Nothing but lint. You have been here before.'], coins: 12 },
    ],
  },
];

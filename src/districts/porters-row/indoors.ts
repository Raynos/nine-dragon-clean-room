// The rooms of Porters' Row one can go into (src/zone/rooms/card.ts). Each lies inside its own tower.
import type { RoomCard } from '../../zone/rooms/card';
import { boltShelf, foot, halfCoat, mouldWall, patterns, windowOf } from '../../zone/rooms/own';
import { drawers, knocks, pours } from '../../zone/rooms/things-to-do';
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
  {
    shut: true, id: 'moulds', name: 'The cake moulds', only: 'Each mould has the name of a family cut into it. Most of those families have moved away, and she bakes for them all the same.',
    door: doorIn('row 1', -63.3), up: 3.6, aside: 2.9, size: [4.2, 3.4, 2.7], taste: 'trade', finish: 0,
    lamps: [{ at: [0.1, 1.95, -0.1], colour: [1, 0.72, 0.42], power: 7 }, { at: [1.35, 0.75, -0.75], colour: [1, 0.4, 0.1], power: 5, bare: true }, { at: [-0.5, 2.4, 0.4], colour: [1, 0.82, 0.6], power: 3, bare: true }],
    pieces: [
      { it: 'butcher’s block', at: [-0.15, -0.4] }, { it: mouldWall(3), at: [-0.4, -1.65], up: 1.35 }, { it: 'clay stove and wok', at: [1.45, -1.38] }, { it: 'steamers', at: [1.2, -1.35], up: 0.9 }, { it: 'rice sacks', at: [1.64, 1.33] },
      { it: 'soy jars', at: [-1.8, -1.35] }, { it: 'noodle drying rack', at: [1.8, 0.35], turn: -90 }, { it: 'bowls and chopsticks', at: [-0.95, -0.55], up: 0.9 }, { it: 'round clock', at: [-1.2, 1.64], turn: 180, up: 1.7 },
    ],
    lives: [{ at: [0.25, -1.2], turn: 0, does: 'stand', pose: 'over', voice: 'bun', seed: 418 }],
    does: [
      { id: 'knock', at: [-0.1, 0.4], word: 'Knock out a cake', hands: { what: knocks, at: [-0.1, 0.9, -0.2] }, coins: 14 },
      { id: 'names', at: [-1.4, -0.45], word: 'Read a mould', says: ['A name, and a fish. The name is on no door in this street.', 'A name, and a peach. Under it somebody has cut a second name, much later.', 'No name yet. The wood is new.'] },
      { id: 'talk', at: [0.95, 0.25], word: 'Talk', says: ['“They moved up to the towers. Their mould stayed. So they still get cakes.”', '“I send them with the porters. Nobody has ever sent one back.”', '“Whose is the new one? You ask a lot for one cake.”'] },
    ],
  },
  {
    shut: true, id: 'drawers', name: 'Drawers without names', only: 'No drawer has a name on it. She knows what lies in every one, and her hands can no longer open them.',
    door: doorIn('row 3', -80), up: 3.6, aside: -2.5, size: [4.2, 3.6, 2.9], taste: 'neat', finish: 0,
    lamps: [{ at: [1.2, 1.75, -0.3], colour: [0.62, 1, 0.6], power: 6 }, { at: [-0.4, 2.2, 0.1], colour: [0.75, 1, 0.8], power: 4.8, bare: true }, { at: [-1.3, 1.1, 1.1], colour: [1, 0.7, 0.35], power: 2, bare: true }],
    pieces: [
      { it: foot(1.15, 0.42, 0.72), at: [-0.15, -1.56] }, { it: 'hundred-drawer medicine chest', at: [-1.86, -0.35], turn: 90 }, { it: 'shelf of jars', at: [1.2, -1.66], up: 1.5 }, { it: 'glass-fronted counter', at: [1.72, 0.05], turn: -90 }, { it: 'abacus', at: [1.65, 0.45], turn: -90, up: 1 }, { it: 'teapot and cups', at: [1.65, -0.35], turn: -90, up: 1 },
      { it: 'bamboo stool', at: [0.98, -0.75] }, { it: 'hanging scroll', at: [-1.2, -1.76], up: 1.1 }, { it: 'bamboo in an urn', at: [-1.8, 1.45] }, { it: 'tea chests', at: [-1.75, 0.65], turn: 90 }, { it: windowOf([0.25, 0.95, 0.7]), at: [1.25, 1.74], turn: 180, up: 1.05 },
    ],
    lives: [{ at: [0.98, -0.75], turn: -60, does: 'sit', seat: 0.45, voice: 'granny', seed: 91 }],
    does: [
      { id: 'find', at: [-0.15, -0.75], word: 'Open drawers for her', hands: { what: drawers, at: [-0.15, 0.72, -1.4] }, coins: 16 },
      { id: 'smell', at: [-1.3, -0.35], word: 'Smell a drawer', says: ['Orange peel, older than you are.', 'Something for sleep. You step back.', 'Empty. It smells of what was in it last.'] },
      { id: 'talk', at: [0.75, 0.1], word: 'Talk', says: ['“Names on them? Then anybody could do it.”', '“My girl reads the names of medicines from a screen. I ask her what they smell of.”', '“Your left shoulder. Second row, first drawer. Later, when you have time.”'] },
    ],
  },
  {
    shut: true, id: 'tasting', name: 'Forty cups a day', only: 'He tastes forty teas a day for the houses below, and has not finished a cup in nine years.',
    door: doorIn('row 4', -101.4), up: 3.6, aside: 2.9, size: [4.2, 3.6, 2.7], taste: 'neat', finish: 1,
    lamps: [{ at: [0.05, 1.8, -0.35], colour: [1, 0.6, 0.26], power: 7.5 }, { at: [1.2, 1.5, 1.2], colour: [0.25, 0.5, 1], power: 2.6, bare: true }, { at: [-0.8, 2.3, -0.6], colour: [0.9, 0.62, 0.4], power: 3.8, bare: true }, { at: [-1.4, 1.2, 1.2], colour: [0.35, 0.5, 0.9], power: 1.4, bare: true }],
    pieces: [
      { it: 'square table of old wood', at: [0, -0.35] }, { it: 'wooden stool', at: [0, -1.1] }, { it: 'tea chests', at: [-1.7, -1.5] }, { it: 'tea chests', at: [-0.85, -1.5], seed: 5 }, { it: 'tea chests', at: [1.75, -0.7], turn: -90, seed: 9 }, { it: 'brass tea urn', at: [1.3, -1.5] }, { it: 'blackwood settle', at: [-1.82, 0.5], turn: 90 },
      { it: 'shelf of jars', at: [0.55, -1.66], up: 1.55 }, { it: 'hanging scroll', at: [-2.06, 0.5], turn: 90, up: 1.15 }, { it: windowOf([0.2, 0.45, 1], 1.1, 1.1), at: [1.2, 1.74], turn: 180, up: 1 }, { it: 'bamboo in an urn', at: [1.8, 0.35] },
    ],
    lives: [{ at: [0, -1.1], turn: 0, does: 'sit', seat: 0.45, pose: 'cup', voice: 'skewer', seed: 260 }],
    does: [
      { id: 'pour', at: [0, 0.45], word: 'Pour for him', hands: { what: pours, at: [0, 0.75, -0.2] }, coins: 14 },
      { id: 'talk', at: [0.85, -0.3], word: 'Talk', says: ['“One mouthful, and out with it. You do that with tea and with news.”', '“This one was picked in the rain. This one was sold in it.”', '“At home I drink water.”'] },
      { id: 'sit', at: [-1.05, 0.5], word: 'Sit down', sit: { up: 0.45, turn: 90 } },
    ],
  },
];

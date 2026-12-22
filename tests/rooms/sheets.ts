// Five sheets in one block of 20 by 20 m, storeys of 3.6 m, with a lane in front, an alley behind and a street on the hill behind
// that at the height of its third floor. Written to try the checker on. They are not rooms of the game.
import type { Plan } from '../../src/plan/plan';
import type { Sheet } from '../../src/plan/rooms/sheet';

export const block = (): Plan => ({
  ground: (_, z) => z < -12.9 ? 7.2 : 0, buildings: [{ id: 'block', foot: [-10, -10, 10, 10], on: 'ground', storeys: 8, storey: 3.6, mat: 'concrete' }], spans: [], lifts: [],
  streets: [{ id: 'low lane', line: [[-30, 14, 0], [30, 14, 0]], wide: 7, on: 'ground' }, { id: 'hill street', line: [[-30, -15, 7.2], [30, -15, 7.2]], wide: 4, on: 'ground' }, { id: 'side alley', line: [[13, -30, 0], [13, 30, 0]], wide: 5, on: 'ground' }],
});
const rows = (...r: string[]): string => r.join('\n');
export const sheets = (): Sheet[] => [
  { // bays 0,2 to 2,4: the front of the block, on the lane
    id: 'noodle shop', in: 'block', storey: 0, bays: [0, 2, 2, 4], job: 'shop', plan: [rows('KKKKKKKTTT', 'KKKKKKKTTT', 'KKKKKKKTTT', 'SSSSSSSSSS', 'SSSSSSSSSS', 'SSSSSSSSSS', 'SSSSSSSSSS', 'SSSSSSSSSS', 'SSSSSSSSSS', 'SSSSSSSSSS')],
    doors: [{ at: 'S z10 3-5.6', to: 'street:low lane' }, { at: 'KS z3 1-2.4' }, { at: 'TS z3 7.6-8.9' }, { at: 'S x10 8.3-9.7', to: 'back stair' }],
    who: 'A father and three sons who press noodles all night and do not speak', things: 'vat 1 .65; vat 2.2 .65; press 4.4 .6; steel 6 2.5; counter 7.5 4.6; stool 6.7 5.5; stool 7.5 5.5; stool 8.3 5.5; table 1.2 6; table 1.2 8.5; sacks 9.4 .6; toilet 7.5 .5',
    one: 'The fourth stool is always kept empty, with a bowl in front of it', gives: 'person: the youngest son, who will talk outside', enter: 'All four look up, and the eldest points at a stool', outside: 'Steam and a yellow lamp through the raised shutter',
  },
  { // the stair from the lane to the hill, open in the middle, with a landing half way in each storey
    id: 'back stair', in: 'block', storey: 0, bays: [2, 2, 3, 4], job: 'route', plan: [
      rows('LLLLL', 'AAAAA', 'AAAAA', 'AAAAA', 'AAAAA', 'AAAAA', 'AAAAA', 'AAAAA', 'AAAAA', 'AAAAA'),
      rows('BBBBB', 'BBBBB', '....B', '....B', '....B', '....B', '....B', '....B', 'BBBBB', 'BBBBB'),
      rows('CCCCC', 'CCCCC', '....C', '....C', '....C', '....C', '....C', '....C', 'CCCCC', 'CCCCC')],
    doors: [{ at: 'A x0 8.3-9.7', to: 'noodle shop' }, { at: 'A z10 2-4', to: 'street:low lane' }, { at: 'AL z1 1-2.4' }, { at: 'C z0 1.6-3', to: 'mah-jong den', floor: 2 }],
    flights: [{ from: [.95, 7.8], to: [.95, 3.6], wide: 1.5, up: [0, .5] }, { from: [2.95, 3.6], to: [2.95, 7.9], wide: 1.5, up: [.5, 1] }, { from: [.95, 7.8], to: [.95, 3.6], wide: 1.5, up: [1, 1.5] }, { from: [2.95, 3.6], to: [2.95, 7.9], wide: 1.5, up: [1.5, 2] }],
    landings: [{ box: [.2, 2.1, 3.7, 3.6], up: .5 }, { box: [.2, 2.1, 3.7, 3.6], up: 1.5 }],
    who: 'Nobody’s: the women of the third floor sweep it on Mondays', things: 'boxes 4.4 .5; bucket 3.6 .5; bucket 4.5 .5 +1; plant 4.6 9.6 +1; plant 4.6 9.6 +2',
    one: 'Eighty years of names cut into the hand rail, the lowest ones a child’s', gives: 'route: from the lane to the hill street', enter: 'A boy on the landing slides down the rail past you', outside: 'A bare bulb over an open doorway, and feet on concrete',
  },
  { // over the top of the stair, through to the hill
    id: 'mah-jong den', in: 'block', storey: 2, bays: [1, 0, 3, 2], job: 'fight', plan: [rows('MMMMMMMMMM', 'MMMMMMMMMM', 'MMMMMMMMMM', 'MMMMMMMMMM', 'MMMMMMMMMM', 'MMMMMMMMMM', 'MMMMMMMMMM', 'VVVVVVVVVV', 'VVVVVVVVVV', 'VVVVVVVVVV')],
    doors: [{ at: 'M z0 3.5-6', to: 'street:hill street' }, { at: 'V z10 6.6-8', to: 'back stair' }, { at: 'MV z7 3.7-6.2' }], foes: { how: 'group', in: 'M' },
    who: 'Four card players who owe the same man money', things: 'table 5 3.5; bench seat .5 2 e; bench seat .5 5 e; bench seat 9.5 3 e; fridge 9.55 .45; fan .4 6.6; urn 9.4 9.4; rail 2 7.5; lockers .8 9.6',
    one: 'The tiles are glued down: the game is a front', gives: 'fight: four men and a way to the hill', enter: 'They go on playing for a second too long, then stand up', outside: 'Clacking tiles behind a red curtain, day and night',
  },
  { // on the side alley
    id: 'umbrella mender', in: 'block', storey: 0, bays: [3, 0, 4, 2], job: 'home', plan: [rows('UUUUU', 'UUUUU', 'UUUUU', 'UUUUU', 'UUUUU', 'UUUUU', 'UUUUU', 'NNNNN', 'NNNNN', 'NNNNN')],
    doors: [{ at: 'U x5 3-4.3', to: 'street:side alley' }, { at: 'UN z7 1.4-2.8' }],
    who: 'An umbrella mender, blind, who knows every step on the stair', things: 'rail .9 .5; rail 2.6 .5; bench 2.4 3.6; stool 2.4 4.4; bunk 3.7 9.3; stove .8 9.6; boxes .6 6.6; bucket 4.6 7.4',
    one: 'Forty umbrellas on ceiling hooks, and one is oiled silk', gives: 'gear: oiled silk that glides farther', enter: 'He says your weight aloud before you speak', outside: 'One open umbrella hung over the door, whatever the weather',
  },
  { id: 'radio girl', in: 'block', storey: 0, bays: [0, 0, 2, 2], job: 'secret', plan: [rows('RRRRRR####', 'RRRRRR####', 'RRRRRR####', 'RRRRRR####', 'RRRRRR####', 'RRRRRRJJJJ', 'RRRRRRJJJJ', 'RRRRRRJJJJ', 'RRRRRRJJJJ', 'RRRRRRJJJJ')],
    doors: [{ at: 'R z0 2-3.4', to: 'street:back lane' }, { at: 'RJ x6 7-8.4' }],
    who: 'A girl of eleven who mends radios and listens to the guards for fun', things: 'desk .5 2 e; desk .5 3.2 e; shelf 5.6 1.2 e; shelf 5.6 2.6 e; tv 5.6 4 e; stool 1.3 2.6; bed 8.9 9.2; wardrobe 6.8 5.5',
    one: 'Nine radios, and one is tuned to the patrol', gives: 'secret: where the guards will be tonight', enter: 'She puts a finger to her lips and turns one dial down', outside: 'A thread of static from a window with foil on it',
  },
];
/** the lane behind the block, for the radio girl's door */
export const withBackLane = (p = block()): Plan => ({ ...p, streets: [...p.streets, { id: 'back lane', line: [[-30, -12, 0], [30, -12, 0]], wide: 3.4, on: 'ground' }] });

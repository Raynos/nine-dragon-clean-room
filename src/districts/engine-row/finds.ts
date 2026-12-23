// What there is to find on Engine Row, and where one looks out from. The best of it is up on engine five's deck, where only the board lift goes.
import type { Finds } from '../../zone/finds';
import { DECK, FIVE, ROAD, by } from './where';

const RAD = Math.PI / 180, on = (x: number, z: number, turn: number, y: number = ROAD) => ({ on: { at: { x, y: y + .05, z }, facing: turn * RAD } }), up = (u: number, v: number, turn: number) => { const p = by(FIVE, u, v, DECK.y); return on(p[0], p[2], turn, p[1]); };
export const finds: Finds = {
  views: [{ id: 'five', name: 'Under the wheel', ...up(1, .6, 90), from: 20 * RAD, to: 170 * RAD, shows: 120, down: .3 }, { id: 'last', name: 'The last wheel', ...on(-227.3, -201.8, 65), from: 5 * RAD, to: 130 * RAD, shows: 120, down: .3 }],
  hidden: [
    { id: 'deck', look: 'kitbag', paint: 'olive', ...up(-2.6, 2.6, 200), holds: { pockets: 8 } }, { id: 'sails', look: 'bundle', paint: 'red', ...on(-240.7, -114.4, 90), holds: { pockets: 5 } },
    { id: 'alley', look: 'satchel', ...on(-230.2, -146.3, 60), holds: { pockets: 4 } }, { id: 'south', look: 'parcels', ...on(-240.4, -89.4, 30), holds: { pockets: 6 } },
    // in the north: behind the meter house, and in the corner where the rock ends, behind the students
    { id: 'meters', look: 'cane-case', ...on(-238.4, -162.4, 70), holds: { pockets: 8 } }, { id: 'end', look: 'bundle', paint: 'red', ...on(-240.7, -225.7, 30), holds: { pockets: 10 } },
  ],
};

// What there is to find in West Market, and where one looks out from. `s` and `q` as in where.ts.
import type { Finds } from '../../zone/finds';
import { TOWER } from './made';
import { HOUSES } from './stalls';
import { HALF, HOIST, MENDER, ROAD, SHELF, SHUT, east, inRoom, spot } from './where';

const RAD = Math.PI / 180;
/** `turn`: degrees off the view over the gorge */
const on = (s: number, q: number, up: number, turn: number) => { const [x, , z] = spot(s, q); return { on: { at: { x, y: (q < -HALF ? SHELF : ROAD) + up + .05, z }, facing: (east(s) + turn) * RAD } }; };
/** in the hoist: metres north of its middle and out from it */
const up = (deck: number, x: number, z: number, turn: number) => { const t = east(HOIST.s) * RAD, [cx, , cz] = spot(HOIST.s, HOIST.q); return { on: { at: { x: cx + Math.cos(t) * x + Math.sin(t) * z, y: SHELF + TOWER.decks[deck]!, z: cz - Math.sin(t) * x + Math.cos(t) * z }, facing: t + turn * RAD } }; };
const [, , scale] = HOUSES, view = east(HOIST.s) * RAD;
const BOX = inRoom(2.72, -.72);
export const finds: Finds = {
  views: [{ id: 'hoist', name: 'The hoist', ...up(4, -.7, 1.1, 0), from: view + 1.1, to: view - 1.1, shows: 90, down: .3 },
    // on the highest house in the north, at the end of the hidden climb (card.ts): south over the roofs and out over the gorge
    { id: 'high-house', name: 'Over the market’s roofs', ...on(85.6, scale.q - 1.5, scale.top, 60), from: (east(85) + 78) * RAD, to: (east(85) - 74) * RAD, shows: 70, down: .34 }],
  hidden: [
    // on the road: at the foot of the painted bridge gate, behind the scale, and between the loads at the back of the smith's yard
    { id: 'gate', look: 'bundle', paint: 'red', ...on(-9.3, 2.9, 0, 200), holds: { pockets: 4 } }, { id: 'scale', look: 'satchel', ...on(-4.6, -10.2, 0, 30), holds: { pockets: 5 } }, { id: 'sacks', look: 'kitbag', paint: 'olive', ...on(50, -16.5, 0, 20), holds: { base: 'reed-hat', grade: 2 } },
    // by his line: a low roof of the yard, the hoist, and the highest house in the north, from roof to roof
    { id: 'yard-roof', look: 'parcels', ...on(-4.6, -16.6, 4.67, 60), holds: { pockets: 7 } }, { id: 'hoist', look: 'valise', paint: 'green', ...up(3, .85, .9, -20), holds: { pockets: 9 } }, { id: 'high-house', look: 'red-chest', ...on(scale.to - 1.2, scale.q - scale.deep + 1.6, scale.top, 30), holds: { base: 'step-boots', grade: 2 } },
    // in the radio mender's room, in the corner behind his desk
    ...(SHUT ? [] : [{ id: 'mender', look: 'keepsake-box' as const, on: { at: { x: BOX[0], y: BOX[1] + .05, z: BOX[2] }, facing: (east(MENDER.s) - 60) * RAD }, holds: { pockets: 8 } }]),
  ],
};
